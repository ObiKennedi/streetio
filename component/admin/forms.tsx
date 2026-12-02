"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import type { ContactStatus } from "@/generated/prisma/client";
import {
  adjustWallet,
  approveDeposit,
  deleteArticle,
  deleteBankAccount,
  deleteCategory,
  refundPurchase,
  rejectDeposit,
  saveBankAccount,
  saveCategory,
  sendTelegramTest,
  setMessageStatus,
  setSuspension,
  type ActionState,
} from "@/app/admin/actions";

type Action = (prev: ActionState, fd: FormData) => Promise<ActionState>;

/**
 * Runs a server action without React's automatic form reset (so errors keep
 * what was typed), resets on success when asked, and can confirm first.
 */
function useAdminForm(action: Action, { resetOnOk = false, confirm }: { resetOnOk?: boolean; confirm?: string } = {}) {
  const [state, dispatch, pending] = useActionState<ActionState, FormData>(action, {});
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok && resetOnOk) ref.current?.reset();
  }, [state, resetOnOk]);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (confirm && !window.confirm(confirm)) return;
    const fd = new FormData(e.currentTarget);
    startTransition(() => dispatch(fd));
  };

  return { state, pending, ref, onSubmit, fe: state.fieldErrors ?? {} };
}

function Messages({ state }: { state: ActionState }) {
  if (state.error) return <p className="form-error" role="alert">{state.error}</p>;
  if (state.ok) return <p className="form-ok" role="status">{state.ok}</p>;
  return null;
}

