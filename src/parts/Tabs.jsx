export default function Tabs({ options, value, onPick }) {
  return <div className="controls">{Object.entries(options).map(([k, label]) => <button key={k} aria-pressed={String(value) === k} onClick={() => onPick(k)}>{label}</button>)}</div>;
}
