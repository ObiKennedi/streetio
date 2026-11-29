import Link from "next/link";
import "@/component/shared.scss";
import "@/component/auth/auth-layout.scss";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-shell">
      <header className="auth-shell__top">
        <Link href="/" className="auth-shell__logo" aria-label="Street IO home">
          <img src="/streetio-logo.png" alt="" className="auth-shell__logo-img auth-shell__logo-img--light" />
          <img src="/streetio-logo-reversed.png" alt="" className="auth-shell__logo-img auth-shell__logo-img--dark" />
        </Link>
      </header>
      {children}
      <footer className="auth-shell__foot">
        <p>Street IO teaches how scams work so you can stop them. For educational purposes only.</p>
      </footer>
    </div>
  );
}
