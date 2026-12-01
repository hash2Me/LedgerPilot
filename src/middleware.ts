import { withAuth } from "next-auth/middleware";

/**
 * NextAuth middleware — protects all dashboard routes.
 * Unauthenticated users are redirected to /login.
 */
export default withAuth({
  secret: process.env.NEXTAUTH_SECRET || "ledgerpilot-super-secret-jwt-key-2026-development",
  pages: {
    signIn: "/login",
  },
});

export const config = {
  // Protect all routes under /dashboard and the root dashboard page
  // Allow auth-related routes, static files, and API auth routes publicly
  matcher: [
    /*
     * Match all request paths except:
     * - /login, /register (auth pages)
     * - /api/auth, /api/health (NextAuth & healthcheck API routes)
     * - /_next (Next.js internals)
     * - /favicon.ico, /images, etc. (static files)
     */
    "/((?!login|register|api/auth|api/health|_next/static|_next/image|favicon\\.ico).*)",
  ],
};
