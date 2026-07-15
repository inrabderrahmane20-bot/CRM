import * as mariadb from "mariadb";
import CircuitBreaker from "opossum";

type DbConfig = {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
};

const globalForDb = globalThis as unknown as {
  mariadbPool?: mariadb.Pool;
  mariadbColumns?: Record<string, Set<string>>;
  mariadbSchemaReady?: boolean;
  mariadbSchemaInitPromise?: Promise<void>;
  mariadbBreaker?: CircuitBreaker;
};

const normalizeEnvUrl = (value: unknown) => {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const unquoted = trimmed.replace(/^['"](.+)['"]$/, "$1").trim();
  return unquoted || undefined;
};

type DbEnvStatus =
  | {
      configured: true;
      source: "DATABASE_URL" | "MYSQL_ENV";
      host: string;
      port: number;
      database: string;
      user: string;
    }
  | {
      configured: false;
      missing: string[];
    };

export const getDbEnvStatus = (): DbEnvStatus => {
  const urlRaw = normalizeEnvUrl(process.env.DATABASE_URL);
  if (urlRaw) {
    try {
      const url = new URL(urlRaw);
      const database = url.pathname.replace(/^\//, "");
      const user = decodeURIComponent(url.username || "root");
      const host = url.hostname || "127.0.0.1";

      const port = url.port ? parseInt(url.port, 10) : 3306;
      const missing: string[] = [];
      if (!host) missing.push("DATABASE_URL(host)");
      if (!database) missing.push("DATABASE_URL(database)");
      if (!user) missing.push("DATABASE_URL(username)");
      if (missing.length) return { configured: false, missing };
      return {
        configured: true,
        source: "DATABASE_URL",
        host,
        port: Number.isFinite(port) ? port : 3306,
        database,
        user,
      };
    } catch {
      return { configured: false, missing: ["DATABASE_URL(invalid)"] };
    }
  }

  const host = (process.env.MYSQL_HOST || "").trim();
  const database = (process.env.MYSQL_DATABASE || "").trim();
  const user = (process.env.MYSQL_USER || "").trim();
  const port = process.env.MYSQL_PORT ? parseInt(String(process.env.MYSQL_PORT), 10) : 3306;

  const missing: string[] = [];
  if (!host) missing.push("MYSQL_HOST");
  if (!database) missing.push("MYSQL_DATABASE");
  if (!user) missing.push("MYSQL_USER");
  if (missing.length) return { configured: false, missing };

  return {
    configured: true,
    source: "MYSQL_ENV",
    host,
    port: Number.isFinite(port) ? port : 3306,
    database,
    user,
  };
};

export const serializeDbError = (error: unknown) => {
  if (!error || typeof error !== "object") {
    return { message: typeof error === "string" ? error : "Unknown error" };
  }
  const e = error as Record<string, unknown>;
  const message = typeof e.message === "string" ? e.message : "Unknown error";
  const code = typeof e.code === "string" ? e.code : undefined;
  const errno = typeof e.errno === "number" ? e.errno : undefined;
  const sqlState = typeof e.sqlState === "string" ? e.sqlState : undefined;
  return { message, code, errno, sqlState };
};

const getConfig = (): DbConfig => {
  const urlRaw = normalizeEnvUrl(process.env.DATABASE_URL);
  if (urlRaw) {
    const url = new URL(urlRaw);
    const protocol = url.protocol.replace(/:$/, "").toLowerCase();
    if (protocol !== "mysql" && protocol !== "mariadb" && protocol !== "mysqls") {
      throw new Error("Unsupported DATABASE_URL protocol. Use mysql:// or mariadb://");
    }

    const database = url.pathname.replace(/^\//, "");
    const user = decodeURIComponent(url.username || "root");
    const password = decodeURIComponent(url.password || "");
    const host = url.hostname || "127.0.0.1";

    const port = url.port ? parseInt(url.port, 10) : 3306;
    return { host, port, database, user, password };
  }

  const hostRaw = (process.env.MYSQL_HOST || "").trim();
  const database = (process.env.MYSQL_DATABASE || "").trim();
  const user = (process.env.MYSQL_USER || "").trim();
  const password = process.env.MYSQL_PASSWORD || "";
  const port = process.env.MYSQL_PORT ? parseInt(String(process.env.MYSQL_PORT), 10) : 3306;

  if (!hostRaw || !database || !user) {
    throw new Error(
      "Database is not configured. Set DATABASE_URL (or MYSQL_HOST/MYSQL_DATABASE/MYSQL_USER/MYSQL_PASSWORD) in the environment."
    );
  }

  const host = hostRaw;

  return {
    host,
    port: Number.isFinite(port) ? port : 3306,
    database,
    user,
    password,
  };
};

// mariadb v3.4.x types omit initializationCommands; the option is valid at runtime.
type PoolConfigExtended = mariadb.PoolConfig & { initializationCommands?: string[] };

const createPool = () => {
  const cfg = getConfig();
  return mariadb.createPool({
    host: cfg.host,
    port: cfg.port,
    user: cfg.user,
    password: cfg.password,
    database: cfg.database,

    // --- Connection pool sizing ---
    // Hostinger shared hosting caps MySQL connections per user at ~50.
    // Setting 100 caused "too many connections" rejections that triggered the circuit breaker.
    connectionLimit: 40,
    minimumIdle: 3,        // keep only 3 warm; shared hosting has limited headroom

    // --- Connection lifecycle ---
    idleTimeout: 60000,   // keep warm connections alive to avoid reconnect overhead
    resetAfterUse: true,  // roll back any uncommitted transactions before returning to pool

    // --- Statement timeout (MariaDB: seconds) ---
    // Kills any single query that runs longer than 10 s at the server level.
    initializationCommands: ["SET SESSION max_statement_time = 10"],

    // --- Timeout tuning ---
    connectTimeout: 5000,  // TCP handshake + auth must complete within 5 s
    acquireTimeout: 8000,  // was 10 s; fail faster so VUs see errors quickly instead of queuing

    multipleStatements: false,
    timezone: "Z",
    ssl: process.env.MYSQL_SSL === "true" ? { rejectUnauthorized: false } : undefined,
  } as PoolConfigExtended);
};

let cachedPool: mariadb.Pool | null = null;
let cachedPoolError: Error | null = null;
let cachedPoolErrorAt: number | null = null;

export const getPool = () => {
  if (globalForDb.mariadbPool) return globalForDb.mariadbPool;
  if (cachedPool) return cachedPool;
  if (cachedPoolError && typeof cachedPoolErrorAt === "number" && Date.now() - cachedPoolErrorAt < 10000) {
    throw cachedPoolError;
  }
  cachedPoolError = null;
  cachedPoolErrorAt = null;
  try {
    const cfg = getConfig();
    console.log(`[DB] Attempting connection to ${cfg.host}:${cfg.port} (database: ${cfg.database}, user: ${cfg.user})`);
    cachedPool = createPool();
    
    // Background schema check - don't block the pool return
    ensureDbSchema().catch(e => console.error("[DB] Schema init failed:", e));

    if (process.env.NODE_ENV !== "production") {
      globalForDb.mariadbPool = cachedPool;
    }
    return cachedPool;
  } catch (e) {
    console.error(`[DB] Pool creation failed: ${e instanceof Error ? e.message : String(e)}`);
    cachedPoolError = e instanceof Error ? e : new Error(typeof e === "string" ? e : "Failed to create database pool");
    cachedPoolErrorAt = Date.now();
    throw cachedPoolError;
  }
};

// ---- Circuit breaker ----
// Wraps every pool.query() call so that:
//   • Any query taking > 5 s fails immediately (on top of DB statement timeout)
//   • When 50 %+ of calls fail, the circuit opens and rejects instantly for 30 s
//   • After 30 s the circuit half-opens, sends one probe, and closes if it succeeds

function getBreaker(): CircuitBreaker {
  if (globalForDb.mariadbBreaker) return globalForDb.mariadbBreaker;

  const breaker = new CircuitBreaker(
    (sql: string, params: unknown[]) => getPool().query(sql, params as any[]),
    {
      timeout: 9000,                 // was 5 s; gives DB room to breathe under high load
      errorThresholdPercentage: 70,  // was 50%; only open after sustained failures
      resetTimeout: 15000,           // was 30 s; recover faster once DB normalizes
      name: "mariadb",
    }
  );

  breaker.on("open",     () => console.warn("[DB Circuit] OPEN — fast-failing all DB requests"));
  breaker.on("halfOpen", () => console.log("[DB Circuit] HALF-OPEN — probing DB recovery"));
  breaker.on("close",    () => console.log("[DB Circuit] CLOSED — DB healthy"));

  // Persist across Next.js hot-reloads in dev
  if (process.env.NODE_ENV !== "production") {
    globalForDb.mariadbBreaker = breaker;
  }

  return breaker;
}

export const parseJsonValue = <T>(value: unknown, fallback: T): T => {
  if (value === null || typeof value === "undefined") {
    return fallback;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed || trimmed === "null") return fallback;
    try {
      return JSON.parse(trimmed) as T;
    } catch {
      return fallback;
    }
  }
  if (typeof value === "object") {
    return value as T;
  }
  return fallback;
};

export async function query<T = unknown>(sql: string, params: unknown[] = []) {
  const result = await getBreaker().fire(sql, params);
  return result as T;
}

// Bypasses the circuit breaker — use only for lightweight diagnostics (health checks).
// The breaker opens when complex queries are slow; that must not block SELECT 1.
export async function queryDirect<T = unknown>(sql: string, params: unknown[] = []) {
  const result = await getPool().query(sql, params as any[]);
  return result as T;
}

export async function queryRows<T = Record<string, unknown>>(sql: string, params: unknown[] = []) {
  const rows = (await getBreaker().fire(sql, params)) as unknown;
  return (Array.isArray(rows) ? rows : []) as T[];
}

export async function queryOne<T = Record<string, unknown>>(sql: string, params: unknown[] = []) {
  const rows = await queryRows<T>(sql, params);
  return rows[0] ?? null;
}

export async function withTransaction<T>(fn: (conn: mariadb.Connection) => Promise<T>) {
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (e) {
    try {
      await conn.rollback();
    } catch {}
    throw e;
  } finally {
    conn.release();
  }
}

const coreSchemaStatements = () => {
  const charset = "utf8mb4";
  const collate = "utf8mb4_unicode_ci";
  return [
    `CREATE TABLE IF NOT EXISTS users (
      id INT NOT NULL AUTO_INCREMENT,
      email VARCHAR(255) NOT NULL,
      password VARCHAR(255) NOT NULL,
      name VARCHAR(255) NULL,
      is_admin TINYINT(1) NOT NULL DEFAULT 0,
      is_vip TINYINT(1) NOT NULL DEFAULT 0,
      admin_role VARCHAR(20) NULL DEFAULT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uniq_users_email (email)
    ) ENGINE=InnoDB DEFAULT CHARSET=${charset} COLLATE=${collate}`,

    `CREATE TABLE IF NOT EXISTS system_settings (
      key_name VARCHAR(100) NOT NULL,
      value TEXT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (key_name)
    ) ENGINE=InnoDB DEFAULT CHARSET=${charset} COLLATE=${collate}`,

    // Minimal `activities` support table. Several CRM features LEFT JOIN this table
    // (linking a deal/contact to an activity). SECURITY: CREATE IF NOT EXISTS only —
    // it is a no-op when a host already has an `activities` table and NEVER alters or
    // migrates an existing one. Holds just the columns the CRM reads.
    `CREATE TABLE IF NOT EXISTS activities (
      id VARCHAR(191) NOT NULL,
      category VARCHAR(191) NULL,
      section VARCHAR(191) NULL,
      city VARCHAR(191) NULL,
      title_en VARCHAR(255) NULL,
      title_fr VARCHAR(255) NULL,
      price DECIMAL(10,2) NULL,
      vip_price DECIMAL(10,2) NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id)
    ) ENGINE=InnoDB DEFAULT CHARSET=${charset} COLLATE=${collate}`,

  ];
};

// The standalone CRM creates only these tables (all CREATE IF NOT EXISTS, never
// altered). `activities` is a support table that CRM features join against; a host's
// own richer `activities`/`bookings` tables are read by the optional adapters only.
const coreTables = new Set(["users", "system_settings", "activities"]);

export const ensureDbSchema = async () => {
  if (globalForDb.mariadbSchemaReady) return;
  
  // On Hostinger shared hosting, skip schema check in production if already ready.
  // This reduces the number of connections opened during process restarts.
  if (process.env.NODE_ENV === "production" && globalForDb.mariadbSchemaReady) return;

  if (globalForDb.mariadbSchemaInitPromise) return globalForDb.mariadbSchemaInitPromise;

  globalForDb.mariadbSchemaInitPromise = (async () => {
    const pool = getPool();
    for (const sql of coreSchemaStatements()) {
      await pool.query(sql);
    }

    // Migrate users table — add admin_role column if missing (existing databases)
    try {
      const userColsRows = (await pool.query(
        "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users'"
      )) as Array<{ COLUMN_NAME?: string }>;
      const userCols = new Set<string>(
        (userColsRows as Array<{ COLUMN_NAME?: string }>)
          .map(r => String(r.COLUMN_NAME ?? ''))
          .filter(Boolean)
      );
      if (!userCols.has('admin_role')) {
        await pool.query("ALTER TABLE users ADD COLUMN admin_role VARCHAR(20) NULL DEFAULT NULL");
      }
    } catch { /* non-critical — column may already exist */ }

    globalForDb.mariadbColumns = {};
    globalForDb.mariadbSchemaReady = true;
  })().finally(() => {
    globalForDb.mariadbSchemaInitPromise = undefined;
  });

  return globalForDb.mariadbSchemaInitPromise;
};

export const getTableColumns = async (tableName: string) => {
  const cache = (globalForDb.mariadbColumns ??= {});
  if (cache[tableName]) return cache[tableName];

  if (coreTables.has(tableName)) {
    if (process.env.NODE_ENV === "production") {
      ensureDbSchema().catch(() => {});
    } else {
      await ensureDbSchema();
    }
  }

  const rows = await queryRows<{ COLUMN_NAME: string }>(
    "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?",
    [tableName]
  );
  const set = new Set<string>();
  for (const row of rows) {
    if (!row?.COLUMN_NAME) continue;
    set.add(String(row.COLUMN_NAME));
  }
  cache[tableName] = set;
  return set;
};

export const hasColumn = async (tableName: string, columnName: string) => {
  const cols = await getTableColumns(tableName);
  return cols.has(columnName);
};

export const pickColumns = async (tableName: string, desired: string[]) => {
  const cols = await getTableColumns(tableName);
  return desired.filter((c) => cols.has(c));
};

export const buildInClause = (values: unknown[]) => {
  if (!Array.isArray(values) || values.length === 0) return { sql: "(NULL)", params: [] as unknown[] };
  return {
    sql: `(${values.map(() => "?").join(",")})`,
    params: values,
  };
};
