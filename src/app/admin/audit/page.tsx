import { prisma } from "@/lib/prisma";
import { AdminHeader, EmptyState } from "@/components/admin/ui";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminAudit() {
  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { user: { select: { name: true, email: true } } },
  });

  return (
    <div>
      <AdminHeader title="Audit Log" subtitle="A record of important admin actions." />
      {logs.length === 0 ? (
        <EmptyState title="No audit entries yet." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-ink/10 bg-paper-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink/10 text-left text-xs text-ink-muted">
                <th className="px-4 py-3 font-medium">When</th>
                <th className="px-4 py-3 font-medium">Who</th>
                <th className="px-4 py-3 font-medium">Action</th>
                <th className="px-4 py-3 font-medium">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/5">
              {logs.map((l) => (
                <tr key={l.id} className="hover:bg-paper-warm">
                  <td className="px-4 py-2.5 text-ink-muted">{formatDateTime(l.createdAt)}</td>
                  <td className="px-4 py-2.5">{l.user?.name || "System"}</td>
                  <td className="px-4 py-2.5"><span className="rounded bg-ink/5 px-2 py-0.5 font-mono text-xs">{l.action}</span></td>
                  <td className="px-4 py-2.5">{l.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
