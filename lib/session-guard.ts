import type { JWT } from "next-auth/jwt";
import prisma from "@/lib/prisma";

// Sessions are stateless JWTs valid for 30 days. Without a server-side check, a password reset,
// deactivation, deletion or demotion would not end sessions that already exist. So every few
// minutes we re-read the user and drop the token if any of those happened since it was issued.
const RECHECK_MS = 5 * 60 * 1000;

export async function revalidateToken(token: JWT, allowedRoles: readonly string[]): Promise<JWT | null> {
  const id = (token.id ?? token.sub) as string | undefined;
  if (!id) return token;

  const now = Date.now();
  const checkedAt = (token.chk as number | undefined) ?? 0;
  if (now - checkedAt < RECHECK_MS) return token;

  let user: { role: string; isActive: boolean; passwordChangedAt: Date | null } | null;
  try {
    user = await prisma.user.findUnique({ where: { id }, select: { role: true, isActive: true, passwordChangedAt: true } });
  } catch {
    return token; // DB hiccup: don't log everyone out; try again on the next request
  }

  if (!user || !user.isActive || !allowedRoles.includes(user.role)) return null;
  if (token.role && token.role !== user.role) return null;

  const issuedAt = typeof token.iat === "number" ? token.iat * 1000 : 0;
  // iat has 1s resolution; allow a small margin so the login right after a reset survives.
  if (user.passwordChangedAt && user.passwordChangedAt.getTime() > issuedAt + 1000) return null;

  token.chk = now;
  return token;
}
