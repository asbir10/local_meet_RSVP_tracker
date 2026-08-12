export function StatusBadge({ status }: { status: 'GOING' | 'MAYBE' | 'DECLINED' }) {
  const styles: Record<string, string> = {
    GOING: 'bg-green-100 text-green-800',
    MAYBE: 'bg-amber-100 text-amber-800',
    DECLINED: 'bg-slate-200 text-slate-700',
  };
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[status]}`}>{status}</span>;
}
