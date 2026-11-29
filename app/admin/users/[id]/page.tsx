import Link from "next/link";
import { notFound } from "next/navigation";
import { AdjustWalletForm, RefundButton, SuspensionForm } from "@/component/admin/forms";
import { PageHeader, StatusBadge, TransactionTable } from "@/component/admin/ui";
import { getUserDetail } from "@/lib/admin";
import { requireAdmin } from "@/lib/session";
import { formatDate, formatDateTime, formatNaira, initials } from "@/lib/format";
import { ANTI_SCAM_POLICY } from "@/lib/policy";

const METHOD_LABEL = { SIGN_UP_FORM: "Sign-up form", GOOGLE_SIGN_UP: "Google sign-up", PROMPT: "Agreement page" } as const;

export default async function AdminUserPage({ params }: PageProps<"/admin/users/[id]">) {
  const { id } = await params;
  const { user: me } = await requireAdmin(`/admin/users/${id}`);
  const user = await getUserDetail(id);
  if (!user) notFound();

  const providers = user.accounts.map((a) => (a.providerId === "credential" ? "Email & password" : "Google"));
  const current = user.policyAcceptances.find((p) => p.version === ANTI_SCAM_POLICY.version);
  const owned = user.purchases.filter((p) => !p.refunded);
  const isSelf = user.id === me.id;

  return (
    <>
      <PageHeader title={user.name} back={{ href: "/admin/users", label: "Users" }} />

      <div className="a-user-head">
        <div className="a-user-head__avatar" aria-hidden="true">
          {user.image ? <img src={user.image} alt="" referrerPolicy="no-referrer" /> : initials(user.name)}
        </div>
        <dl className="a-dl">
          <div><dt>Email</dt><dd>{user.email} {user.emailVerified ? "" : <span className="a-table__sub">(not verified)</span>}</dd></div>
          <div><dt>Signs in with</dt><dd>{providers.join(", ") || "—"}</dd></div>
          <div><dt>Joined</dt><dd>{formatDate(user.createdAt)}</dd></div>
          <div><dt>Role</dt><dd>{user.role === "ADMIN" ? <StatusBadge value="ADMIN" /> : "User"}</dd></div>
          <div><dt>Status</dt><dd>{user.suspendedAt ? <><StatusBadge value="SUSPENDED" /> since {formatDate(user.suspendedAt)}</> : "Active"}</dd></div>
          <div><dt>Active sessions</dt><dd>{user._count.sessions}</dd></div>
          {user.deletionRequestedAt && (
            <div><dt>Deletion</dt><dd>Requested {formatDate(user.deletionRequestedAt)}</dd></div>
          )}
        </dl>
      </div>
      {user.suspendedReason && <p className="a-alert a-alert--bad">Suspended: {user.suspendedReason}</p>}

      <div className="a-split">
        <section className="a-card" aria-labelledby="wallet-title">
          <h2 id="wallet-title" className="a-card__title">Wallet</h2>
          <p className="a-big-number">{formatNaira(user.wallet?.balance ?? 0)}</p>
          <AdjustWalletForm userId={user.id} />
        </section>

        <section className="a-card" aria-labelledby="policy-title">
          <h2 id="policy-title" className="a-card__title">Anti-Scam Policy</h2>
          <p className="a-field__hint">
            {current ? `Agreed to the current version (${ANTI_SCAM_POLICY.version}).` : "Hasn't agreed to the current version yet."}
          </p>
          {user.policyAcceptances.length > 0 && (
            <ul className="a-mini-list">
              {user.policyAcceptances.map((p) => (
                <li key={p.id}>
                  <strong>v{p.version}</strong> · {METHOD_LABEL[p.method]} · {formatDateTime(p.acceptedAt)}
                  {p.ipAddress && <span className="a-table__sub">IP {p.ipAddress}</span>}
                </li>
              ))}
            </ul>
          )}

          <h2 className="a-card__title a-card__title--spaced">Account access</h2>
          {isSelf ? (
            <p className="a-field__hint">This is your account.</p>
          ) : user.role === "ADMIN" ? (
            <p className="a-field__hint">Admins can&rsquo;t be suspended. Run <code>scripts/make-admin.ts --revoke</code> first.</p>
          ) : (
            <SuspensionForm userId={user.id} suspended={Boolean(user.suspendedAt)} />
          )}
        </section>
      </div>

      <section className="a-card" aria-labelledby="library-title">
        <h2 id="library-title" className="a-card__title">Library ({owned.length})</h2>
        {user.purchases.length === 0 ? (
          <p className="a-empty">No purchases yet.</p>
        ) : (
          <div className="a-table-wrap">
            <table className="a-table">
              <thead>
                <tr>
                  <th scope="col">Article</th>
                  <th scope="col">Bought</th>
                  <th scope="col" className="a-table__num">Paid</th>
                  <th scope="col"><span className="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {user.purchases.map((p) => (
                  <tr key={p.id}>
                    <td><Link href={`/articles/${p.article.slug}`} className="a-table__link" target="_blank">{p.article.title}</Link></td>
                    <td className="a-table__nowrap">{formatDate(p.createdAt)}</td>
                    <td className="a-table__num">{p.pricePaid === 0 ? "Free" : formatNaira(p.pricePaid)}</td>
                    <td className="a-table__actions">
                      {p.refunded ? (
                        <span className="a-table__sub">Refunded {p.refundedAt ? formatDate(p.refundedAt) : ""}</span>
                      ) : (
                        <RefundButton purchaseId={p.id} userId={user.id} title={p.article.title} amount={formatNaira(p.pricePaid)} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="a-card" aria-labelledby="tx-title">
        <div className="a-card__head">
          <h2 id="tx-title" className="a-card__title">Transactions</h2>
          <Link href={`/admin/transactions?q=${encodeURIComponent(user.email)}`} className="a-card__link">All</Link>
        </div>
        <TransactionTable rows={user.wallet?.transactions ?? []} showUser={false} />
      </section>
    </>
  );
}
