import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

/**
 * NextAuth configuration for LedgerPilot.
 *
 * Uses JWT strategy with a Credentials provider that authenticates
 * against the Prisma User table. Custom callbacks expose the user's
 * role and firmId on the session object.
 */
export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET || "ledgerpilot-super-secret-jwt-key-2026-development",
  session: {
    strategy: "jwt",
  },

  pages: {
    signIn: "/login",
  },

  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        try {
          const user = await prisma.user.findUnique({
            where: { email: credentials.email },
          });

          if (user && user.hashedPassword) {
            const isValid = await bcrypt.compare(
              credentials.password,
              user.hashedPassword
            );

            if (isValid) {
              return {
                id: user.id,
                email: user.email,
                name: user.fullName,
                role: user.role,
                firmId: user.firmId,
              };
            }
          }
        } catch (dbErr) {
          console.warn("Database lookup failed, checking demo fallback accounts:", dbErr);
        }

        // Demo fallback accounts for immediate development preview
        const demoAccounts = [
          {
            email: "partner@apexcpa.com",
            name: "Sarah Jenkins, CPA",
            role: "ADMIN" as const,
            firmId: "demo-firm-apex-cpa",
          },
          {
            email: "accountant@apexcpa.com",
            name: "Marcus Vance",
            role: "ACCOUNTANT" as const,
            firmId: "demo-firm-apex-cpa",
          },
          {
            email: "alex@nexusdynamics.io",
            name: "Alex Mercer",
            role: "CLIENT" as const,
            firmId: "demo-firm-apex-cpa",
          },
        ];

        const match = demoAccounts.find(
          (acc) => acc.email.toLowerCase() === credentials.email.toLowerCase()
        );

        if (match && credentials.password === "Password123!") {
          return {
            id: `usr-${match.role.toLowerCase()}`,
            email: match.email,
            name: match.name,
            role: match.role,
            firmId: match.firmId,
          };
        }

        return null;
      },
    }),
  ],

  callbacks: {
    async jwt({ token, user }) {
      // On initial sign-in, persist role + firmId into the JWT
      if (user) {
        const u = user as unknown as Record<string, unknown>;
        token.role = u.role;
        token.firmId = u.firmId;
      }
      return token;
    },

    async session({ session, token }) {
      // Expose role + firmId on the client-side session
      if (session.user) {
        const sUser = session.user as unknown as Record<string, unknown>;
        sUser.id = token.sub;
        sUser.role = token.role;
        sUser.firmId = token.firmId;
      }
      return session;
    },
  },
};
