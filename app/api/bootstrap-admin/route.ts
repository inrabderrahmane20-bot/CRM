import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { queryOne, query, ensureDbSchema } from "../../../utils/db";

export const dynamic = "force-dynamic";

// One-time admin seeding. SECURITY: gated by ADMIN_BOOTSTRAP_TOKEN and contains
// NO hardcoded credentials. Disable by leaving ADMIN_BOOTSTRAP_TOKEN unset.

async function upsertAdmin(email: string, password: string, name: string) {
  await ensureDbSchema();
  const hashedPassword = await bcrypt.hash(password, 12);
  const existing = await queryOne<{ id: number }>(
    "SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1",
    [email.toLowerCase()]
  );
  if (existing) {
    await query(
      "UPDATE users SET password = ?, is_admin = 1, is_vip = 1, name = ?, admin_role = 'super_admin' WHERE id = ?",
      [hashedPassword, name, existing.id]
    );
  } else {
    await query(
      "INSERT INTO users (email, password, is_admin, is_vip, name, admin_role) VALUES (?, ?, 1, 1, ?, 'super_admin')",
      [email.toLowerCase(), hashedPassword, name]
    );
  }
  return queryOne<{ id: number; email: string; name: string | null }>(
    "SELECT id, email, name FROM users WHERE LOWER(email) = ? LIMIT 1",
    [email.toLowerCase()]
  );
}

// GET: seed the super-admin from SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD env vars.
// Convenient for first boot. Requires ?token=ADMIN_BOOTSTRAP_TOKEN.
export async function GET(req: Request) {
  const token = process.env.ADMIN_BOOTSTRAP_TOKEN;
  if (!token) return NextResponse.json({ error: "Not configured" }, { status: 404 });

  const { searchParams } = new URL(req.url);
  if (searchParams.get("token") !== token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const email = (process.env.SEED_ADMIN_EMAIL || "").trim();
  const password = process.env.SEED_ADMIN_PASSWORD || "";
  const name = (process.env.SEED_ADMIN_NAME || "Super Admin").trim();

  if (!email || !password) {
    return NextResponse.json(
      { error: "Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD, or use POST with a JSON body." },
      { status: 400 }
    );
  }
  if (password.length < 8) {
    return NextResponse.json({ error: "SEED_ADMIN_PASSWORD must be at least 8 characters" }, { status: 400 });
  }

  try {
    const user = await upsertAdmin(email, password, name);
    return NextResponse.json({ success: true, user });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}

// POST: seed/update a super-admin with a caller-supplied email + password.
// Requires Authorization: Bearer ADMIN_BOOTSTRAP_TOKEN.
export async function POST(req: Request) {
  const token = process.env.ADMIN_BOOTSTRAP_TOKEN;
  if (!token) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const auth = req.headers.get("authorization") || "";
  const provided = auth.startsWith("Bearer ") ? auth.slice("Bearer ".length) : "";
  if (provided !== token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = (body ?? {}) as { email?: unknown; password?: unknown; name?: unknown };
  const email = typeof parsed.email === "string" ? parsed.email.trim() : "";
  const password = typeof parsed.password === "string" ? parsed.password : "";
  const name = typeof parsed.name === "string" ? parsed.name.trim() : "Super Admin";

  if (!email || !password) {
    return NextResponse.json({ error: "Missing email or password" }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json({ error: "password must be at least 8 characters" }, { status: 400 });
  }

  try {
    const user = await upsertAdmin(email, password, name);
    return NextResponse.json({ user });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Failed to create admin";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
