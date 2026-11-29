import "server-only";
import { randomInt } from "node:crypto";
import { prisma } from "@/lib/prisma";

/** At most this many deposits can wait for review per user. */
export const MAX_PENDING_DEPOSITS = 3;

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O, 1/I
const randomCode = (len: number) => Array.from({ length: len }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

/**
 * The user's permanent narration code (e.g. "SIO-7KQ2MD"). Users put it in
 * their transfer narration so admins can match a bank credit to an account.
 */
export async function getDepositCode(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { depositCode: true } });
  if (user.depositCode) return user.depositCode;

  for (let attempt = 0; attempt < 5; attempt++) {
    const code = `SIO-${randomCode(6)}`;
    try {
      // Only sets it if still empty, so two parallel requests can't overwrite each other.
      const { count } = await prisma.user.updateMany({
        where: { id: userId, depositCode: null },
        data: { depositCode: code },
      });
      if (count === 1) return code;
      const again = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { depositCode: true } });
      if (again.depositCode) return again.depositCode; // another request set it first
    } catch (err) {
      if ((err as { code?: string })?.code !== "P2002") throw err; // P2002 = code taken, try another
    }
  }
  throw new Error("Couldn't generate a deposit code");
}

/** Unique deposit reference, easy to read out: DEP-8K2QJ7MX */
export const newDepositReference = () => `DEP-${randomCode(8)}`;

export function getEnvBankAccount() {
  const bankName = process.env.MANUAL_PAYMENT_BANK?.trim();
  const accountNumber = process.env.MANUAL_PAYMENT_ACCOUNT_NUMBER?.trim();
  const accountName = process.env.MANUAL_PAYMENT_ACCOUNT_NAME?.trim();
  if (!bankName || !accountNumber || !accountName) return null;
  return { id: "env-manual-payment", bankName, accountName, accountNumber };
}

export async function getActiveBankAccounts() {
  const [active, total] = await Promise.all([
    prisma.bankAccount.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: { id: true, bankName: true, accountName: true, accountNumber: true },
    }),
    prisma.bankAccount.count(),
  ]);
  if (active.length > 0 || total > 0) return active;
  const envAccount = getEnvBankAccount();
  return envAccount ? [envAccount] : [];
}

export const countPendingDeposits = (userId: string) =>
  prisma.walletTransaction.count({
    where: { reason: "FUNDING", status: "PENDING", wallet: { userId } },
  });
