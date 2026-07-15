import type { NextAuthOptions } from 'next-auth';
import type { JWT } from 'next-auth/jwt';
import CredentialsProvider from 'next-auth/providers/credentials';
import { queryOne } from '../../../../utils/db';
import bcrypt from 'bcryptjs';

const inferredNextAuthUrl =
  process.env.NEXTAUTH_URL ||
  process.env.NEXT_PUBLIC_SITE_URL ||
  'http://localhost:3000';

process.env.NEXTAUTH_URL = inferredNextAuthUrl;

type AppUser = {
  id: string;
  email: string;
  name: string | null;
  isAdmin: boolean;
  isVip: boolean;
  adminRole?: string | null;
};

type AppToken = JWT & {
  id?: string;
  isAdmin?: boolean;
  isVip?: boolean;
  adminRole?: string | null;
};

// ── In-process session revocation ────────────────────────────────────────────
// Deliberately NOT backed by a DB query on every request — that was tripping
// the circuit breaker and bringing down all CRM endpoints.
// Trade-off: doesn't propagate across OS processes on a multi-worker host, but
// works correctly within each worker and is reset-safe on the small team here.
let _revokedAt: number | null = null;

export function setRevokedAt(ts: number): void {
  _revokedAt = ts;
}

export function clearRevokedAtCache(): void {
  _revokedAt = null;
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const email = (credentials.email || "").trim().toLowerCase();
        const password = credentials.password || "";

        console.log(`[AUTH] authorize call - email: "${email}", password length: ${password.length}`);

        // 1. EMERGENCY ENV-BASED FALLBACK
        const emergencyEmail = (process.env.EMERGENCY_ADMIN_EMAIL || "").trim().toLowerCase();
        const emergencyPassword = process.env.EMERGENCY_ADMIN_PASSWORD || "";
        if (emergencyEmail && emergencyPassword && email === emergencyEmail && password === emergencyPassword) {
          console.log("[AUTH] EMERGENCY FALLBACK MATCHED!");
          return {
            id: "emergency-1",
            email: process.env.EMERGENCY_ADMIN_EMAIL!,
            name: "Super Admin",
            isAdmin: true,
            is_admin: true,
            isVip: true,
            adminRole: 'super_admin',
          };
        }

        // 2. STANDARD DATABASE LOGIN
        const user = await queryOne<{
          id: number;
          email: string;
          password: string;
          name: string | null;
          is_admin: number | boolean;
          is_vip: number | boolean;
          admin_role: string | null;
        }>("SELECT id, email, password, name, is_admin, is_vip, admin_role FROM users WHERE LOWER(email) = ? LIMIT 1", [
          email,
        ]);

        if (!user) { console.warn(`[AUTH] User not found: ${email}`); return null; }

        const isValid = await bcrypt.compare(password, user.password);
        if (!isValid) { console.warn(`[AUTH] Invalid password for: ${email}`); return null; }

        console.log(`[AUTH] Login OK: ${email} (isAdmin: ${user.is_admin}, adminRole: ${user.admin_role})`);
        return {
          id: user.id.toString(),
          email: user.email,
          name: user.name ?? '',
          isAdmin: Boolean(user.is_admin),
          is_admin: Boolean(user.is_admin),
          isVip: Boolean(user.is_vip),
          adminRole: user.admin_role || null,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const u = user as AppUser;
        const t = token as AppToken;
        t.id = u.id;
        t.isAdmin = u.isAdmin;
        t.isVip = u.isVip;
        t.adminRole = u.adminRole ?? null;
        return t;
      }

      // In-process revocation check — pure memory, zero DB calls
      if ((token as AppToken).isAdmin && _revokedAt) {
        const iat = token.iat as number | undefined;
        if (iat && iat * 1000 < _revokedAt) {
          console.log(`[AUTH] Session revoked (in-process) for token iat=${iat}`);
          return {} as typeof token;
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        const t = token as AppToken;
        (session.user as AppUser).id = t.id ?? '';
        (session.user as AppUser).isAdmin = t.isAdmin ?? false;
        (session.user as AppUser).isVip = t.isVip ?? false;
        (session.user as AppUser).adminRole = t.adminRole ?? null;
      }
      return session;
    },
    async redirect({ url, baseUrl }) {
      if (url === baseUrl || url.startsWith(baseUrl + "/account/signin")) {
        return baseUrl + "/crm";
      }
      if (url.startsWith("/")) return `${baseUrl}${url}`;
      else if (new URL(url).origin === baseUrl) return url;
      return baseUrl;
    }
  },
  pages: { signIn: '/account/signin', error: '/account/signin' },
  session: { strategy: 'jwt' },
  secret: process.env.NEXTAUTH_SECRET,
};

// Security: a missing session secret means tokens are unsigned/forgeable.
// Fail loudly at runtime outside development so a misconfigured deploy never serves
// auth. Skipped during `next build` (no env yet) — guarded by NEXT_PHASE.
if (
  !process.env.NEXTAUTH_SECRET &&
  process.env.NODE_ENV === 'production' &&
  process.env.NEXT_PHASE !== 'phase-production-build'
) {
  throw new Error('NEXTAUTH_SECRET is required in production. Set it before starting the CRM.');
}
