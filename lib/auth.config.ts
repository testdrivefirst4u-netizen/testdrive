import type { NextAuthConfig } from "next-auth";
import { ADMIN_PORTAL_ROLES } from "@/lib/roles";

export const authConfig: NextAuthConfig = {
  secret:    process.env.NEXTAUTH_SECRET,
  trustHost: true,
  session:   { strategy: "jwt" },
  pages: {
    signIn: "/admin/login",
    error:  "/admin/login",
  },
  providers: [],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id          = (user as any).id;
        token.role        = (user as any).role;
        token.permissions = (user as any).permissions ?? [];
      }
      // Invalidate admin sessions issued to non-staff roles before the login fix.
      if (token.role && !(ADMIN_PORTAL_ROLES as readonly string[]).includes(token.role as string)) {
        return null;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id          = token.id ?? token.sub;
        (session.user as any).role        = token.role;
        (session.user as any).permissions = token.permissions ?? [];
      }
      return session;
    },
  },
};
