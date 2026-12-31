// Upright bars, one per season. `label` is what each number means, for screen readers.
export function SeasonBars({ rows, color, trim, label }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ol className="season-bars" aria-label={label}>
      {rows.map((r) => (
        <li key={r.season} title={r.note}>
          <b>{r.value}</b>
          <i style={{ height: `${(100 * r.value) / max}%`, background: r.color ?? color, borderTopColor: r.trim ?? trim }} />
          <span>{String(r.season).slice(2)}</span>
        </li>
      ))}
    </ol>
  );
}

export function Meter({ label, value, max, color, text }) {
  return (
    <div className="meter">
      <span>{label}</span>
      <span className="lane"><i style={{ width: `${max ? (100 * value) / max : 0}%`, background: color }} /></span>
      <b>{text ?? value}</b>
    </div>
  );
}
