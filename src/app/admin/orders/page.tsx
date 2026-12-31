import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatPrice, formatDateTime } from "@/lib/utils";
import { AdminHeader, Badge, EmptyState } from "@/components/admin/ui";
import { ORDER_STATUSES, ORDER_STATUS_META, PAYMENT_STATUS_META, type OrderStatus, type PaymentStatus } from "@/lib/constants";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminOrders({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const statusFilter = sp.status && ORDER_STATUSES.includes(sp.status as OrderStatus) ? sp.status : undefined;
  const q = sp.q?.trim();

  const orders = await prisma.order.findMany({
    where: {
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(q ? { OR: [{ orderNumber: { contains: q } }, { customerName: { contains: q } }, { customerPhone: { contains: q } }] } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { items: true },
  });

  return (
    <div>
      <AdminHeader title="Orders" subtitle={`${orders.length} orders`} />

      {/* status tabs */}
      <div className="mb-5 flex flex-wrap gap-2">
        <Link href="/admin/orders" className={cn("rounded-full border px-3 py-1.5 text-sm", !statusFilter ? "border-ink bg-ink text-paper" : "border-ink/15")}>All</Link>
        {ORDER_STATUSES.map((s) => (
          <Link key={s} href={`/admin/orders?status=${s}`} className={cn("rounded-full border px-3 py-1.5 text-sm", statusFilter === s ? "border-ink bg-ink text-paper" : "border-ink/15")}>
            {ORDER_STATUS_META[s].label}
          </Link>
        ))}
      </div>

      <form className="mb-4">
        <input name="q" defaultValue={q} placeholder="Search order #, name or phone…" className="input max-w-sm" />
      </form>

      {orders.length === 0 ? (
        <EmptyState title="No orders found." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-ink/10 bg-paper-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink/10 text-left text-xs text-ink-muted">
                <th className="px-4 py-3 font-medium">Order</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Items</th>
                <th className="px-4 py-3 font-medium">Total</th>
                <th className="px-4 py-3 font-medium">Payment</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/5">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-paper-warm">
                  <td className="px-4 py-3">
                    <Link href={`/admin/orders/${o.id}`} className="font-medium hover:text-cognac-600">{o.orderNumber}</Link>
                    <p className="text-xs text-ink-muted">{formatDateTime(o.createdAt)}</p>
                  </td>
                  <td className="px-4 py-3">{o.customerName}<p className="text-xs text-ink-muted">{o.customerPhone}</p></td>
                  <td className="px-4 py-3">{o.items.length}</td>
                  <td className="px-4 py-3 font-medium">{formatPrice(o.total)}</td>
                  <td className="px-4 py-3">
                    <Badge label={PAYMENT_STATUS_META[o.paymentStatus as PaymentStatus].label} tone={PAYMENT_STATUS_META[o.paymentStatus as PaymentStatus].tone} />
                    <p className="mt-0.5 text-2xs text-ink-muted">{o.paymentMethodName}</p>
                  </td>
                  <td className="px-4 py-3"><Badge label={ORDER_STATUS_META[o.status as OrderStatus].label} tone={ORDER_STATUS_META[o.status as OrderStatus].tone} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
