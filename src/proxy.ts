import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

const publicRoutes = ["/login", "/signup"];

export function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const sessionCookie = getSessionCookie(req);

  // If hitting root directly, immediately route based on session cookie
  if (path === "/") {
    return NextResponse.redirect(
      new URL(sessionCookie ? "/dashboard" : "/login", req.nextUrl)
    );
  }

  const isPublicRoute = publicRoutes.some(
    (route) => path === route || path.startsWith(`${route}/`)
  );

  // Redirect to /login if user is not authenticated on a protected route
  if (!isPublicRoute && !sessionCookie) {
    return NextResponse.redirect(new URL("/login", req.nextUrl));
  }

  // Redirect to /dashboard if user is already authenticated on an auth page
  if (isPublicRoute && sessionCookie) {
    return NextResponse.redirect(new URL("/dashboard", req.nextUrl));
  }

  return NextResponse.next();
}

export default proxy;

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - api routes (/api/...)
     * - static files (_next/static, _next/image, favicon.ico)
     * - public assets
     */
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
