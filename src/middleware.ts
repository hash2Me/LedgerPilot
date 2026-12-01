import { withAuth } from "next-auth/middleware";

/**
 * NextAuth middleware — protects all dashboard & portal routes.
 * Publicly allows:
 * - / (Landing page)
 * - /login, /register (auth pages)
 * - /api/auth, /api/health
 */
export default withAuth({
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
});

export const config = {
  matcher: [
    "/((?!login|register|api/auth|api/health|_next/static|_next/image|favicon\\.ico).*)",
  ],
};
