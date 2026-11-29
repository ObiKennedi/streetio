import type { Metadata } from "next";
import Link from "next/link";
import {
  ShieldAlert,
  FileText,
  Clock,
  BookOpen,
  Scale,
  Mail,
  ChevronRight,
} from "lucide-react";

import { ANTI_SCAM_POLICY } from "@/lib/policy";
import "./terms.scss";

export const metadata: Metadata = {
  title: "Terms of Use · Street IO",
  description:
    "The terms for using Street IO: an educational scam-prevention publication where you fund a wallet by bank transfer and buy individual articles.",
  alternates: {
    canonical: "/terms",
  },
};

const SECTIONS = [
  { id: "acceptance", num: "01", title: "Acceptance & Eligibility" },
  { id: "educational-scope", num: "02", title: "Educational & Anti-Scam Purpose" },
  { id: "accounts", num: "03", title: "Your Account & Security" },
  { id: "wallet", num: "04", title: "Wallet & Bank Deposits" },
  { id: "purchases", num: "05", title: "Buying Articles & Your Licence" },
  { id: "tools", num: "06", title: "Tool Links & Third-Party Services" },
  { id: "intellectual-property", num: "07", title: "Intellectual Property" },
  { id: "prohibited-conduct", num: "08", title: "Prohibited Uses & Conduct" },
  { id: "refunds", num: "09", title: "Refunds" },
  { id: "termination", num: "10", title: "Suspension, Termination & Deletion" },
  { id: "liability", num: "11", title: "Disclaimers & Limitation of Liability" },
  { id: "governing-law", num: "12", title: "Governing Law, Changes & Contact" },
];

