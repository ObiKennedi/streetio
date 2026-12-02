export default function AdminLoading() {
  return (
    <div className="a-skeleton" role="status" aria-label="Loading">
      <div className="a-skeleton__head">
        <span className="a-skeleton__bar a-skeleton__bar--title" />
        <span className="a-skeleton__bar a-skeleton__bar--sub" />
      </div>
      <div className="a-skeleton__tiles" aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className="a-skeleton__tile" />
        ))}
      </div>
      <div className="a-skeleton__panel" aria-hidden="true">
        <span className="a-skeleton__bar a-skeleton__bar--md" />
        <span className="a-skeleton__bar" />
        <span className="a-skeleton__bar" />
        <span className="a-skeleton__bar a-skeleton__bar--sm" />
      </div>
    </div>
  );
}
