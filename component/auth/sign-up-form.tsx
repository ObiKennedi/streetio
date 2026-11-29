"use client";

import { useState } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { prepareGoogleSignUp } from "@/app/(auth)/actions";
import { ANTI_SCAM_POLICY, POLICY_HEADER } from "@/lib/policy";
import "./auth-form.scss";

type Status = "idle" | "loading" | "google" | "sent";

export default function SignUpForm({ next = "/dashboard" }: { next?: string }) {
  const [agreed, setAgreed] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState("");

  const busy = status === "loading" || status === "google";
  const policyError = "Agree to the Anti-Scam Policy to continue.";

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!agreed) return setError(policyError);

    const form = new FormData(e.currentTarget);
    const values = {
      name: String(form.get("name") ?? "").trim(),
      email: String(form.get("email") ?? "").trim(),
      password: String(form.get("password") ?? ""),
    };

    setStatus("loading");
    const { error } = await authClient.signUp.email(
      { ...values, callbackURL: next },
      { headers: { [POLICY_HEADER]: ANTI_SCAM_POLICY.version } },
    );

    if (error) {
      setStatus("idle");
      return setError(error.message ?? "Couldn't create your account. Try again.");
    }
    setEmail(values.email);
    setStatus("sent");
  }

  async function onGoogle() {
    setError(null);
    if (!agreed) return setError(policyError);
    setStatus("google");
    await prepareGoogleSignUp();
    const { error } = await authClient.signIn.social({ provider: "google", callbackURL: next });
    if (error) {
      setStatus("idle");
      setError(error.message ?? "Google sign-in failed. Try again.");
    }
  }

  if (status === "sent") {
    return (
      <div className="auth-form auth-form--sent" role="status">
        <h1 className="auth-form__title">Check your email</h1>
        <p className="auth-form__lead">
          We sent a confirmation link to <strong>{email}</strong>. Open it to finish creating your
          account.
        </p>
      </div>
    );
  }

  return (
    <form className="auth-form" onSubmit={onSubmit} noValidate>
      <header className="auth-form__header">
        <h1 className="auth-form__title">Create your account</h1>
        <p className="auth-form__lead">Learn the playbook. Spot the scam. Don&rsquo;t repeat it.</p>
      </header>

      <label className="auth-form__policy">
        <input
          type="checkbox"
          className="auth-form__checkbox"
          checked={agreed}
          onChange={(e) => {
            setAgreed(e.target.checked);
            if (e.target.checked && error === policyError) setError(null);
          }}
          aria-describedby="policy-note"
        />
        <span>
          I agree to the{" "}
          <Link href={ANTI_SCAM_POLICY.href} target="_blank">
            Anti-Scam Policy
          </Link>
          . I&rsquo;m here to learn how scams work so I can recognise and prevent them, and I
          won&rsquo;t use anything from Street IO to deceive or defraud anyone.
        </span>
      </label>
      <p id="policy-note" className="auth-form__note">
        Breaking this policy gets your account closed without a refund. See also our{" "}
        <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.
      </p>

      <button
        type="button"
        className="auth-form__btn auth-form__btn--google"
        onClick={onGoogle}
        disabled={busy}
      >
        <GoogleMark />
        {status === "google" ? "Redirecting…" : "Continue with Google"}
      </button>

      <div className="auth-form__divider">
        <span>or with email</span>
      </div>

      <div className="auth-form__field">
        <label htmlFor="name" className="auth-form__label">Full name</label>
        <input id="name" name="name" autoComplete="name" required className="auth-form__input" />
      </div>
      <div className="auth-form__field">
        <label htmlFor="email" className="auth-form__label">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="auth-form__input" />
      </div>
      <div className="auth-form__field">
        <label htmlFor="password" className="auth-form__label">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={10}
          required
          className="auth-form__input"
          aria-describedby="password-hint"
        />
        <span id="password-hint" className="auth-form__hint">At least 10 characters.</span>
      </div>

      {error && (
        <p className="auth-form__error" role="alert">
          {error}
        </p>
      )}

      <button type="submit" className="auth-form__btn auth-form__btn--primary" disabled={busy}>
        {status === "loading" ? "Creating account…" : "Create account"}
      </button>

      <p className="auth-form__switch">
        Already have an account? <Link href={`/sign-in?next=${encodeURIComponent(next)}`}>Sign in</Link>
      </p>
    </form>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true">
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z" />
      <path fill="#FBBC05" d="M3.97 10.72A5.41 5.41 0 0 1 3.68 9c0-.6.1-1.18.29-1.72V4.95H.96A9 9 0 0 0 0 9c0 1.45.35 2.83.96 4.05l3.01-2.33z" />
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z" />
    </svg>
  );
}
