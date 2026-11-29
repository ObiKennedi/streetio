"use client";

import { useState } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import "./auth-form.scss";

export default function ForgotPasswordForm() {
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    if (!email.includes("@")) return setError("Enter the email you signed up with.");

    setPending(true);
    const { error } = await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
    setPending(false);

    // Same message whether or not the account exists, so emails can't be probed.
    if (error && error.status === 429) return setError("Too many requests. Wait a minute and try again.");
    setSentTo(email);
  }

  if (sentTo) {
    return (
      <div className="auth-form" role="status">
        <h1 className="auth-form__title">Check your email</h1>
        <p className="auth-form__lead">
          If <strong>{sentTo}</strong> has a Street IO account with a password, we&rsquo;ve sent a link to reset it.
          The link expires in 1 hour.
        </p>
        <p className="auth-form__lead">
          Signed up with Google? Use <Link href="/sign-in">Continue with Google</Link> instead — there&rsquo;s no
          password to reset.
        </p>
      </div>
    );
  }

  return (
    <form className="auth-form" onSubmit={onSubmit} noValidate>
      <header className="auth-form__header">
        <h1 className="auth-form__title">Forgot your password?</h1>
        <p className="auth-form__lead">Enter your email and we&rsquo;ll send you a link to set a new one.</p>
      </header>

      <div className="auth-form__field">
        <label htmlFor="email" className="auth-form__label">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="auth-form__input" />
      </div>

      {error && <p className="auth-form__error" role="alert">{error}</p>}

      <button type="submit" className="auth-form__btn auth-form__btn--primary" disabled={pending}>
        {pending ? "Sending…" : "Send reset link"}
      </button>

      <p className="auth-form__switch">
        Remembered it? <Link href="/sign-in">Back to sign in</Link>
      </p>
    </form>
  );
}
