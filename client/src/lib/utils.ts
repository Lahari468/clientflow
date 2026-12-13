export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

export const fmtDate = (d?: string | null) =>
  d
    ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
    : '—';

export const toInputDate = (d?: string | null) => (d ? new Date(d).toISOString().slice(0, 10) : '');

export function todayStr(): string {
  const n = new Date();
  const p = (v: number) => String(v).padStart(2, '0');
  return `${n.getFullYear()}-${p(n.getMonth() + 1)}-${p(n.getDate())}`;
}

export const isOverdue = (due: string | null | undefined, status: string) =>
  !!due && status !== 'Completed' && due.slice(0, 10) < todayStr();

export const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
