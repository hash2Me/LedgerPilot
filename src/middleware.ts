import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

/**
 * NextAuth middleware — protects all dashboard & portal routes
 * and enforces role-based access control (CLIENT vs. ADMIN/ACCOUNTANT).
 * Publicly allows:
 * - / (Landing page)
 * - /login, /register (auth pages)
 * - /api/auth, /api/health
 */
export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const role = (token?.role as string | undefined) || "";
    const pathname = req.nextUrl.pathname;

    // Restrict firm-only routes from CLIENT users
    if (
      role === "CLIENT" &&
      (pathname.startsWith("/clients") || pathname.startsWith("/voice-notes"))
    ) {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }

    // Restrict new-client onboarding to ADMIN only
    if (role === "ACCOUNTANT" && pathname.startsWith("/clients/new")) {
      return NextResponse.redirect(new URL("/clients", req.url));
    }

    return NextResponse.next();
  },
  {
    secret:
      process.env.NEXTAUTH_SECRET ||
      "ledgerpilot-super-secret-jwt-key-2026-development",
    pages: {
      signIn: "/login",
    },
    callbacks: {
      authorized: ({ req, token }) => {
        if (req.nextUrl.pathname === "/") {
          return true;
        }
        return Boolean(token);
      },
    },
  }
);

export const config = {
  matcher: [
    "/((?!login|register|api/auth|api/health|_next/static|_next/image|favicon\\.ico).*)",
  ],
};
