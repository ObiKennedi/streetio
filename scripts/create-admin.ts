/**
 * Create a ready-to-use admin account (email verified, Anti-Scam Policy accepted,
 * wallet created, credential password hashed with Better Auth's scrypt hasher).
 *
 *   npx tsx scripts/create-admin.ts <email> [password] [name]
 *
 * If password is omitted, a cryptographically random password is generated.
 */
import "dotenv/config";
import crypto from "node:crypto";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { prisma } from "../lib/prisma";
import { ANTI_SCAM_POLICY } from "../lib/policy";

function generatePassword(length = 16) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*";
  return Array.from({ length }, () => chars[crypto.randomInt(chars.length)]).join("");
}

function randomId() {
  return crypto.randomBytes(16).toString("hex");
}

async function main() {
  const email = (process.argv[2] ?? "admin@streetio.org").trim().toLowerCase();
  const password = process.argv[3] ?? generatePassword(16);
  const name = process.argv[4]?.trim() || "Street IO Admin";

  if (!email.includes("@")) {
    console.error("Usage: npx tsx scripts/create-admin.ts <email> [password] [name]");
    process.exit(1);
  }
  if (password.length < 10) {
    console.error("Password must be at least 10 characters.");
    process.exit(1);
  }

  const passwordHash = await hashPassword(password);
  const verified = await verifyPassword({ hash: passwordHash, password });
  if (!verified) throw new Error("Password hash verification failed");

  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  const userId = existing?.id ?? randomId();

  await prisma.$transaction(async (tx) => {
    if (existing) {
      await tx.user.update({
        where: { id: userId },
        data: { name, emailVerified: true, role: "ADMIN", suspendedAt: null, suspendedReason: null },
      });
    } else {
      await tx.user.create({
        data: { id: userId, name, email, emailVerified: true, role: "ADMIN" },
      });
    }

    const credAccount = await tx.account.findFirst({
      where: { userId, providerId: "credential" },
      select: { id: true },
    });

    if (credAccount) {
      await tx.account.update({
        where: { id: credAccount.id },
        data: { password: passwordHash },
      });
    } else {
      await tx.account.create({
        data: {
          id: randomId(),
          userId,
          accountId: userId,
          providerId: "credential",
          password: passwordHash,
        },
      });
    }

    await tx.wallet.upsert({
      where: { userId },
      create: { userId },
      update: {},
    });

    await tx.policyAcceptance.upsert({
      where: {
        userId_policy_version: {
          userId,
          policy: ANTI_SCAM_POLICY.slug,
          version: ANTI_SCAM_POLICY.version,
        },
      },
      create: {
        userId,
        policy: ANTI_SCAM_POLICY.slug,
        version: ANTI_SCAM_POLICY.version,
        method: "SIGN_UP_FORM",
      },
      update: {},
    });
  });

  console.log("Admin account ready!");
  console.log(`Email:    ${email}`);
  console.log(`Password: ${password}`);
  console.log(`Role:     ADMIN`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
