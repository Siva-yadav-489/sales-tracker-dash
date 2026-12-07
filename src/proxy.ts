import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

const publicRoutes = ["/login", "/signup"];

const publicStaticFiles = [
  "/sw.js",
  "/manifest.webmanifest",
  "/favicon.ico",
  "/file.svg",
  "/globe.svg",
  "/next.svg",
  "/vercel.svg",
  "/window.svg",
];

export function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;

  // Static and service worker files should never trigger auth redirects
  if (
    publicStaticFiles.includes(path) ||
    path.startsWith("/icons/") ||
    path.startsWith("/_next/") ||
    path.startsWith("/api/")
  ) {
    return NextResponse.next();
  }

  const sessionCookie = getSessionCookie(req);

  // If hitting root without a session cookie, immediately route to /login.
  // When a cookie is present, let Home verify the session in DB to avoid redirect loops on stale cookies.
  if (path === "/" && !sessionCookie) {
    return NextResponse.redirect(new URL("/login", req.nextUrl));
  }

  const isPublicRoute = publicRoutes.some(
    (route) => path === route || path.startsWith(`${route}/`)
  );

  // Redirect to /login if user is not authenticated on a protected route
  if (!isPublicRoute && !sessionCookie) {
    return NextResponse.redirect(new URL("/login", req.nextUrl));
  }

  // Do not redirect away from /login or /signup based solely on cookie presence;
  // LoginPage/SignupPage validate the session against the DB before redirecting.
  return NextResponse.next();
}

export default proxy;

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - api routes (/api/...)
     * - static files (_next/static, _next/image, favicon.ico)
     * - service worker and manifest (/sw.js, /manifest.webmanifest)
     * - public assets
     */
    "/((?!api|_next/static|_next/image|favicon.ico|sw.js|manifest.webmanifest|icons/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|webmanifest|js)$).*)",
  ],
};
