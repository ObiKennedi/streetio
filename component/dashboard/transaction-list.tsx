import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Receipt } from "lucide-react";
import type { TransactionItem } from "@/lib/dashboard";
import { formatDateTime, formatNaira } from "@/lib/format";

const STATUS_LABEL = { PENDING: "Awaiting confirmation", REJECTED: "Rejected", REVERSED: "Reversed", SUCCESS: null } as const;

export default function TransactionList({ items }: { items: TransactionItem[] }) {
  if (items.length === 0) {
    return (
      <div className="empty-state">
        <Receipt className="empty-state__icon" aria-hidden="true" />
        <p className="empty-state__title">No transactions yet</p>
        <p className="empty-state__text">Fund your wallet by bank transfer to buy your first article.</p>
      </div>
    );
  }

  return (
    <ul className="tx-list">
      {items.map((tx) => {
        const credit = tx.type === "CREDIT";
        const status = STATUS_LABEL[tx.status];
        const slug = tx.purchase?.article.slug;
        const Icon = credit ? ArrowDownLeft : ArrowUpRight;

        const body = (
          <>
            <span className={`tx-list__icon tx-list__icon--${credit ? "credit" : "debit"}`} aria-hidden="true">
              <Icon size={18} />
            </span>
            <span className="tx-list__main">
              <span className="tx-list__desc">{tx.description}</span>
              <span className="tx-list__meta">
                {formatDateTime(tx.createdAt)}
                {status && (
                  <span className={`tx-list__status tx-list__status--${tx.status.toLowerCase()}`}>{status}</span>
                )}
              </span>
              {tx.reviewNote && <span className="tx-list__note">{tx.reviewNote}</span>}
            </span>
            <span
              className={`tx-list__amount${credit && tx.status === "SUCCESS" ? " tx-list__amount--credit" : ""}${
                tx.status === "REJECTED" ? " tx-list__amount--void" : ""
              }`}
            >
              <span className="visually-hidden">{credit ? "Credit" : "Debit"} </span>
              {credit ? "+" : "−"}
              {formatNaira(tx.amount)}
            </span>
          </>
        );

        return (
          <li key={tx.id} className="tx-list__item">
            {slug ? (
              <Link href={`/articles/${slug}`} className="tx-list__row tx-list__row--link">
                {body}
              </Link>
            ) : (
              <div className="tx-list__row">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
