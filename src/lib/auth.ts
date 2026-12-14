import NextAuth, { CredentialsSignin, type NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { z } from "zod";
import type { Role } from "@prisma/client";
import { db } from "@/lib/db";
import { cache, enforceRateLimit } from "@/lib/redis";

class EmailNotVerified extends CredentialsSignin { override code = "unverified"; }
class AccountSuspended extends CredentialsSignin { override code = "suspended"; }
class TooManyAttempts extends CredentialsSignin { override code = "rate_limited"; }

const credentialsSchema = z.object({ email: z.string().trim().email(), password: z.string().min(1).max(200) });

/** A dummy hash so unknown emails take as long as wrong passwords. */
const TIMING_HASH = "$2b$12$NLBhc04hhNBZK5rBwgiavO9F1ANfXKTCFzhbSFG0T4386Q0uCWnHy";

export const MAX_LOGIN_ATTEMPTS = 10;
/**
 * Failed sign-ins per network address, so guessing across many accounts is slowed too (sign-in can be posted
 * without reCAPTCHA). Only failures count: many mobile users in Nigeria share one carrier address.
 */
export const MAX_FAILED_LOGINS_PER_IP = 50;

function clientIp(request: Request | undefined) {
  const h = request?.headers;
  return h?.get("x-real-ip")?.trim() || h?.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

const providers: NextAuthConfig["providers"] = [
  Credentials({
    credentials: { email: { label: "Email", type: "email" }, password: { label: "Password", type: "password" } },
    async authorize(credentials, request) {
      const parsed = credentialsSchema.safeParse(credentials);
      if (!parsed.success) return null;
      const email = parsed.data.email.toLowerCase();
      const limit = await enforceRateLimit(`login:${email}`, MAX_LOGIN_ATTEMPTS, 15 * 60);
      if (!limit.allowed) throw new TooManyAttempts();
      const ipKey = `rate:login-fail-ip:${clientIp(request)}`;
      if (Number((await cache().get(ipKey)) ?? 0) >= MAX_FAILED_LOGINS_PER_IP) throw new TooManyAttempts();
      const user = await db.user.findUnique({ where: { email } });
      const valid = await bcrypt.compare(parsed.data.password, user?.passwordHash ?? TIMING_HASH);
      if (!user?.passwordHash || !valid) {
        await cache().increment(ipKey, 15 * 60);
        return null;
      }
      if (user.suspendedAt) throw new AccountSuspended();
      if (!user.emailVerified) throw new EmailNotVerified();
      return { id: user.id, name: user.name, email: user.email, image: user.image, role: user.role, sessionVersion: user.sessionVersion };
    },
  }),
];

export const googleEnabled = Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);
if (googleEnabled) providers.push(Google({ clientId: process.env.AUTH_GOOGLE_ID, clientSecret: process.env.AUTH_GOOGLE_SECRET }));

export const authConfig = {
  providers,
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60, updateAge: 24 * 60 * 60 },
  pages: { signIn: "/login", error: "/login" },
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider !== "google") return true;
      const email = user.email?.toLowerCase();
      // Google must confirm the address before it can be linked to an account.
      if (!email || profile?.email_verified !== true) return "/login?error=google_unverified";
      const existing = await db.user.findUnique({ where: { email } });
      if (existing?.suspendedAt) return "/login?error=suspended";
      const record = existing
        ? await db.user.update({ where: { id: existing.id }, data: { emailVerified: existing.emailVerified ?? new Date(), image: existing.image ?? user.image } })
        : await db.user.create({ data: { email, name: user.name?.trim() || email.split("@")[0] || "Student", image: user.image, emailVerified: new Date() } });
      user.id = record.id;
      user.role = record.role;
      user.sessionVersion = record.sessionVersion;
      return true;
    },
    /**
     * Runs on every request that reads the session. The user row is checked each
     * time so suspension, role changes and password changes take effect at once.
     */
    async jwt({ token, user }) {
      if (user?.id) {
        token.id = user.id;
        token.role = user.role ?? "STUDENT";
        token.sv = user.sessionVersion ?? 0;
      }
      const id = typeof token.id === "string" ? token.id : null;
      if (!id) return null;
      const current = await db.user.findUnique({ where: { id }, select: { role: true, name: true, suspendedAt: true, sessionVersion: true } });
      if (!current || current.suspendedAt || current.sessionVersion !== token.sv) return null;
      token.role = current.role;
      token.name = current.name;
      return token;
    },
    session({ session, token }) {
      session.user.id = String(token.id ?? "");
      session.user.role = (token.role ?? "STUDENT") as Role;
      return session;
    },
  },
  events: {
    async signIn({ user }) {
      if (user.id) await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } }).catch(() => undefined);
    },
  },
} satisfies NextAuthConfig;

export const { handlers, auth, signIn, signOut } = NextAuth(authConfig);
