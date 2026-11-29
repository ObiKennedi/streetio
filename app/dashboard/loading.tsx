export default function DashboardLoading() {
  return (
    <div className="skeleton" role="status" aria-label="Loading">
      <span className="skeleton__line skeleton__line--sm" />
      <span className="skeleton__line skeleton__line--lg" />
      <span className="skeleton__block" />
      <span className="skeleton__line" />
      <span className="skeleton__line" />
      <span className="skeleton__line skeleton__line--md" />
    </div>
  );
}
