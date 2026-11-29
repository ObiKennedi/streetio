import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { APIError, createAuthMiddleware } from "better-auth/api";

import { prisma } from "@/lib/prisma";
import { sendPasswordResetEmail, sendVerificationEmail } from "@/lib/email";
import { ANTI_SCAM_POLICY, POLICY_HEADER, readPolicyCookie } from "@/lib/policy";

export const auth = betterAuth({
  appName: "Street IO",
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: prismaAdapter(prisma, { provider: "postgresql" }),

  // ---- Credential login ------------------------------------------------------
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
    maxPasswordLength: 128,
    requireEmailVerification: true,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      // Don't await: keeps response time the same whether or not the email exists.
      void sendPasswordResetEmail({ to: user.email, name: user.name, url });
    },
  },

  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true, // unverified user tries to sign in → send a fresh link
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      void sendVerificationEmail({ to: user.email, name: user.name, url });
    },
  },

  // ---- Google OAuth ----------------------------------------------------------
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      prompt: "select_account",
    },
  },

  account: {
    // Same email via Google and password = one account (Google verifies emails).
    accountLinking: { enabled: true, trustedProviders: ["google"] },
  },

  user: {
    additionalFields: {
      role: { type: "string", defaultValue: "USER", input: false },
    },
  },

  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days
    updateAge: 60 * 60 * 24, // refresh daily
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },

  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60, max: 3 },
      "/request-password-reset": { window: 60, max: 3 },
    },
  },

  // ---- Anti-Scam Policy: no box, no account ---------------------------------
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/sign-up/email") return;
      if (ctx.headers?.get(POLICY_HEADER) !== ANTI_SCAM_POLICY.version) {
        throw new APIError("BAD_REQUEST", {
          message: "You must agree to the Anti-Scam Policy to create an account.",
        });
      }
    }),
  },

  databaseHooks: {
    user: {
      create: {
        after: async (user, ctx) => {
          const headers = ctx?.request?.headers ?? ctx?.headers;

          const viaForm =
            ctx?.path === "/sign-up/email" &&
            headers?.get(POLICY_HEADER) === ANTI_SCAM_POLICY.version;
          const viaGoogle = !viaForm && readPolicyCookie(headers?.get("cookie"));

          await prisma.$transaction([
            prisma.wallet.upsert({
              where: { userId: user.id },
              create: { userId: user.id },
              update: {},
            }),
            ...(viaForm || viaGoogle
              ? [
                  prisma.policyAcceptance.create({
                    data: {
                      userId: user.id,
                      policy: ANTI_SCAM_POLICY.slug,
                      version: ANTI_SCAM_POLICY.version,
                      method: viaForm ? "SIGN_UP_FORM" : "GOOGLE_SIGN_UP",
                      ipAddress: headers?.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
                      userAgent: headers?.get("user-agent") ?? null,
                    },
                  }),
                ]
              : []),
          ]);
          // No acceptance recorded (e.g. Google from the sign-in page)?
          // requireAgreedUser() sends them to /accept-policy before anything else.
        },
      },
    },
    session: {
      create: {
        // Suspended accounts can't start a new session (email or Google).
        before: async (session) => {
          const user = await prisma.user.findUnique({
            where: { id: session.userId },
            select: { suspendedAt: true },
          });
          if (user?.suspendedAt) {
            throw new APIError("FORBIDDEN", {
              message: "This account has been suspended. Contact support@streetio.com.",
              code: "ACCOUNT_SUSPENDED",
            });
          }
        },
      },
    },
  },

  // OAuth errors (e.g. a suspended Google account) land on the sign-in page.
  onAPIError: { errorURL: "/sign-in" },

  plugins: [nextCookies()], // must be last
});

export type Session = typeof auth.$Infer.Session;
