"use client";

import { useState } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import "./auth-form.scss";

type Props = { next: string; notice?: string | null };

export default function SignInForm({ next, notice }: Props) {
  const [pending, setPending] = useState<"email" | "google" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(notice ?? null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    const form = new FormData(e.currentTarget);

    setPending("email");
    const { error } = await authClient.signIn.email({
      email: String(form.get("email") ?? "").trim(),
      password: String(form.get("password") ?? ""),
      rememberMe: form.get("remember") === "on",
      callbackURL: next,
    });

    if (error) {
      setPending(null);
      if (error.code === "EMAIL_NOT_VERIFIED") {
        // Unverified email: Better Auth has just sent a fresh link (sendOnSignIn).
        return setInfo("Confirm your email first. We've sent you a new link — check your inbox.");
      }
      if (error.status === 401) return setError("Wrong email or password.");
      return setError(error.message ?? "Couldn't sign you in.");
    }
    window.location.assign(next); // full load so server components see the new session
  }

  async function onGoogle() {
    setError(null);
    setPending("google");
    // New Google users without an agreement are sent to /accept-policy by requireAgreedUser().
    const { error } = await authClient.signIn.social({ provider: "google", callbackURL: next });
    if (error) {
      setPending(null);
      setError(error.message ?? "Google sign-in failed. Try again.");
    }
  }

  return (
    <form className="auth-form" onSubmit={onSubmit} noValidate>
      <header className="auth-form__header">
        <h1 className="auth-form__title">Welcome back</h1>
        <p className="auth-form__lead">Sign in to your wallet and library.</p>
      </header>

      {info && <p className="auth-form__notice" role="status">{info}</p>}

      <button type="button" className="auth-form__btn auth-form__btn--google" onClick={onGoogle} disabled={pending !== null}>
        <GoogleMark />
        {pending === "google" ? "Redirecting…" : "Continue with Google"}
      </button>

      <div className="auth-form__divider"><span>or with email</span></div>

      <div className="auth-form__field">
        <label htmlFor="email" className="auth-form__label">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="auth-form__input" />
      </div>
      <div className="auth-form__field">
        <div className="auth-form__row">
          <label htmlFor="password" className="auth-form__label">Password</label>
          <Link href="/forgot-password">Forgot password?</Link>
        </div>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="auth-form__input" />
      </div>

      <label className="auth-form__check">
        <input type="checkbox" name="remember" defaultChecked />
        <span>Keep me signed in</span>
      </label>

      {error && <p className="auth-form__error" role="alert">{error}</p>}

      <button type="submit" className="auth-form__btn auth-form__btn--primary" disabled={pending !== null}>
        {pending === "email" ? "Signing in…" : "Sign in"}
      </button>

      <p className="auth-form__switch">
        New to Street IO? <Link href={`/sign-up?next=${encodeURIComponent(next)}`}>Create an account</Link>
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
