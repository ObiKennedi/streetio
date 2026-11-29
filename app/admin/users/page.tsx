import Link from "next/link";
import { Search } from "lucide-react";
import { PageHeader, Pager, StatusBadge } from "@/component/admin/ui";
import { ADMIN_PAGE_SIZE, listUsers } from "@/lib/admin";
import { requireAdmin } from "@/lib/session";
import { formatDate, formatNaira } from "@/lib/format";

const FILTERS = [
  { value: undefined, label: "All" },
  { value: "admins", label: "Admins" },
  { value: "suspended", label: "Suspended" },
] as const;

export default async function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  await requireAdmin("/admin/users");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const filter = sp.filter === "admins" || sp.filter === "suspended" ? sp.filter : undefined;
  const page = Math.max(1, Number(sp.page) || 1);
  const { total, users } = await listUsers({ q: q || undefined, page, filter });

  const href = (opts: { page?: number; filter?: string }) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (opts.filter) p.set("filter", opts.filter);
    if (opts.page && opts.page > 1) p.set("page", String(opts.page));
    const qs = p.toString();
    return `/admin/users${qs ? `?${qs}` : ""}`;
  };

  return (
    <>
      <PageHeader title="Users" description={`${total.toLocaleString()} ${total === 1 ? "account" : "accounts"}`} />

      <div className="a-toolbar">
        <nav className="a-tabs" aria-label="Filter users">
          {FILTERS.map((f) => (
            <Link
              key={f.label}
              href={href({ filter: f.value })}
              className={`a-tabs__tab${filter === f.value ? " a-tabs__tab--active" : ""}`}
              aria-current={filter === f.value ? "page" : undefined}
            >
              {f.label}
            </Link>
          ))}
        </nav>
        <form className="a-search" role="search">
          {filter && <input type="hidden" name="filter" value={filter} />}
          <Search aria-hidden="true" size={16} />
          <label htmlFor="u-q" className="visually-hidden">Search users</label>
          <input id="u-q" name="q" type="search" defaultValue={q} placeholder="Name or email" />
        </form>
      </div>

      {users.length === 0 ? (
        <p className="a-empty">No users found.</p>
      ) : (
        <div className="a-table-wrap">
          <table className="a-table">
            <thead>
              <tr>
                <th scope="col">User</th>
                <th scope="col">Status</th>
                <th scope="col" className="a-table__num">Wallet</th>
                <th scope="col" className="a-table__num">Articles</th>
                <th scope="col">Joined</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <Link href={`/admin/users/${u.id}`} className="a-table__link">{u.name}</Link>
                    <span className="a-table__sub">{u.email}</span>
                  </td>
                  <td className="a-table__badges">
                    {u.suspendedAt ? <StatusBadge value="SUSPENDED" /> : u.role === "ADMIN" ? <StatusBadge value="ADMIN" /> : <span className="a-table__sub">Active</span>}
                    {u.deletionRequestedAt && <span className="a-table__sub">Deletion requested</span>}
                  </td>
                  <td className="a-table__num">{formatNaira(u.wallet?.balance ?? 0)}</td>
                  <td className="a-table__num">{u._count.purchases}</td>
                  <td className="a-table__nowrap">{formatDate(u.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pager page={page} total={total} pageSize={ADMIN_PAGE_SIZE} href={(p) => href({ page: p, filter })} />
    </>
  );
}
