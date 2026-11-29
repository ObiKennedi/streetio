"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Lock, Wallet } from "lucide-react";
import { buyArticleAction, type BuyState } from "@/app/(root)/articles/actions";
import { formatNaira } from "@/lib/format";

type Props = {
  articleId: string;
  slug: string;
  price: number; // kobo
  balance: number; // kobo
};

export default function BuyPanel({ articleId, slug, price, balance }: Props) {
  const [confirming, setConfirming] = useState(false);
  const [state, action, pending] = useActionState<BuyState, FormData>(buyArticleAction, {});

  const free = price === 0;
  const short = price - balance;
  const canAfford = free || short <= 0;

  return (
    <div className="buy-panel">
      <div className="buy-panel__price-row">
        <span className="buy-panel__price">{free ? "Free" : formatNaira(price)}</span>
        {!free && <span className="buy-panel__once">One-time · yours to keep</span>}
      </div>

      {!free && (
        <p className="buy-panel__balance">
          <Wallet aria-hidden="true" size={16} />
          Wallet balance: <strong>{formatNaira(balance)}</strong>
        </p>
      )}

      {!canAfford ? (
        <>
          <p className="buy-panel__short" role="status">
            You need {formatNaira(short)} more to buy this article.
          </p>
          <Link href="/dashboard/deposit" className="btn btn--unlock btn--block">
            Fund wallet
          </Link>
        </>
      ) : (
        <form action={action} className="buy-panel__form">
          <input type="hidden" name="articleId" value={articleId} />
          <input type="hidden" name="slug" value={slug} />

          {free ? (
            <button type="submit" className="btn btn--primary btn--block" disabled={pending}>
              {pending ? "Adding…" : "Add to library — free"}
            </button>
          ) : !confirming ? (
            <button type="button" className="btn btn--unlock btn--block" onClick={() => setConfirming(true)}>
              <Lock aria-hidden="true" size={16} />
              Buy for {formatNaira(price)}
            </button>
          ) : (
            <div className="buy-panel__confirm" role="group" aria-label="Confirm purchase">
              <p className="buy-panel__confirm-text">
                Pay <strong>{formatNaira(price)}</strong> from your wallet? You&rsquo;ll have{" "}
                {formatNaira(balance - price)} left.
              </p>
              <div className="buy-panel__confirm-actions">
                <button type="submit" className="btn btn--unlock" disabled={pending}>
                  {pending ? "Buying…" : "Confirm"}
                </button>
                <button type="button" className="btn btn--quiet" onClick={() => setConfirming(false)} disabled={pending}>
                  Cancel
                </button>
              </div>
            </div>
          )}
        </form>
      )}

      {state.error && (
        <p className="form-error" role="alert">
          {state.error}
          {state.code === "INSUFFICIENT_FUNDS" && (
            <>
              {" "}
              <Link href="/dashboard/deposit">Fund wallet</Link>
            </>
          )}
        </p>
      )}
    </div>
  );
}
