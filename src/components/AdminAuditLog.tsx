export interface AdminAuditItem {
  id: string;
  actorEmail: string | null;
  action: string;
  targetType: string;
  targetId: string | null;
  summary: string;
  createdAt: string;
}

export function AdminAuditLog({ logs }: { logs: AdminAuditItem[] }) {
  if (logs.length === 0) {
    return (
      <div className="mt-6 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-6 text-sm text-[var(--wp-color-slate)]">
        No admin audit events recorded yet. Actions like claim approvals,
        merges, role changes, and result corrections will appear here.
      </div>
    );
  }

  return (
    <div className="mt-6 overflow-x-auto rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] shadow-[var(--wp-shadow-sm)]">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)]/70 text-xs text-[var(--wp-color-slate)]">
            <th className="px-4 py-2.5 font-medium">When</th>
            <th className="py-2.5 font-medium">Action</th>
            <th className="py-2.5 font-medium">Summary</th>
            <th className="px-4 py-2.5 font-medium">Actor</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--wp-color-veil)]">
          {logs.map((l) => (
            <tr key={l.id} className="hover:bg-[var(--wp-color-canvas)]/50">
              <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums text-[var(--wp-color-slate)]">
                {new Date(l.createdAt).toLocaleString("en-SG", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </td>
              <td className="py-3">
                <code className="rounded bg-[var(--wp-color-canvas)] px-2 py-0.5 text-[11px] font-semibold text-[var(--wp-color-ink)]">
                  {l.action}
                </code>
              </td>
              <td className="py-3 text-xs text-[var(--wp-color-ink)]">
                {l.summary}
              </td>
              <td className="px-4 py-3 text-xs text-[var(--wp-color-slate)]">
                {l.actorEmail || "System"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
