/**
 * Promote an existing account to admin.
 *
 *   npx tsx scripts/make-admin.ts you@example.com
 *
 * The person must have signed up (and agreed to the Anti-Scam Policy) first.
 * Pass --revoke to turn an admin back into a normal user.
 */
import "dotenv/config";
import { prisma } from "../lib/prisma";

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  const revoke = process.argv.includes("--revoke");
  if (!email || !email.includes("@")) {
    console.error("Usage: npx tsx scripts/make-admin.ts <email> [--revoke]");
    process.exit(1);
  }

  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, name: true, role: true } });
  if (!user) {
    console.error(`No account found for ${email}. Sign up first.`);
    process.exit(1);
  }

  await prisma.user.update({ where: { id: user.id }, data: { role: revoke ? "USER" : "ADMIN" } });
  console.log(`${user.name} <${email}> is now ${revoke ? "a USER" : "an ADMIN"}.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