export default function TermsPage() {
  return (
    <main id="main-content" className="terms-page">
      <div className="terms-page__bg-glow" aria-hidden="true" />

      <div className="terms-page__container">
        {/* Header Hero */}
        <header className="terms-page__header">
          <div className="terms-page__badge">
            <Scale aria-hidden="true" />
            <span>Legal Documentation</span>
          </div>

          <h1 className="terms-page__title">
            Terms of <span>Use</span>
          </h1>

          <p className="terms-page__lead">
            Please read these terms before using Street IO. By creating an account, funding your wallet or
            buying an article, you agree to them, including our{" "}
            <Link href={ANTI_SCAM_POLICY.href}>Anti-Scam Policy</Link>.
          </p>

          <div className="terms-page__meta">
            <span className="terms-page__meta-item">
              <Clock aria-hidden="true" />
              Effective: November 28, 2026
            </span>
            <span className="terms-page__meta-item">
              <FileText aria-hidden="true" />
              Version 3.0
            </span>
            <span className="terms-page__meta-item">
              <BookOpen aria-hidden="true" />
              Platform: streetio.com
            </span>
          </div>
        </header>

        {/* Prominent Educational Notice */}
        <aside
          id="educational-notice"
          className="terms-page__callout"
          aria-label="Educational Use Notice"
        >
          <div className="terms-page__callout-icon" aria-hidden="true">
            <ShieldAlert />
          </div>
          <div className="terms-page__callout-content">
            <h2 className="terms-page__callout-title">
              Important: Street IO exists to prevent scams, not repeat them
            </h2>
            <p className="terms-page__callout-text">
              We explain how real scams work so people can <strong>recognise, avoid, report and prevent</strong>{" "}
              them. Using anything from Street IO to deceive, impersonate or defraud anyone is prohibited, will
              get your account closed without a refund, and may be reported to the authorities.
            </p>
          </div>
        </aside>

        {/* Main Grid: TOC + Content */}
        <div className="terms-page__grid">
          {/* Table of Contents */}
          <nav className="terms-page__toc" aria-label="Table of contents">
            <div className="terms-page__toc-title">Contents</div>
            <ol className="terms-page__toc-list">
              {SECTIONS.map((sec) => (
                <li key={sec.id}>
                  <a href={`#${sec.id}`} className="terms-page__toc-link">
                    <span className="terms-page__toc-link--num">{sec.num}</span>
                    <span>{sec.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          {/* Legal Text Body */}
          <article className="terms-page__article">
            {/* Section 01 */}
            <section id="acceptance" className="terms-page__section">
              <div className="terms-page__section-header">
                <span className="terms-page__section-num">01</span>
                <h2 className="terms-page__section-title">Acceptance & Eligibility</h2>
              </div>
              <div className="terms-page__section-body">
                <p>
                  These Terms of Use (&ldquo;Terms&rdquo;) are a legally binding agreement between you (&ldquo;you&rdquo;
                  or &ldquo;your&rdquo;) and Street IO (&ldquo;Street IO&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo; or
                  &ldquo;us&rdquo;). By creating an account, funding your wallet, buying an article or otherwise using
                  Street IO, you confirm that you have read, understood and agree to these Terms.
                </p>
                <p>
                  Our <Link href={ANTI_SCAM_POLICY.href}>Anti-Scam Policy</Link> and{" "}
                  <Link href="/privacy">Privacy Policy</Link> form part of these Terms. You must agree to the current
                  Anti-Scam Policy before you can use your account, and again whenever we update it.
                </p>
                <p>
                  You must be at least 18 years old to use Street IO. If you use Street IO on behalf of an organisation,
                  you confirm that you have authority to bind it to these Terms.
                </p>
              </div>
            </section>

            {/* Section 02 */}
            <section id="educational-scope" className="terms-page__section">
              <div className="terms-page__section-header">
                <span className="terms-page__section-num">02</span>
                <h2 className="terms-page__section-title">Educational & Anti-Scam Purpose</h2>
              </div>
              <div className="terms-page__section-body">
                <p>
                  Street IO is an educational publication. Our articles break down how scams and fraud schemes
                  operate — how targets are found, how trust is built, how money is moved — so that readers can
                  spot them and protect themselves and others.
                </p>
                <div className="terms-page__card">
                  <div className="terms-page__card-title">
                    <ShieldAlert aria-hidden="true" />
                    <span>Prevention only</span>
                  </div>
                  <p className="terms-page__card-text">
                    You may use what you learn only to recognise, avoid, report or prevent scams, or for lawful
                    research, journalism, teaching, security or fraud-prevention work where you are authorised to
                    do it.
                  </p>
                </div>
                <p>
                  You agree that you will not use any article, technique, tool link or insight from Street IO to
                  deceive, impersonate or defraud anyone, to gain unauthorised access to any account, device or
                  system, or to break any law in any jurisdiction.
                </p>
              </div>
            </section>

            {/* Section 03 */}
            <section id="accounts" className="terms-page__section">
              <div className="terms-page__section-header">
                <span className="terms-page__section-num">03</span>
                <h2 className="terms-page__section-title">Your Account & Security</h2>
              </div>
              <div className="terms-page__section-body">
                <p>
                  You can register with an email address and password or with Google. You must give accurate
                  information and keep it up to date. Each account is for one person only.
                </p>
                <p>
                  You are responsible for keeping your login details safe and for everything that happens on your
                  account. Sharing, selling or lending your account is not allowed and is grounds for suspension. If
                  you think someone else has accessed your account, tell us straight away at{" "}
                  <strong>security@streetio.com</strong>.
                </p>
                <p>
                  We will never ask for your password, card PIN, OTP or bank login. Anyone who does is not Street IO.
                </p>
              </div>
            </section>

            {/* Section 04 */}
            <section id="wallet" className="terms-page__section">
              <div className="terms-page__section-header">
                <span className="terms-page__section-num">04</span>
                <h2 className="terms-page__section-title">Wallet & Bank Deposits</h2>
              </div>
              <div className="terms-page__section-body">
                <p>
                  Articles are paid for from your Street IO wallet. You fund your wallet by bank transfer to an
                  account shown on your Fund wallet page, then upload your transfer receipt. We do not process card
                  payments.
                </p>
                <ul>
                  <li>
                    <strong>Confirmation:</strong> Your wallet is credited only after a Street IO admin has checked
                    that the money has arrived in our account. Until then the deposit shows as &ldquo;awaiting
                    confirmation&rdquo;. We aim to confirm deposits promptly, but we do not guarantee a time.
                  </li>
                  <li>
                    <strong>Amount credited:</strong> We credit the amount that actually reaches our account. If a
                    different amount arrives (for example, because of bank charges), we credit that amount and tell you.
                  </li>
                  <li>
                    <strong>Your responsibilities:</strong> Send money only from an account in your own name, include
                    your narration code, and upload a genuine receipt for the exact transfer you made. We are not
                    responsible for transfers sent to the wrong account or delayed by your bank.
                  </li>
                  <li>
                    <strong>Rejected deposits:</strong> If we cannot match a deposit to a transfer in our account, we
                    will reject it and tell you why. If you did send the money, contact us with your receipt and we
                    will look again.
                  </li>
                  <li>
                    <strong>Fake or altered receipts:</strong> Uploading a fake, edited or someone else&rsquo;s receipt
                    is fraud. We will close the account and may report it to the police and your bank.
                  </li>
                  <li>
                    <strong>What your balance is:</strong> Your wallet balance is prepaid credit for buying articles on
                    Street IO. It is not a bank account or a deposit, earns no interest, cannot be transferred to
                    another user, and cannot be withdrawn as cash except as set out in section 09.
                  </li>
                </ul>
              </div>
            </section>

            {/* Section 05 */}
            <section id="purchases" className="terms-page__section">
              <div className="terms-page__section-header">
                <span className="terms-page__section-num">05</span>
                <h2 className="terms-page__section-title">Buying Articles & Your Licence</h2>
              </div>
              <div className="terms-page__section-body">
                <p>
                  Each article has its own price, shown before you buy, along with a description of what it covers.
                  There are no subscriptions. When you buy an article, its price is deducted from your wallet and the
                  article is added to your library.
                </p>
                <ul>
                  <li>
                    <strong>Personal licence:</strong> Buying an article gives you a personal, non-exclusive,
                    non-transferable, revocable licence to read it and use its tool links for the purposes allowed in
                    section 02. It does not transfer ownership of the content.
                  </li>
                  <li>
                    <strong>Lasting access:</strong> Articles you buy stay in your library while your account is
                    active, including if we later remove the article from sale.
                  </li>
                  <li>
                    <strong>No redistribution:</strong> You may not copy, screenshot, screen-record, transcribe,
                    share, resell or republish any article or its tool list, in whole or in part, without our written
                    permission.
                  </li>
                  <li>
                    <strong>Prices:</strong> We may change article prices at any time. Changes do not affect articles
                    you have already bought.
                  </li>
                </ul>
              </div>
            </section>

            {/* Section 06 */}
            <section id="tools" className="terms-page__section">
              <div className="terms-page__section-header">
                <span className="terms-page__section-num">06</span>
                <h2 className="terms-page__section-title">Tool Links & Third-Party Services</h2>
              </div>
              <div className="terms-page__section-body">
                <p>
                  Some articles link to third-party tools and websites. We do not own, run or control them, they have
                  their own terms and privacy policies, and we are not responsible for their content, availability or
                  what they do with your data.
                </p>
                <div className="terms-page__card">
                  <div className="terms-page__card-title">
                    <ShieldAlert aria-hidden="true" />
                    <span>Use tools only on what is yours</span>
                  </div>
                  <p className="terms-page__card-text">
                    Use linked tools only on your own accounts, devices and data, or where you have clear permission.
                    Using them against anyone else breaks these Terms and our Anti-Scam Policy.
                  </p>
                </div>
              </div>
            </section>

            {/* Section 07 */}
            <section id="intellectual-property" className="terms-page__section">
              <div className="terms-page__section-header">
                <span className="terms-page__section-num">07</span>
                <h2 className="terms-page__section-title">Intellectual Property</h2>
              </div>
              <div className="terms-page__section-body">
                <p>
                  All content on Street IO — including articles, descriptions, tool lists, graphics, branding, logos
                  and design — belongs to Street IO or its licensors and is protected by copyright and trademark law.
                </p>
                <p>
                  Except for the personal licence in section 05, nothing in these Terms gives you any right to use our
                  content or brand. Unauthorised commercial use of our work may lead to legal action.
                </p>
              </div>
            </section>

            {/* Section 08 */}
            <section id="prohibited-conduct" className="terms-page__section">
              <div className="terms-page__section-header">
                <span className="terms-page__section-num">08</span>
                <h2 className="terms-page__section-title">Prohibited Uses & Conduct</h2>
              </div>
              <div className="terms-page__section-body">
                <p>In addition to the rules in our Anti-Scam Policy, you must not:</p>
                <ul>
                  <li>
                    Use Street IO, or anything learned on it, to run, assist or profit from any scam or fraud.
                  </li>
                  <li>
                    Upload fake, altered or misleading receipts, or try to get your wallet credited for money you did
                    not send.
                  </li>
                  <li>
                    Bypass, disable or interfere with our paywall, access controls or security features, or access
                    content you have not bought.
                  </li>
                  <li>
                    Scrape, crawl or bulk-download content using bots or automated tools, or use our content to train
                    machine-learning or AI models.
                  </li>
                  <li>
                    Probe, scan or test the security of Street IO without our written permission.
                  </li>
                  <li>
                    Harass, threaten or impersonate other users or the Street IO team.
                  </li>
                </ul>
              </div>
            </section>

            {/* Section 09 */}
            <section id="refunds" className="terms-page__section">
              <div className="terms-page__section-header">
                <span className="terms-page__section-num">09</span>
                <h2 className="terms-page__section-title">Refunds</h2>
              </div>
              <div className="terms-page__section-body">
                <p>
                  Because articles are digital content that you can read as soon as you buy them, purchases are
                  generally final. We may refund a purchase to your wallet, at our discretion, where:
                </p>
                <ul>
                  <li>you were charged twice for the same article;</li>
                  <li>the article was missing, broken or substantially different from its description; or</li>
                  <li>a technical error on our side caused the charge.</li>
                </ul>
                <p>
                  Refunded articles are removed from your library. Purchase refunds go back to your wallet, not your
                  bank account.
                </p>
                <p>
                  If a deposit was credited by mistake, or a wallet balance needs correcting, we may adjust your
                  balance and will show the reason in your transaction history. Requests to return unspent wallet
                  balance to your bank account are considered case by case and are not guaranteed.
                </p>
                <p>
                  To ask for a refund, contact us within 7 days of the purchase through our{" "}
                  <Link href="/contact?topic=Payment%20or%20wallet">contact form</Link> or at{" "}
                  <strong>support@streetio.com</strong>, with the reference from your transaction history.
                </p>
              </div>
            </section>

            {/* Section 10 */}
            <section id="termination" className="terms-page__section">
              <div className="terms-page__section-header">
                <span className="terms-page__section-num">10</span>
                <h2 className="terms-page__section-title">Suspension, Termination & Deletion</h2>
              </div>
              <div className="terms-page__section-body">
                <p>
                  We may suspend or permanently close your account, without notice, if we reasonably believe that:
                </p>
                <ul>
                  <li>you have broken these Terms or our Anti-Scam Policy;</li>
                  <li>you uploaded a fake or altered receipt, or shared or resold your account or our content; or</li>
                  <li>your use of Street IO creates legal, security or reputational risk for us or others.</li>
                </ul>
                <p>
                  If your account is suspended or closed for any of these reasons, you lose access to your library,
                  and your wallet balance and past purchases will not be refunded. We may keep records of your account
                  and share them with law enforcement where the law requires or allows it.
                </p>
                <p>
                  You can ask us to delete your account at any time from your profile. Deletion is completed within 30
                  days, during which you can cancel it. Once your account is deleted, your library and any remaining
                  wallet balance are lost. We keep transaction records we are required to keep by law.
                </p>
              </div>
            </section>

            {/* Section 11 */}
            <section id="liability" className="terms-page__section">
              <div className="terms-page__section-header">
                <span className="terms-page__section-num">11</span>
                <h2 className="terms-page__section-title">Disclaimers & Limitation of Liability</h2>
              </div>
              <div className="terms-page__section-body">
                <p>
                  Street IO is provided <strong>&ldquo;as is&rdquo;</strong> and <strong>&ldquo;as available&rdquo;</strong>.
                  We work to keep our articles accurate and current, but scams change quickly and we do not promise
                  that any article is complete, error-free or will stop every scam. Reading Street IO is not a
                  substitute for professional legal, financial or security advice.
                </p>
                <p>
                  To the fullest extent the law allows, Street IO and its team are not liable for any indirect,
                  incidental, special or consequential loss, including loss of money to third parties, loss of data or
                  loss of profit, arising from your use of Street IO, any linked tool, or any action you take based on
                  our content.
                </p>
                <p>
                  Our total liability to you for all claims is limited to the total amount you deposited into your
                  Street IO wallet in the twelve (12) months before the claim. Nothing in these Terms limits liability
                  that cannot legally be limited.
                </p>
              </div>
            </section>

            {/* Section 12 */}
            <section id="governing-law" className="terms-page__section">
              <div className="terms-page__section-header">
                <span className="terms-page__section-num">12</span>
                <h2 className="terms-page__section-title">Governing Law, Changes & Contact</h2>
              </div>
              <div className="terms-page__section-body">
                <p>
                  These Terms are governed by the laws of the State of Delaware, United States, without regard to its
                  conflict-of-law rules. Any dispute will be resolved through binding individual arbitration or in the
                  courts of competent jurisdiction in Delaware.
                </p>
                <p>
                  We may update these Terms from time to time. We will change the effective date above and, for
                  significant changes, tell you by email or on the platform. If you keep using Street IO after the
                  changes take effect, you accept the updated Terms.
                </p>

                <div className="terms-page__card">
                  <div className="terms-page__card-title">
                    <Mail aria-hidden="true" />
                    <span>Contact us</span>
                  </div>
                  <p className="terms-page__card-text">
                    <strong>Support & payments:</strong> support@streetio.com<br />
                    <strong>Report misuse:</strong> abuse@streetio.com<br />
                    <strong>Legal:</strong> legal@streetio.com<br />
                    <strong>Security:</strong> security@streetio.com
                  </p>
                </div>
              </div>
            </section>

            {/* Bottom Contact / Action Card */}
            <div className="terms-page__contact-card">
              <div className="terms-page__contact-card-info">
                <h3 className="terms-page__contact-card-title">Questions about these terms?</h3>
                <p className="terms-page__contact-card-text">
                  Our team can help with anything about your wallet, deposits or purchases.
                </p>
              </div>
              <div className="terms-page__contact-card-actions">
                <Link
                  href="/contact"
                  className="terms-page__contact-card-btn terms-page__contact-card-btn--primary"
                >
                  Contact Support
                  <ChevronRight aria-hidden="true" size={16} />
                </Link>
                <Link
                  href={ANTI_SCAM_POLICY.href}
                  className="terms-page__contact-card-btn terms-page__contact-card-btn--secondary"
                >
                  Anti-Scam Policy
                </Link>
              </div>
            </div>
          </article>
        </div>
      </div>
    </main>
  );
}
