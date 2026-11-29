"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import {
  cancelAccountDeletion,
  requestAccountDeletion,
  type FormState,
} from "@/app/dashboard/actions";
import { formatDate } from "@/lib/format";

export function NameForm({ defaultName }: { defaultName: string }) {
  const router = useRouter();
  const [name, setName] = useState(defaultName);
  const [state, setState] = useState<FormState>({});
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) return setState({ error: "Enter your full name." });
    setPending(true);
    const { error } = await authClient.updateUser({ name: trimmed });
    setPending(false);
    if (error) return setState({ error: error.message ?? "Couldn't save your name." });
    setState({ ok: "Name updated." });
    router.refresh();
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      <div className="form__field">
        <label htmlFor="profile-name" className="form__label">Full name</label>
        <input
          id="profile-name"
          className="form__input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
          maxLength={80}
        />
      </div>
      <Feedback state={state} />
      <button type="submit" className="btn btn--quiet" disabled={pending || name.trim() === defaultName}>
        {pending ? "Saving…" : "Save name"}
      </button>
    </form>
  );
}

export function PasswordForm() {
  const [state, setState] = useState<FormState>({});
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const currentPassword = String(data.get("current") ?? "");
    const newPassword = String(data.get("new") ?? "");

    if (newPassword.length < 10) return setState({ error: "Your new password needs at least 10 characters." });
    if (newPassword !== data.get("confirm")) return setState({ error: "The new passwords don't match." });

    setPending(true);
    const { error } = await authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: true });
    setPending(false);
    if (error) return setState({ error: error.message ?? "Couldn't change your password." });
    form.reset();
    setState({ ok: "Password changed. You've been signed out on your other devices." });
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      <div className="form__field">
        <label htmlFor="pw-current" className="form__label">Current password</label>
        <input id="pw-current" name="current" type="password" autoComplete="current-password" className="form__input" required />
      </div>
      <div className="form__field">
        <label htmlFor="pw-new" className="form__label">New password</label>
        <input id="pw-new" name="new" type="password" autoComplete="new-password" minLength={10} className="form__input" required />
      </div>
      <div className="form__field">
        <label htmlFor="pw-confirm" className="form__label">Confirm new password</label>
        <input id="pw-confirm" name="confirm" type="password" autoComplete="new-password" minLength={10} className="form__input" required />
      </div>
      <Feedback state={state} />
      <button type="submit" className="btn btn--quiet" disabled={pending}>
        {pending ? "Changing…" : "Change password"}
      </button>
    </form>
  );
}

export function SignOutButton() {
  const [pending, setPending] = useState(false);
  return (
    <button
      type="button"
      className="btn btn--quiet btn--block"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        await authClient.signOut();
        window.location.assign("/");
      }}
    >
      <LogOut aria-hidden="true" size={18} />
      {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}

export function DeleteAccount({ requestedAt }: { requestedAt: string | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(requestAccountDeletion, {});

  if (requestedAt) {
    return (
      <form action={cancelAccountDeletion} className="form">
        <p className="panel__text">
          You asked us to delete your account on {formatDate(new Date(requestedAt))}. It will be permanently
          deleted within 30 days.
        </p>
        <button type="submit" className="btn btn--quiet">Keep my account</button>
      </form>
    );
  }

  return (
    <form action={action} className="form">
      <p className="panel__text">
        This permanently deletes your account, your library and any balance left in your wallet. Receipts we must
        keep for tax are kept without your name.
      </p>
      <label className="form__check">
        <input type="checkbox" name="confirm" />
        <span>I understand this can&rsquo;t be undone after 30 days.</span>
      </label>
      <Feedback state={state} />
      <button type="submit" className="btn btn--danger" disabled={pending}>
        {pending ? "Requesting…" : "Delete my account"}
      </button>
    </form>
  );
}

function Feedback({ state }: { state: FormState }) {
  if (state.error) return <p className="form-error" role="alert">{state.error}</p>;
  if (state.ok) return <p className="form-ok" role="status">{state.ok}</p>;
  return null;
}
