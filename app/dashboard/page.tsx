import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import TransactionList from "@/component/dashboard/transaction-list";
import { requireAgreedUser } from "@/lib/session";
import { countLibrary, getTransactions, getWallet } from "@/lib/dashboard";
import { formatNaira } from "@/lib/format";

export const metadata: Metadata = { title: "Wallet · Street IO" };

export default async function WalletPage() {
  const { user } = await requireAgreedUser("/dashboard");
  const wallet = await getWallet(user.id);
  const [{ items }, owned] = await Promise.all([
    getTransactions(wallet.id, { take: 8 }),
    countLibrary(user.id),
  ]);

  return (
    <>
      <header className="page-head">
        <p className="page-head__eyebrow">Hi, {user.name.split(" ")[0]}</p>
        <h1 className="page-head__title">Wallet</h1>
      </header>

      <section className="wallet-card" aria-labelledby="wallet-label">
        <p id="wallet-label" className="wallet-card__label">Available balance</p>
        <p className="wallet-card__balance">{formatNaira(wallet.balance)}</p>
        <p className="wallet-card__meta">
          {owned === 1 ? "1 article" : `${owned} articles`} in your library
        </p>
        <div className="wallet-card__actions">
          <Link href="/dashboard/deposit" className="btn btn--unlock">
            <Plus aria-hidden="true" size={18} />
            Fund wallet
          </Link>
          <Link href="/dashboard/new" className="wallet-card__link">
            Browse articles
          </Link>
        </div>
      </section>

      <section className="section" aria-labelledby="tx-title">
        <div className="section__head">
          <h2 id="tx-title" className="section__title">Transactions</h2>
          {items.length > 0 && (
            <Link href="/dashboard/transactions" className="section__link">
              See all
            </Link>
          )}
        </div>
        <TransactionList items={items} />
      </section>
    </>
  );
}
