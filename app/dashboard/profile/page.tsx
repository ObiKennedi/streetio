import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, FileText, LifeBuoy, ShieldCheck, Scale } from "lucide-react";
import { DeleteAccount, NameForm, PasswordForm, SignOutButton } from "@/component/dashboard/profile-forms";
import { requireAgreedUser } from "@/lib/session";
import { getProfile } from "@/lib/dashboard";
import { formatDate, initials } from "@/lib/format";
import { ANTI_SCAM_POLICY } from "@/lib/policy";

export const metadata: Metadata = { title: "Profile · Street IO" };

export default async function ProfilePage() {
  const { user } = await requireAgreedUser("/dashboard/profile");
  const profile = await getProfile(user.id);

  const hasPassword = profile.accounts.some((a) => a.providerId === "credential");
  const hasGoogle = profile.accounts.some((a) => a.providerId === "google");
  const agreement = profile.policyAcceptances[0];

  return (
    <>
      <header className="profile-head">
        <div className="profile-head__avatar" aria-hidden="true">
          {profile.image ? <img src={profile.image} alt="" referrerPolicy="no-referrer" /> : initials(profile.name)}
        </div>
        <div>
          <h1 className="profile-head__name">{profile.name}</h1>
          <p className="profile-head__email">{profile.email}</p>
          <p className="profile-head__since">Member since {formatDate(profile.createdAt)}</p>
        </div>
      </header>

      <section className="panel" aria-labelledby="details-title">
        <h2 id="details-title" className="panel__title">Your details</h2>
        <NameForm defaultName={profile.name} />
      </section>

      <section className="panel" aria-labelledby="security-title">
        <h2 id="security-title" className="panel__title">Sign-in &amp; security</h2>
        <p className="panel__text">
          {hasGoogle && hasPassword && "You can sign in with Google or your email and password."}
          {hasGoogle && !hasPassword && "You sign in with Google. Your password is managed by your Google account."}
          {!hasGoogle && hasPassword && "You sign in with your email and password."}
        </p>
        {hasPassword && <PasswordForm />}
      </section>

      <section className="panel" aria-labelledby="policy-title">
        <h2 id="policy-title" className="panel__title">Policies</h2>
        {agreement && (
          <p className="panel__note">
            <ShieldCheck aria-hidden="true" size={16} />
            You agreed to the Anti-Scam Policy on {formatDate(agreement.acceptedAt)}.
          </p>
        )}
        <ul className="link-list">
          <li><Link href={ANTI_SCAM_POLICY.href}><ShieldCheck aria-hidden="true" size={18} />Anti-Scam Policy<ChevronRight aria-hidden="true" size={16} /></Link></li>
          <li><Link href="/terms"><Scale aria-hidden="true" size={18} />Terms of Use<ChevronRight aria-hidden="true" size={16} /></Link></li>
          <li><Link href="/privacy"><FileText aria-hidden="true" size={18} />Privacy Policy<ChevronRight aria-hidden="true" size={16} /></Link></li>
          <li><Link href="/contact"><LifeBuoy aria-hidden="true" size={18} />Contact support<ChevronRight aria-hidden="true" size={16} /></Link></li>
        </ul>
      </section>

      {user.role === "ADMIN" && (
        <Link href="/admin" className="btn btn--primary btn--block">Open admin dashboard</Link>
      )}

      <SignOutButton />

      <section className="panel panel--danger" aria-labelledby="delete-title">
        <h2 id="delete-title" className="panel__title">Delete account</h2>
        <DeleteAccount requestedAt={profile.deletionRequestedAt?.toISOString() ?? null} />
      </section>
    </>
  );
}
