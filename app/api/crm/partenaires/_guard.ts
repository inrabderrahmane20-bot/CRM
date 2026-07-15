import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/authOptions';

type SessionUser = { id?: string; email?: string; name?: string; isAdmin?: boolean };

/** Returns the admin session user, or null if the caller is not an authenticated admin. */
export async function getAdmin(): Promise<SessionUser | null> {
  const session = await getServerSession(authOptions);
  const user = session?.user as SessionUser | undefined;
  if (!user?.isAdmin) return null;
  return user;
}

/** Normalise mariadb DECIMAL (often a string) to a number or null. */
export const num = (v: unknown): number | null => {
  if (v === null || typeof v === 'undefined' || v === '') return null;
  const n = typeof v === 'number' ? v : parseFloat(String(v));
  return Number.isFinite(n) ? n : null;
};

/** Trim a string field to a non-empty value or null. */
export const str = (v: unknown): string | null => {
  if (typeof v !== 'string') return v == null ? null : String(v);
  const t = v.trim();
  return t === '' ? null : t;
};

/** Coerce an incoming value to a 0/1 tinyint. */
export const bit = (v: unknown): number => (v === true || v === 1 || v === '1' || v === 'true' ? 1 : 0);

/** Coerce an incoming date-ish value to YYYY-MM-DD or null. */
export const dateOnly = (v: unknown): string | null => {
  const s = str(v);
  if (!s) return null;
  // Accept already-ISO or DD/MM/YYYY
  const dmy = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (dmy) return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
};
