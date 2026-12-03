export default function Shape({ kind, className = "h-6 w-6" }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      {kind === "triangle" && <polygon points="12,3 22,21 2,21" />}
      {kind === "diamond" && <polygon points="12,1 23,12 12,23 1,12" />}
      {kind === "circle" && <circle cx="12" cy="12" r="10" />}
      {kind === "square" && <rect x="3" y="3" width="18" height="18" rx="2" />}
    </svg>
  );
}