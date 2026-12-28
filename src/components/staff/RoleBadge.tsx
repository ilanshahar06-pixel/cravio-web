// Role badges: Owner, Admin, Support, Moderator, Community, Billing.
export function RoleBadge({ label, owner = false }: { label: string; owner?: boolean }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${owner ? "bg-amber-500/15 text-amber-700 dark:text-amber-300" : "bg-primary/10 text-primary"}`}>{label}</span>
  );
}
