import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { AdminHeader, AdminCard, StatCard } from "@/components/admin/ui";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminInventory() {
  const [outOfStock, lowStock, totalUnits, movements] = await Promise.all([
    prisma.productVariant.findMany({
      where: { stock: 0, isActive: true },
      include: { product: { select: { id: true, name: true, slug: true } }, color: true, size: true },
      take: 50,
    }),
    prisma.productVariant.findMany({
      where: { stock: { gt: 0, lte: 3 }, isActive: true },
      include: { product: { select: { id: true, name: true } }, color: true, size: true },
      orderBy: { stock: "asc" },
      take: 50,
    }),
    prisma.productVariant.aggregate({ _sum: { stock: true } }),
    prisma.inventoryMovement.findMany({ orderBy: { createdAt: "desc" }, take: 20, include: { variant: { include: { product: { select: { name: true } }, color: true, size: true } } } }),
  ]);

  return (
    <div>
      <AdminHeader title="Inventory" subtitle="Stock health across all variants." />

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard label="Total units in stock" value={totalUnits._sum.stock ?? 0} tone="blue" />
        <StatCard label="Low-stock variants" value={lowStock.length} tone="amber" />
        <StatCard label="Out-of-stock variants" value={outOfStock.length} tone={outOfStock.length ? "red" : "green"} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <AdminCard>
          <h2 className="mb-4 font-display text-lg">Out of stock</h2>
          {outOfStock.length === 0 ? (
            <p className="text-sm text-ink-muted">Nothing is out of stock. 🎉</p>
          ) : (
            <div className="space-y-2 text-sm">
              {outOfStock.map((v) => (
                <Link key={v.id} href={`/admin/products/${v.product.id}`} className="flex items-center justify-between rounded-lg px-2 py-1.5 hover:bg-paper-warm">
                  <span>{v.product.name} <span className="text-ink-muted">· {v.color.name} / {v.size.label}</span></span>
                  <span className="text-sale">0</span>
                </Link>
              ))}
            </div>
          )}
        </AdminCard>

        <AdminCard>
          <h2 className="mb-4 font-display text-lg">Low stock (≤ 3)</h2>
          {lowStock.length === 0 ? (
            <p className="text-sm text-ink-muted">No low-stock variants.</p>
          ) : (
            <div className="space-y-2 text-sm">
              {lowStock.map((v) => (
                <Link key={v.id} href={`/admin/products/${v.product.id}`} className="flex items-center justify-between rounded-lg px-2 py-1.5 hover:bg-paper-warm">
                  <span>{v.product.name} <span className="text-ink-muted">· {v.color.name} / {v.size.label}</span></span>
                  <span className="text-cognac-600">{v.stock}</span>
                </Link>
              ))}
            </div>
          )}
        </AdminCard>
      </div>

      <AdminCard className="mt-6">
        <h2 className="mb-4 font-display text-lg">Recent stock movements</h2>
        {movements.length === 0 ? (
          <p className="text-sm text-ink-muted">No movements recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ink/10 text-left text-xs text-ink-muted">
                  <th className="py-2 font-medium">Variant</th>
                  <th className="py-2 font-medium">Change</th>
                  <th className="py-2 font-medium">Reason</th>
                  <th className="py-2 font-medium">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/5">
                {movements.map((m) => (
                  <tr key={m.id}>
                    <td className="py-2">{m.variant.product.name} · {m.variant.color.name}/{m.variant.size.label}</td>
                    <td className={`py-2 font-medium ${m.delta < 0 ? "text-sale" : "text-sage-700"}`}>{m.delta > 0 ? `+${m.delta}` : m.delta}</td>
                    <td className="py-2 capitalize text-ink-muted">{m.reason}</td>
                    <td className="py-2 text-ink-muted">{formatDateTime(m.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>
    </div>
  );
}
