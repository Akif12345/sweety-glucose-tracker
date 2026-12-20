// Today as YYYY-MM-DD in the browser's local timezone
export function todayString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// '2026-10-15' -> '15 Oct 2026' (or '15 Oct' when withYear is false)
export function formatDate(dateStr, withYear = true) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    ...(withYear ? { year: 'numeric' } : {}),
  });
}

// ('2026-10-01', '2026-10-15') -> '1 Oct – 15 Oct 2026'; a single day -> '15 Oct 2026'
export function formatRange(from, to) {
  if (from === to) return formatDate(from);
  const sameYear = from.slice(0, 4) === to.slice(0, 4);
  return `${formatDate(from, !sameYear)} – ${formatDate(to)}`;
}