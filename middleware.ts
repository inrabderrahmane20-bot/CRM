import { withAuth } from 'next-auth/middleware';
import { NextResponse } from 'next/server';

// Guards the CRM page routes. API routes under /api/crm enforce their own
// getServerSession + isAdmin checks, so they are intentionally NOT redirected
// here (an HTML redirect would break the panel's JSON fetches).

const blockedIps = new Set((process.env.BLOCKED_IPS || '').split(',').filter(Boolean));
const rateLimitMap = new Map<string, { count: number; lastRequest: number }>();

const RATE_LIMIT = 300; // requests per window per IP (unauthenticated)
const RATE_WINDOW = 60 * 1000; // 1 minute
const CLEANUP_INTERVAL = 5 * 60 * 1000;

let _lastCleanup = Date.now();
function maybePurge(now: number) {
  if (now - _lastCleanup < CLEANUP_INTERVAL) return;
  _lastCleanup = now;
  Array.from(rateLimitMap.entries()).forEach(([ip, data]) => {
    if (now - data.lastRequest > RATE_WINDOW) rateLimitMap.delete(ip);
  });
}

export default withAuth(
  function middleware(req) {
    const ip = req.ip || req.headers.get('x-forwarded-for') || 'unknown';

    // 1. Block listed IPs
    if (blockedIps.has(ip)) {
      return new NextResponse('Access Denied', { status: 403 });
    }

    const isAuth = !!req.nextauth.token;
    const isAdmin = !!req.nextauth.token?.isAdmin;
    const adminRole = req.nextauth.token?.adminRole as string | undefined | null;
    const path = req.nextUrl.pathname;
    const isAuthPage = path.startsWith('/account/signin');
    const isCrmRoute = path.startsWith('/crm');

    // 2. Rate-limit unauthenticated traffic (protects the login endpoint)
    if (!isAdmin) {
      const now = Date.now();
      maybePurge(now);
      const data = rateLimitMap.get(ip) || { count: 0, lastRequest: now };
      if (now - data.lastRequest > RATE_WINDOW) {
        data.count = 1;
        data.lastRequest = now;
      } else {
        data.count++;
      }
      rateLimitMap.set(ip, data);
      if (data.count > RATE_LIMIT) {
        return new NextResponse('Too Many Requests', { status: 429 });
      }
    }

    // 3. Signed-in users skip the login page
    if (isAuthPage) {
      if (isAuth) return NextResponse.redirect(new URL('/crm', req.url));
      return null;
    }

    // 4. Protect the CRM
    // TEMP DEV BYPASS: set to false (or delete this block's guard) to re-enable auth before deploy.
    const CRM_AUTH_BYPASS = true;
    if (isCrmRoute && !CRM_AUTH_BYPASS) {
      if (!isAuth) {
        let from = req.nextUrl.pathname;
        if (req.nextUrl.search) from += req.nextUrl.search;
        return NextResponse.redirect(
          new URL(`/account/signin?callbackUrl=${encodeURIComponent(from)}`, req.url)
        );
      }
      // Authenticated but not an admin, or a dashboard-only admin → no CRM access.
      if (!isAdmin || adminRole === 'dashboard_only') {
        return NextResponse.redirect(new URL('/account/signin', req.url));
      }
    }

    return null;
  },
  {
    callbacks: {
      async authorized() {
        return true; // gating handled manually above
      },
    },
  }
);

export const config = {
  matcher: ['/crm/:path*', '/account/signin'],
};