function SubmitButton({ label, pendingLabel, className }: { label: string; pendingLabel: string; className: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending}>
      {pending ? pendingLabel : label}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Articles
// ---------------------------------------------------------------------------

export function DeleteArticleForm({ id }: { id: string }) {
  const { state, pending, ref, onSubmit } = useAdminForm(deleteArticle, {
    confirm: "Delete this article and its cover image for good? This can't be undone.",
  });
  return (
    <form ref={ref} onSubmit={onSubmit} className="a-form">
      <input type="hidden" name="id" value={id} />
      <p className="a-field__hint">Nobody has bought this article yet, so it can be deleted permanently.</p>
      <Messages state={state} />
      <button type="submit" className="btn btn--danger" disabled={pending}>
        {pending ? "Deleting…" : "Delete article"}
      </button>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

type CategoryValues = { id: string; name: string; slug: string; description: string | null; sortOrder: number };

export function CategoryForm({ category }: { category?: CategoryValues }) {
  const { state, pending, ref, onSubmit, fe } = useAdminForm(saveCategory, { resetOnOk: !category });
  const idp = category ? `cat-${category.id}` : "cat-new";

  return (
    <form ref={ref} onSubmit={onSubmit} className="a-form a-form--grid">
      {category && <input type="hidden" name="id" value={category.id} />}
      <label className="a-field">
        <span className="a-field__label">Name</span>
        <input id={`${idp}-name`} name="name" className="a-field__input" defaultValue={category?.name} maxLength={60} required aria-invalid={!!fe.name} />
        {fe.name && <span className="a-field__err">{fe.name}</span>}
      </label>
      <label className="a-field">
        <span className="a-field__label">Slug <span className="a-field__optional">(auto)</span></span>
        <input name="slug" className="a-field__input a-field__input--mono" defaultValue={category?.slug} maxLength={120} />
      </label>
      <label className="a-field a-form__wide">
        <span className="a-field__label">Description <span className="a-field__optional">(optional)</span></span>
        <input name="description" className="a-field__input" defaultValue={category?.description ?? ""} maxLength={280} aria-invalid={!!fe.description} />
        {fe.description && <span className="a-field__err">{fe.description}</span>}
      </label>
      <label className="a-field a-field--narrow">
        <span className="a-field__label">Order</span>
        <input name="sortOrder" type="number" className="a-field__input" defaultValue={category?.sortOrder ?? 0} />
      </label>
      <div className="a-form__actions">
        <Messages state={state} />
        <button type="submit" className={`btn ${category ? "btn--quiet" : "btn--primary"}`} disabled={pending}>
          {pending ? "Saving…" : category ? "Save" : "Add category"}
        </button>
      </div>
    </form>
  );
}

export function DeleteCategoryButton({ id, name, count }: { id: string; name: string; count: number }) {
  return (
    <form
      action={deleteCategory}
      onSubmit={(e) => {
        const msg = count
          ? `Delete "${name}"? Its ${count} ${count === 1 ? "article becomes" : "articles become"} uncategorised.`
          : `Delete "${name}"?`;
        if (!window.confirm(msg)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <SubmitButton label="Delete" pendingLabel="Deleting…" className="btn btn--quiet a-btn--danger-text" />
    </form>
  );
}

// ---------------------------------------------------------------------------
// Users & money
// ---------------------------------------------------------------------------

export function AdjustWalletForm({ userId }: { userId: string }) {
  const { state, pending, ref, onSubmit, fe } = useAdminForm(adjustWallet, {
    resetOnOk: true,
    confirm: "Change this user's wallet balance? It's recorded in their transaction history.",
  });

  return (
    <form ref={ref} onSubmit={onSubmit} className="a-form">
      <input type="hidden" name="userId" value={userId} />
      <div className="a-segment" role="radiogroup" aria-label="Direction">
        <label><input type="radio" name="direction" value="CREDIT" defaultChecked /><span>Add money</span></label>
        <label><input type="radio" name="direction" value="DEBIT" /><span>Remove money</span></label>
      </div>
      <label className="a-field">
        <span className="a-field__label">Amount (₦)</span>
        <input name="amount" type="number" inputMode="decimal" min="0.01" step="0.01" className="a-field__input" required aria-invalid={!!fe.amount} />
        {fe.amount && <span className="a-field__err">{fe.amount}</span>}
      </label>
      <label className="a-field">
        <span className="a-field__label">Reason</span>
        <input name="note" maxLength={140} className="a-field__input" placeholder="e.g. Correction for deposit DEP-8K2QJ7MX" required aria-invalid={!!fe.note} />
        {fe.note ? <span className="a-field__err">{fe.note}</span> : <span className="a-field__hint">The user sees this in their history.</span>}
      </label>
      <Messages state={state} />
      <button type="submit" className="btn btn--quiet" disabled={pending}>{pending ? "Saving…" : "Apply adjustment"}</button>
    </form>
  );
}

export function SuspensionForm({ userId, suspended }: { userId: string; suspended: boolean }) {
  const { state, pending, ref, onSubmit, fe } = useAdminForm(setSuspension, {
    confirm: suspended
      ? "Restore this account? They'll be able to sign in again."
      : "Suspend this account? They'll be signed out everywhere and can't sign back in.",
  });

  return (
    <form ref={ref} onSubmit={onSubmit} className="a-form">
      <input type="hidden" name="userId" value={userId} />
      <input type="hidden" name="action" value={suspended ? "restore" : "suspend"} />
      {!suspended && (
        <label className="a-field">
          <span className="a-field__label">Reason</span>
          <textarea name="reason" rows={2} maxLength={280} className="a-field__input" placeholder="e.g. Shared article content in a scam group" aria-invalid={!!fe.reason} />
          {fe.reason ? <span className="a-field__err">{fe.reason}</span> : <span className="a-field__hint">Kept on record. Not shown to the user.</span>}
        </label>
      )}
      <Messages state={state} />
      <button type="submit" className={`btn ${suspended ? "btn--quiet" : "btn--danger"}`} disabled={pending}>
        {pending ? "Saving…" : suspended ? "Restore account" : "Suspend account"}
      </button>
    </form>
  );
}

export function RefundButton({ purchaseId, userId, title, amount }: { purchaseId: string; userId: string; title: string; amount: string }) {
  const { state, pending, ref, onSubmit } = useAdminForm(refundPurchase, {
    confirm: `Refund ${amount} for "${title}"? It goes back to their wallet and the article leaves their library.`,
  });
  if (state.ok) return <span className="a-table__sub">Refunded</span>;
  return (
    <form ref={ref} onSubmit={onSubmit} className="a-inline-form">
      <input type="hidden" name="purchaseId" value={purchaseId} />
      <input type="hidden" name="userId" value={userId} />
      <button type="submit" className="btn btn--quiet a-btn--sm" disabled={pending}>{pending ? "…" : "Refund"}</button>
      {state.error && <span className="a-field__err">{state.error}</span>}
    </form>
  );
}

// ---------------------------------------------------------------------------
// Deposits
// ---------------------------------------------------------------------------

export function DepositReview({ id, claimedNaira, claimedLabel }: { id: string; claimedNaira: string; claimedLabel: string }) {
  const approve = useAdminForm(approveDeposit, {
    confirm: "Have you checked this money is in the bank account? Approving credits the user's wallet straight away.",
  });
  const reject = useAdminForm(rejectDeposit, { confirm: "Reject this deposit? The user will be emailed the reason." });

  if (approve.state.ok || reject.state.ok) {
    return <p className="form-ok" role="status">{approve.state.ok ?? reject.state.ok}</p>;
  }

  return (
    <div className="deposit-review">
      <form ref={approve.ref} onSubmit={approve.onSubmit} className="a-form">
        <input type="hidden" name="id" value={id} />
        <label className="a-field">
          <span className="a-field__label">Amount received (₦)</span>
          <input
            name="amount"
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            defaultValue={claimedNaira}
            className="a-field__input"
            aria-invalid={!!approve.fe.amount}
          />
          {approve.fe.amount ? (
            <span className="a-field__err">{approve.fe.amount}</span>
          ) : (
            <span className="a-field__hint">User says they sent {claimedLabel}. Change it if a different amount arrived.</span>
          )}
        </label>
        <label className="a-field">
          <span className="a-field__label">Note to user <span className="a-field__optional">(optional)</span></span>
          <input name="note" maxLength={200} className="a-field__input" placeholder="e.g. ₦50 bank charge deducted" />
        </label>
        <Messages state={approve.state} />
        <button type="submit" className="btn btn--primary" disabled={approve.pending || reject.pending}>
          {approve.pending ? "Approving…" : "Approve and credit"}
        </button>
      </form>

      <form ref={reject.ref} onSubmit={reject.onSubmit} className="a-form deposit-review__reject">
        <input type="hidden" name="id" value={id} />
        <label className="a-field">
          <span className="a-field__label">Reason for rejecting</span>
          <input
            name="reason"
            maxLength={200}
            className="a-field__input"
            placeholder="e.g. No matching transfer in our account"
            aria-invalid={!!reject.fe.reason}
          />
          {reject.fe.reason && <span className="a-field__err">{reject.fe.reason}</span>}
        </label>
        <Messages state={reject.state} />
        <button type="submit" className="btn btn--quiet a-btn--danger-text" disabled={approve.pending || reject.pending}>
          {reject.pending ? "Rejecting…" : "Reject"}
        </button>
      </form>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

type BankValues = { id: string; bankName: string; accountName: string; accountNumber: string; active: boolean; sortOrder: number };

export function BankAccountForm({ account }: { account?: BankValues }) {
  const { state, pending, ref, onSubmit, fe } = useAdminForm(saveBankAccount, { resetOnOk: !account });

  return (
    <form ref={ref} onSubmit={onSubmit} className="a-form a-form--bank">
      {account && <input type="hidden" name="id" value={account.id} />}
      <label className="a-field">
        <span className="a-field__label">Bank</span>
        <input name="bankName" className="a-field__input" defaultValue={account?.bankName} maxLength={60} placeholder="e.g. Moniepoint" aria-invalid={!!fe.bankName} />
        {fe.bankName && <span className="a-field__err">{fe.bankName}</span>}
      </label>
      <label className="a-field">
        <span className="a-field__label">Account number</span>
        <input name="accountNumber" inputMode="numeric" className="a-field__input a-field__input--mono" defaultValue={account?.accountNumber} maxLength={14} aria-invalid={!!fe.accountNumber} />
        {fe.accountNumber && <span className="a-field__err">{fe.accountNumber}</span>}
      </label>
      <label className="a-field a-form__wide">
        <span className="a-field__label">Account name</span>
        <input name="accountName" className="a-field__input" defaultValue={account?.accountName} maxLength={100} aria-invalid={!!fe.accountName} />
        {fe.accountName && <span className="a-field__err">{fe.accountName}</span>}
      </label>
      <label className="a-field a-field--narrow">
        <span className="a-field__label">Order</span>
        <input name="sortOrder" type="number" className="a-field__input" defaultValue={account?.sortOrder ?? 0} />
      </label>
      <label className="a-check">
        <input type="checkbox" name="active" defaultChecked={account?.active ?? true} />
        <span>Show on the deposit page</span>
      </label>
      <div className="a-form__actions">
        <Messages state={state} />
        <button type="submit" className={`btn ${account ? "btn--quiet" : "btn--primary"}`} disabled={pending}>
          {pending ? "Saving…" : account ? "Save" : "Add account"}
        </button>
      </div>
    </form>
  );
}

export function DeleteBankAccountButton({ id, label }: { id: string; label: string }) {
  return (
    <form
      action={deleteBankAccount}
      onSubmit={(e) => {
        if (!window.confirm(`Remove ${label}? Users won't see it on the deposit page any more.`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <SubmitButton label="Remove" pendingLabel="Removing…" className="btn btn--quiet a-btn--danger-text a-btn--sm" />
    </form>
  );
}

export function MessageStatusButton({ id, status, label }: { id: string; status: ContactStatus; label: string }) {
  return (
    <form action={setMessageStatus}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <SubmitButton label={label} pendingLabel="Saving…" className="btn btn--quiet a-btn--sm" />
    </form>
  );
}

export function TelegramTestButton() {
  const [state, dispatch, pending] = useActionState<ActionState>(sendTelegramTest, {});
  return (
    <div className="a-form">
      <Messages state={state} />
      <button type="button" className="btn btn--quiet" disabled={pending} onClick={() => startTransition(() => dispatch())}>
        {pending ? "Sending…" : "Send test message"}
      </button>
    </div>
  );
}
