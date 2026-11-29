"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, CircleCheck, Copy, FileText, Loader2, Upload } from "lucide-react";
import { getReceiptUploadSignature, submitDeposit, type FormState } from "@/app/dashboard/actions";
import { FUNDING_LIMITS, FUNDING_PRESETS } from "@/lib/constants";

type Account = { id: string; bankName: string; accountName: string; accountNumber: string };
type Receipt = { publicId: string; format: string; name: string; preview: string | null };

const MAX_BYTES = 10 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

export default function DepositForm({ accounts, depositCode, pending }: { accounts: Account[]; depositCode: string; pending: number }) {
  const [state, action, submitting] = useActionState<FormState, FormData>(submitDeposit, {});
  const [amount, setAmount] = useState("");
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [uploading, setUploading] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const fe = state.fieldErrors ?? {};

  useEffect(() => () => {
    if (receipt?.preview) URL.revokeObjectURL(receipt.preview);
  }, [receipt]);

  async function upload(file: File) {
    setUploadError(null);
    if (!TYPES.includes(file.type)) return setUploadError("Use a screenshot (JPG, PNG, WebP) or a PDF receipt.");
    if (file.size > MAX_BYTES) return setUploadError("The file must be 10 MB or smaller.");

    setUploading(0);
    try {
      const sig = await getReceiptUploadSignature();
      if (!sig.ok) throw new Error(sig.error);
      const { cloudName, apiKey, timestamp, folder, type, signature } = sig.upload;

      const body = new FormData();
      body.append("file", file);
      body.append("api_key", apiKey);
      body.append("timestamp", String(timestamp));
      body.append("folder", folder);
      body.append("type", type);
      body.append("signature", signature);

      const result = await new Promise<{ public_id: string; format: string }>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`);
        xhr.upload.onprogress = (e) => e.lengthComputable && setUploading(Math.round((e.loaded / e.total) * 100));
        xhr.onload = () => {
          const json = JSON.parse(xhr.responseText || "{}");
          if (xhr.status >= 200 && xhr.status < 300) resolve(json);
          else reject(new Error(json?.error?.message ?? "Upload failed"));
        };
        xhr.onerror = () => reject(new Error("Network error. Check your connection and try again."));
        xhr.send(body);
      });

      setReceipt({
        publicId: result.public_id,
        format: result.format,
        name: file.name,
        preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
      });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed. Try again.");
    } finally {
      setUploading(null);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  if (state.ok) {
    return (
      <section className="deposit-done" role="status">
        <CircleCheck className="deposit-done__icon" aria-hidden="true" />
        <h2 className="deposit-done__title">Receipt received</h2>
        <p className="deposit-done__text">
          We&rsquo;ll check your transfer and credit your wallet — usually within a few hours. We&rsquo;ll email you
          when it&rsquo;s done.
        </p>
        <p className="deposit-done__ref">Reference <code>{state.ok}</code></p>
        <Link href="/dashboard" className="btn btn--primary">Back to wallet</Link>
      </section>
    );
  }

  return (
    <div className="deposit">
      {pending > 0 && (
        <p className="deposit__note">
          You have {pending} {pending === 1 ? "deposit" : "deposits"} waiting for confirmation.
        </p>
      )}

      {/* Step 1 — where to send */}
      <section className="deposit__step" aria-labelledby="step-1">
        <h2 id="step-1" className="deposit__step-title"><span>1</span>Transfer to</h2>
        <ul className="bank-list">
          {accounts.map((a) => (
            <li key={a.id} className="bank-card">
              <p className="bank-card__bank">{a.bankName}</p>
              <p className="bank-card__number">
                {a.accountNumber}
                <CopyButton value={a.accountNumber} label="account number" />
              </p>
              <p className="bank-card__name">{a.accountName}</p>
            </li>
          ))}
        </ul>

        <div className="narration">
          <div>
            <p className="narration__label">Put this in the narration</p>
            <p className="narration__code">{depositCode}</p>
          </div>
          <CopyButton value={depositCode} label="narration code" />
        </div>
        <p className="deposit__hint">
          The code tells us the money is yours. Send from an account in your own name. Never share your PIN or OTP
          with anyone — we will never ask for it.
        </p>
      </section>

      {/* Step 2 — tell us what you sent */}
      <form
        className="deposit__step"
        aria-labelledby="step-2"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          startTransition(() => action(fd));
        }}
      >
        <h2 id="step-2" className="deposit__step-title"><span>2</span>Upload your receipt</h2>

        <fieldset className="deposit__presets">
          <legend className="form__label">Amount you sent</legend>
          {FUNDING_PRESETS.map((n) => (
            <button
              key={n}
              type="button"
              className={`amount__preset${amount === String(n) ? " amount__preset--active" : ""}`}
              aria-pressed={amount === String(n)}
              onClick={() => setAmount(String(n))}
            >
              ₦{n.toLocaleString()}
            </button>
          ))}
        </fieldset>
        <div className="amount__input-wrap">
          <span className="amount__currency" aria-hidden="true">₦</span>
          <input
            name="amount"
            inputMode="numeric"
            className="amount__input"
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))}
            placeholder="0"
            aria-label="Amount you sent in naira"
            aria-invalid={!!fe.amount}
            aria-describedby="amount-hint"
          />
        </div>
        {fe.amount ? (
          <p className="form__err" id="amount-hint">{fe.amount}</p>
        ) : (
          <p className="deposit__hint" id="amount-hint">
            Min ₦{FUNDING_LIMITS.min.toLocaleString()} · Max ₦{FUNDING_LIMITS.max.toLocaleString()}. Enter the exact amount.
          </p>
        )}

        <div className="form__field">
          <label htmlFor="senderName" className="form__label">Name on the account you sent from</label>
          <input id="senderName" name="senderName" className="form__input" maxLength={80} autoComplete="name" aria-invalid={!!fe.senderName} />
          {fe.senderName && <p className="form__err">{fe.senderName}</p>}
        </div>

        <div className="form__field">
          <span className="form__label">Transfer receipt</span>
          <input type="hidden" name="receiptPublicId" value={receipt?.publicId ?? ""} />
          <input type="hidden" name="receiptFormat" value={receipt?.format ?? ""} />
          <input
            ref={fileInput}
            type="file"
            accept={TYPES.join(",")}
            className="visually-hidden"
            aria-label="Choose receipt"
            onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
          />

          {receipt ? (
            <div className="receipt">
              {receipt.preview ? (
                <img src={receipt.preview} alt="Your receipt" className="receipt__thumb" />
              ) : (
                <span className="receipt__thumb receipt__thumb--pdf" aria-hidden="true"><FileText /></span>
              )}
              <div className="receipt__body">
                <p className="receipt__name"><Check aria-hidden="true" size={16} /> {receipt.name}</p>
                <button type="button" className="receipt__replace" onClick={() => fileInput.current?.click()}>
                  Replace
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              className={`receipt-drop${fe.receipt ? " receipt-drop--error" : ""}`}
              onClick={() => fileInput.current?.click()}
              disabled={uploading !== null}
            >
              {uploading !== null ? <Loader2 className="search-bar__icon--spin" aria-hidden="true" /> : <Upload aria-hidden="true" />}
              <span>{uploading !== null ? `Uploading… ${uploading}%` : "Upload screenshot or PDF"}</span>
              <span className="deposit__hint">JPG, PNG, WebP or PDF · up to 10 MB</span>
            </button>
          )}
          {(uploadError || fe.receipt) && <p className="form__err" role="alert">{uploadError ?? fe.receipt}</p>}
          <p className="deposit__hint">Only Street IO admins can see your receipt.</p>
        </div>

        {state.error && !Object.keys(fe).length && <p className="form-error" role="alert">{state.error}</p>}

        <button type="submit" className="btn btn--unlock btn--block" disabled={submitting || uploading !== null || !receipt}>
          {submitting ? "Sending…" : "I've sent the money"}
        </button>
      </form>
    </div>
  );
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="copy-btn"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          /* clipboard blocked: the value is visible to copy by hand */
        }
      }}
      aria-label={copied ? "Copied" : `Copy ${label}`}
    >
      {copied ? <Check aria-hidden="true" size={16} /> : <Copy aria-hidden="true" size={16} />}
      <span>{copied ? "Copied" : "Copy"}</span>
    </button>
  );
}
