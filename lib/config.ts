/**
 * Central configuration for the standalone CRM.
 *
 * Everything that made the CRM specific to one host system is funneled through
 * here so the app can be dropped into ANY system that can provide a database
 * connection. Defaults are safe: integrations are OFF until explicitly enabled.
 */

// ─── Branding ────────────────────────────────────────────────────────────────
// Shown in the panel header and stamped onto generated PDF/Word/Excel exports.
// NEXT_PUBLIC_ prefix => available in the client bundle (the panel runs client-side).
export const CRM_BRAND_NAME = (process.env.NEXT_PUBLIC_CRM_BRAND || 'CRM').trim() || 'CRM';

// ─── Optional integrations (server-side) ──────────────────────────────────────
// These features read tables that belong to a HOST system (e.g. a booking site).
// When disabled, the related endpoints return empty results with `disabled: true`
// so the UI shows a clean "not configured" state instead of erroring.
const truthy = (v: unknown) => {
  const s = String(v ?? '').trim().toLowerCase();
  return s === '1' || s === 'true' || s === 'yes' || s === 'on';
};

export const INTEGRATIONS = {
  /** Import contacts from a host `bookings` table (+ `activities` for context). */
  bookingSync: truthy(process.env.CRM_ENABLE_BOOKING_SYNC),
  /** Read/write a host `partner_requests` table (partner applications). */
  partners: truthy(process.env.CRM_ENABLE_PARTNERS),
  /** Read a host `bookings`/`activities` table for the Bookings + Activities views. */
  activities: truthy(process.env.CRM_ENABLE_ACTIVITIES),
};
