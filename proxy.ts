import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  ADMIN_COOKIE,
  adminCookieOptions,
  readAdminSession,
  sessionNeedsSetup,
  touchAdminSession,
} from "@/lib/session";
import { isAllowedOrigin } from "@/lib/siteUrl";

const SUSPICIOUS =
  /\.(env|git|sql|bak|old|php|asp|aspx|cgi)$|\/(wp-admin|wp-login|phpmyadmin|admin\.php|\.aws)/i;

function corsBlocked() {
  return NextResponse.json(
    { ok: false, error: "Cross-origin request blocked" },
    { status: 403 },
  );
}

/** Deny foreign browser origins on /api. Same-origin / no Origin stay allowed. */
function enforceApiOrigin(request: NextRequest): NextResponse | null {
  const { pathname } = request.nextUrl;
  if (!pathname.startsWith("/api")) return null;
  const origin = request.headers.get("origin");
  if (!origin) return null;
  if (!isAllowedOrigin(origin)) return corsBlocked();
  if (request.method === "OPTIONS") {
    return new NextResponse(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Methods": "GET,POST,PATCH,PUT,DELETE,OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
        "Access-Control-Allow-Credentials": "true",
        "Access-Control-Max-Age": "600",
        Vary: "Origin",
      },
    });
  }
  return null;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Lightweight edge WAF: drop obvious scanner probes early.
  if (SUSPICIOUS.test(pathname)) {
    return new NextResponse(null, { status: 404 });
  }

  const cors = enforceApiOrigin(request);
  if (cors) return cors;

  const requestHeaders = new Headers(request.headers);
  // Lets not-found / server components see the attempted path for related suggestions.
  requestHeaders.set("x-thruxta-pathname", pathname);
  const rawCookie = request.cookies.get(ADMIN_COOKIE)?.value;
  const session = await readAdminSession(rawCookie);
  const isPublicPage = !pathname.startsWith("/admin") && !pathname.startsWith("/api");
  if (session && isPublicPage) {
    requestHeaders.set("x-thruxta-cms", "1");
  }

  const withAdminHeaders = (response: NextResponse) => {
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive, nosnippet, noimageindex");
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  };

  const next = async () => {
    const response = withAdminHeaders(NextResponse.next({ request: { headers: requestHeaders } }));
    // Sliding idle refresh on every authenticated admin hit.
    if (session && rawCookie) {
      const touched = await touchAdminSession(rawCookie);
      if (touched) {
        response.cookies.set(ADMIN_COOKIE, touched.token, adminCookieOptions());
      }
    }
    return response;
  };

  const isLoginPage = pathname === "/admin/login";
  const isSetupPage = pathname === "/admin/setup";
  const isLoginApi = pathname === "/api/admin/login" || pathname === "/api/admin/login/2fa";
  const isSetupApi = pathname === "/api/admin/setup";
  const isLogoutApi = pathname === "/api/admin/logout";
  const isSessionTouch = pathname === "/api/admin/session/touch";
  const isAdminPage = pathname.startsWith("/admin");
  const isAdminApi = pathname.startsWith("/api/admin");

  if (!isAdminPage && !isAdminApi) {
    return NextResponse.next({ request: { headers: requestHeaders } });
  }
  if (isLoginPage || isLoginApi || isLogoutApi) return next();

  if (session) {
    const needsSetup = sessionNeedsSetup(session);
    if (needsSetup) {
      // Let setup + session touch run so they can clear a stale setupRequired cookie
      // once the DB says onboarding is complete.
      if (isSetupPage || isSetupApi || isSessionTouch) return next();
      if (isAdminApi) {
        return withAdminHeaders(
          NextResponse.json(
            { ok: false, error: "Finish first-time setup before using the admin desk" },
            { status: 403 },
          ),
        );
      }
      // Bounce through setup so GET /api/admin/setup can refresh the cookie.
      const url = request.nextUrl.clone();
      url.pathname = "/admin/setup";
      url.search = "";
      return withAdminHeaders(NextResponse.redirect(url));
    }
    if (isSetupPage) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin";
      url.search = "";
      return withAdminHeaders(NextResponse.redirect(url));
    }
    if (isSessionTouch) {
      const response = withAdminHeaders(NextResponse.json({ ok: true }));
      const touched = await touchAdminSession(rawCookie);
      if (touched) {
        response.cookies.set(ADMIN_COOKIE, touched.token, adminCookieOptions());
      }
      return response;
    }
    return next();
  }

  if (isAdminApi) {
    return withAdminHeaders(
      NextResponse.json({ ok: false, error: "Sign in required" }, { status: 401 }),
    );
  }

  const url = request.nextUrl.clone();
  url.pathname = "/admin/login";
  url.search = "";
  return withAdminHeaders(NextResponse.redirect(url));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|images/|icon|uploads/).*)"],
};
