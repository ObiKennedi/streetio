import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { ANTI_SCAM_POLICY } from "@/lib/policy";
import { formatDate } from "@/lib/format";
import "@/component/shared.scss";
import "@/component/root/legal.scss";

export const metadata: Metadata = {
  title: "Anti-Scam Policy · Street IO",
  description:
    "Street IO teaches how scams work so people can recognise, report and prevent them. This policy sets out how that knowledge may and may not be used.",
  alternates: { canonical: ANTI_SCAM_POLICY.href },
};

const SECTIONS = [
  { id: "purpose", title: "Why Street IO exists" },
  { id: "agreement", title: "What you agree to" },
  { id: "prohibited", title: "What you must never do" },
  { id: "tools", title: "Tools and third-party links" },
  { id: "victims", title: "If you've been scammed" },
  { id: "report-misuse", title: "Reporting misuse" },
  { id: "enforcement", title: "Enforcement" },
  { id: "changes", title: "Changes to this policy" },
];

export default function AntiScamPolicyPage() {
  return (
    <main id="main-content" className="legal-page">
      <div className="legal-page__container">
        <header className="legal-page__header">
          <p className="legal-page__eyebrow">
            <ShieldCheck aria-hidden="true" size={14} />
            Policy
          </p>
          <h1 className="legal-page__title">Anti-Scam Policy</h1>
          <p className="legal-page__lead">
            Street IO breaks down how real scams work so you can spot them, protect yourself and warn the people
            around you. Every account agrees to this policy before reading anything.
          </p>
          <p className="legal-page__meta">
            Version {ANTI_SCAM_POLICY.version} · Effective {formatDate(new Date(ANTI_SCAM_POLICY.version))}
          </p>
        </header>

        <div className="legal-page__grid">
          <nav className="legal-page__toc" aria-label="On this page">
            <p className="legal-page__toc-title">On this page</p>
            <ol>
              {SECTIONS.map((s, i) => (
                <li key={s.id}>
                  <a href={`#${s.id}`}>
                    <span>{String(i + 1).padStart(2, "0")}</span>
                    {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <article className="legal-page__body">
            <section id="purpose">
              <h2><span>01</span>Why Street IO exists</h2>
              <p>
                Scams work because the people targeted don&rsquo;t know the script. Street IO publishes the script:
                how scammers find targets, build trust, create urgency and move money. Knowing the playbook is the
                best defence against it.
              </p>
              <p>
                We publish for <strong>education, prevention and research</strong>. We do not publish to teach anyone
                how to commit fraud, and we do not want readers who are here for that.
              </p>
            </section>

            <section id="agreement">
              <h2><span>02</span>What you agree to</h2>
              <p>By creating an account or buying an article, you agree that you will:</p>
              <ul>
                <li>Use what you learn only to recognise, avoid, report or prevent scams, for yourself or others.</li>
                <li>Use it in research, journalism, teaching, security or fraud-prevention work only where you&rsquo;re allowed to.</li>
                <li>Follow the law wherever you are, including laws on fraud, cybercrime and data protection.</li>
                <li>Keep your account to yourself and not share or resell what you buy.</li>
              </ul>
            </section>

            <section id="prohibited">
              <h2><span>03</span>What you must never do</h2>
              <p>You must not use anything from Street IO, including articles and the tools they link to, to:</p>
              <ul>
                <li>Deceive, impersonate or manipulate anyone to get money, goods, data or access.</li>
                <li>Run or help run any scam, including romance, investment, job, loan, crypto, phishing or impersonation scams.</li>
                <li>Access accounts, devices or systems you don&rsquo;t own or have permission to test.</li>
                <li>Collect, buy or sell other people&rsquo;s personal or financial information.</li>
                <li>Launder money or move funds for anyone else, including as a &ldquo;money mule&rdquo;.</li>
                <li>Teach, sell or pass on these methods to someone you know or suspect intends to misuse them.</li>
              </ul>
            </section>

            <section id="tools">
              <h2><span>04</span>Tools and third-party links</h2>
              <p>
                Some articles link to third-party tools so you can see how a scam works or check whether you&rsquo;re
                being targeted. Street IO doesn&rsquo;t own, run or control those tools, and they have their own terms.
              </p>
              <p>
                Use them only on your own accounts, devices and data, or where you have clear permission. Using a
                linked tool against anyone else breaks this policy.
              </p>
            </section>

            <section id="victims">
              <h2><span>05</span>If you&rsquo;ve been scammed</h2>
              <p>Act fast. The sooner you report, the better the chance of stopping the money.</p>
              <ul>
                <li><strong>Call your bank</strong> straight away and ask them to block the transfer and your card.</li>
                <li><strong>Change your passwords</strong> and turn on two-step verification on email and banking apps.</li>
                <li><strong>Keep the evidence:</strong> screenshots, account numbers, phone numbers, receipts.</li>
                <li><strong>Report it</strong> to the police and to your country&rsquo;s fraud or cybercrime authority.</li>
              </ul>
              <p>
                Street IO can&rsquo;t recover money or investigate individual cases, but you can{" "}
                <Link href="/contact">tell us about the scam</Link> so we can warn other readers.
              </p>
            </section>

            <section id="report-misuse">
              <h2><span>06</span>Reporting misuse</h2>
              <p>
                If you believe someone is using Street IO to harm people, email{" "}
                <a href="mailto:abuse@streetio.com">abuse@streetio.com</a> or use the{" "}
                <Link href="/contact">contact form</Link> and choose &ldquo;Report misuse&rdquo;. Include what you saw and
                any links or screenshots. We read every report.
              </p>
            </section>

            <section id="enforcement">
              <h2><span>07</span>Enforcement</h2>
              <p>If we reasonably believe you have broken this policy, we may:</p>
              <ul>
                <li>Suspend or permanently close your account.</li>
                <li>Remove access to articles you&rsquo;ve bought, without a refund of purchases or wallet balance.</li>
                <li>Keep records of your account and activity, and share them with law enforcement where the law requires or allows it.</li>
              </ul>
              <p>
                This policy is part of our <Link href="/terms">Terms of Use</Link>. Our{" "}
                <Link href="/privacy">Privacy Policy</Link> explains how we handle your data.
              </p>
            </section>

            <section id="changes">
              <h2><span>08</span>Changes to this policy</h2>
              <p>
                When we change this policy, we update the version date above and ask every user to agree to the new
                version before they continue using Street IO.
              </p>
            </section>
          </article>
        </div>
      </div>
    </main>
  );
}
