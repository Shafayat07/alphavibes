import { prisma } from "@/lib/prisma";
import { AdminHeader, Badge, EmptyState } from "@/components/admin/ui";
import { CustomerBlockButton } from "@/components/admin/CustomerBlockButton";
import { formatPrice, formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminCustomers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const customers = await prisma.user.findMany({
    where: {
      role: "CUSTOMER",
      ...(q ? { OR: [{ name: { contains: q } }, { email: { contains: q } }, { phone: { contains: q } }] } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { orders: { select: { total: true, status: true } } },
  });

  return (
    <div>
      <AdminHeader title="Customers" subtitle={`${customers.length} customers`} />
      <form className="mb-4"><input name="q" defaultValue={q} placeholder="Search customers…" className="input max-w-sm" /></form>

      {customers.length === 0 ? (
        <EmptyState title="No customers found." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-ink/10 bg-paper-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink/10 text-left text-xs text-ink-muted">
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Orders</th>
                <th className="px-4 py-3 font-medium">Lifetime value</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/5">
              {customers.map((c) => {
                const ltv = c.orders.filter((o) => o.status === "DELIVERED").reduce((s, o) => s + o.total, 0);
                return (
                  <tr key={c.id} className="hover:bg-paper-warm">
                    <td className="px-4 py-3">
                      <p className="font-medium">{c.name}</p>
                      <p className="text-xs text-ink-muted">{c.email}{c.phone ? ` · ${c.phone}` : ""}</p>
                    </td>
                    <td className="px-4 py-3">{c.orders.length}</td>
                    <td className="px-4 py-3 font-medium">{formatPrice(ltv)}</td>
                    <td className="px-4 py-3">{c.isBlocked ? <Badge label="Blocked" tone="red" /> : <Badge label="Active" tone="green" />}</td>
                    <td className="px-4 py-3 text-right"><CustomerBlockButton id={c.id} blocked={c.isBlocked} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
