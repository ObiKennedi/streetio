import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, Landmark } from "lucide-react";
import DepositForm from "@/component/dashboard/deposit-form";
import { requireAgreedUser } from "@/lib/session";
import { MAX_PENDING_DEPOSITS, countPendingDeposits, getActiveBankAccounts, getDepositCode } from "@/lib/deposits";

export const metadata: Metadata = { title: "Fund wallet · Street IO" };

export default async function DepositPage() {
  const { user } = await requireAgreedUser("/dashboard/deposit");
  const [accounts, depositCode, pending] = await Promise.all([
    getActiveBankAccounts(),
    getDepositCode(user.id),
    countPendingDeposits(user.id),
  ]);

  return (
    <>
      <header className="page-head">
        <Link href="/dashboard" className="page-head__back">
          <ChevronLeft aria-hidden="true" size={18} />
          Wallet
        </Link>
        <h1 className="page-head__title">Fund wallet</h1>
      </header>

      {accounts.length === 0 ? (
        <div className="empty-state">
          <Landmark className="empty-state__icon" aria-hidden="true" />
          <p className="empty-state__title">Deposits are paused</p>
          <p className="empty-state__text">We&rsquo;re updating our bank details. Check back shortly.</p>
        </div>
      ) : pending >= MAX_PENDING_DEPOSITS ? (
        <div className="empty-state">
          <Landmark className="empty-state__icon" aria-hidden="true" />
          <p className="empty-state__title">{pending} deposits waiting</p>
          <p className="empty-state__text">
            We&rsquo;re checking your earlier deposits. You can send another once one has been confirmed.
          </p>
          <Link href="/dashboard" className="btn btn--quiet">Back to wallet</Link>
        </div>
      ) : (
        <DepositForm accounts={accounts} depositCode={depositCode} pending={pending} />
      )}
    </>
  );
}
