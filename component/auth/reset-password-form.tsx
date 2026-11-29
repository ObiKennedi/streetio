"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import "./auth-form.scss";

export default function ResetPasswordForm({ token }: { token: string | null }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!token) {
    return (
      <div className="auth-form" role="alert">
        <h1 className="auth-form__title">Link expired</h1>
        <p className="auth-form__lead">
          This reset link is invalid or has already been used. Reset links last 1 hour.
        </p>
        <Link href="/forgot-password" className="auth-form__btn auth-form__btn--primary">
          Get a new link
        </Link>
      </div>
    );
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    const newPassword = String(form.get("password") ?? "");

    if (newPassword.length < 10) return setError("Use at least 10 characters.");
    if (newPassword !== form.get("confirm")) return setError("The passwords don't match.");

    setPending(true);
    const { error } = await authClient.resetPassword({ newPassword, token: token! });
    setPending(false);

    if (error) return setError(error.message ?? "This link has expired. Request a new one.");
    router.replace("/sign-in?reset=1");
  }

  return (
    <form className="auth-form" onSubmit={onSubmit} noValidate>
      <header className="auth-form__header">
        <h1 className="auth-form__title">Set a new password</h1>
        <p className="auth-form__lead">You&rsquo;ll be signed out on all your devices after this.</p>
      </header>

      <div className="auth-form__field">
        <label htmlFor="password" className="auth-form__label">New password</label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={10} required className="auth-form__input" aria-describedby="pw-hint" />
        <span id="pw-hint" className="auth-form__hint">At least 10 characters.</span>
      </div>
      <div className="auth-form__field">
        <label htmlFor="confirm" className="auth-form__label">Confirm new password</label>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={10} required className="auth-form__input" />
      </div>

      {error && <p className="auth-form__error" role="alert">{error}</p>}

      <button type="submit" className="auth-form__btn auth-form__btn--primary" disabled={pending}>
        {pending ? "Saving…" : "Save new password"}
      </button>
    </form>
  );
}
