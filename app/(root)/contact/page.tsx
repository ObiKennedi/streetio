import type { Metadata } from "next";
import Link from "next/link";
import { Mail, ShieldAlert } from "lucide-react";
import ContactForm from "@/component/root/contact-form";
import { getSession } from "@/lib/session";
import { ANTI_SCAM_POLICY } from "@/lib/policy";
import "@/component/shared.scss";
import "@/component/root/landing.scss";

export const metadata: Metadata = {
  title: "Contact · Street IO",
  description: "Questions about payments, your account, or a scam you've seen? Get in touch with the Street IO team.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage({ searchParams }: PageProps<"/contact">) {
  const [session, sp] = await Promise.all([getSession(), searchParams]);
  const topic = typeof sp.topic === "string" ? sp.topic : undefined;

  return (
    <main id="main-content" className="contact-page">
      <div className="contact-page__container">
        <header className="contact-page__header">
          <p className="eyebrow">Contact</p>
          <h1 className="contact-page__title">Talk to us</h1>
          <p className="contact-page__lead">
            Questions about your wallet, a purchase or your account — or a scam you want other readers to know
            about. We read everything.
          </p>

          <ul className="contact-page__channels">
            <li><Mail aria-hidden="true" size={18} /><span>Support: <a href="mailto:support@streetio.com">support@streetio.com</a></span></li>
            <li><ShieldAlert aria-hidden="true" size={18} /><span>Misuse: <a href="mailto:abuse@streetio.com">abuse@streetio.com</a></span></li>
          </ul>

          <p className="contact-page__note">
            Been scammed? Call your bank first, then report it to the police. See what to do in our{" "}
            <Link href={`${ANTI_SCAM_POLICY.href}#victims`}>Anti-Scam Policy</Link>.
          </p>
        </header>

        <ContactForm defaultName={session?.user.name} defaultEmail={session?.user.email} defaultTopic={topic} />
      </div>
    </main>
  );
}
