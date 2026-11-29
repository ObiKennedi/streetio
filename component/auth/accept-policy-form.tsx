"use client";

import { useActionState } from "react";
import Link from "next/link";
import { acceptAntiScamPolicy, type AcceptPolicyState } from "@/app/(auth)/actions";
import { authClient } from "@/lib/auth-client";
import { ANTI_SCAM_POLICY } from "@/lib/policy";
import "./auth-form.scss";

export default function AcceptPolicyForm({ next, name }: { next: string; name: string }) {
  const [state, action, pending] = useActionState<AcceptPolicyState, FormData>(
    acceptAntiScamPolicy,
    {},
  );

  return (
    <form className="auth-form" action={action}>
      <header className="auth-form__header">
        <h1 className="auth-form__title">One more step, {name.split(" ")[0]}</h1>
        <p className="auth-form__lead">
          Street IO breaks down how scams work so you can spot them, protect yourself and the
          people around you. Before you go further, agree to how this knowledge may be used.
        </p>
      </header>

      <ul className="auth-form__lead">
        <li>Use what you learn to recognise, report and prevent scams.</li>
        <li>Never use it to deceive, impersonate or take money from anyone.</li>
        <li>Accounts that break this policy are closed without a refund.</li>
      </ul>

      <input type="hidden" name="next" value={next} />

      <label className="auth-form__policy">
        <input type="checkbox" name="agree" className="auth-form__checkbox" required />
        <span>
          I have read and agree to the{" "}
          <Link href={ANTI_SCAM_POLICY.href} target="_blank">
            Anti-Scam Policy
          </Link>
          .
        </span>
      </label>

      {state.error && (
        <p className="auth-form__error" role="alert">
          {state.error}
        </p>
      )}

      <button type="submit" className="auth-form__btn auth-form__btn--primary" disabled={pending}>
        {pending ? "Saving…" : "Agree and continue"}
      </button>

      <button
        type="button"
        className="auth-form__btn auth-form__btn--google"
        onClick={() => authClient.signOut({ fetchOptions: { onSuccess: () => location.assign("/") } })}
      >
        I don&rsquo;t agree, sign me out
      </button>
    </form>
  );
}
