import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import { revalidateToken } from "@/lib/session-guard";
import { authConfig } from "@/lib/auth.config";
import type { Role } from "@prisma/client";
import { ADMIN_PORTAL_ROLES } from "@/lib/roles";

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  callbacks: {
    ...authConfig.callbacks,
    // Re-check the user every few minutes: ends sessions after a password change, deactivation or role change.
    async jwt(params) {
      const token = await authConfig.callbacks!.jwt!(params);
      return token ? revalidateToken(token, ADMIN_PORTAL_ROLES) : null;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
  adapter: PrismaAdapter(prisma),
  trustHost: true,
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const user = await prisma.user.findUnique({
          where: { email: credentials.email as string },
        });

        if (!user || !user.password) return null;
        // Only staff may hold an admin session; dealers/drivers use their own portals.
        if (!(ADMIN_PORTAL_ROLES as readonly string[]).includes(user.role)) return null;

        const valid = await bcrypt.compare(
          credentials.password as string,
          user.password
        );
        if (!valid) return null;

        return {
          id:          user.id,
          name:        user.name,
          email:       user.email,
          role:        user.role,
          permissions: user.permissions ?? [],
        };
      },
    }),
  ],
});

export type SessionUser = {
  id: string;
  name?: string | null;
  email?: string | null;
  role: Role;
  permissions: string[];
};
