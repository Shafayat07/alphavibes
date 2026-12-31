import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getOrderCapacity } from "@/lib/order-limits";
import { getSettings, orderingGate } from "@/lib/settings";
import { storeDateString, formatPrice, formatDateTime } from "@/lib/utils";
import { AdminHeader, StatCard, AdminCard, Badge } from "@/components/admin/ui";
import { ORDER_STATUS_META, type OrderStatus } from "@/lib/constants";
import { AlertTriangle, CheckCircle2 } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const today = storeDateString();
  const [
    capacity, settings,
    todayOrders, pendingCount, processingCount, deliveredCount, cancelledCount,
    lowStock, outOfStockVariants, recentOrders, paymentBreakdown,
  ] = await Promise.all([
    getOrderCapacity(),
    getSettings(),
    prisma.order.findMany({ where: { placedDate: today }, select: { total: true, status: true } }),
    prisma.order.count({ where: { status: "PENDING" } }),
    prisma.order.count({ where: { status: "PROCESSING" } }),
    prisma.order.count({ where: { status: "DELIVERED" } }),
    prisma.order.count({ where: { status: "CANCELLED" } }),
    prisma.productVariant.count({ where: { stock: { gt: 0, lte: 3 }, isActive: true } }),
    prisma.productVariant.count({ where: { stock: 0, isActive: true } }),
    prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { items: true } }),
    prisma.order.groupBy({ by: ["paymentMethodName"], _count: true, where: { placedDate: today } }),
  ]);

  const gate = orderingGate(settings);
  const todayRevenue = todayOrders
    .filter((o) => !["CANCELLED", "FAILED"].includes(o.status))
    .reduce((s, o) => s + o.total, 0);

  return (
    <div>
      <AdminHeader title="Dashboard" subtitle={`Overview for ${today}`} />

      {/* store status banner */}
      <div className={`mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 ${capacity.open && gate.open ? "border-sage-300 bg-sage-100/50" : "border-sale/30 bg-sale/5"}`}>
        <div className="flex items-center gap-3">
          {capacity.open && gate.open ? <CheckCircle2 className="h-5 w-5 text-sage-700" /> : <AlertTriangle className="h-5 w-5 text-sale" />}
          <div>
            <p className="font-medium">{capacity.open && gate.open ? "Store is OPEN and accepting orders" : "Ordering is currently closed"}</p>
            {!capacity.open && <p className="text-sm text-ink-muted">{capacity.reason}</p>}
          </div>
        </div>
        <Link href="/admin/order-control" className="btn-outline py-2 text-sm">Manage order control</Link>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Today's orders" value={todayOrders.length} hint={capacity.dailyLimit != null ? `Limit ${capacity.dailyLimit}` : "No daily limit"} />
        <StatCard label="Today's revenue" value={formatPrice(todayRevenue)} tone="green" />
        <StatCard label="Orders remaining today" value={capacity.dailyRemaining ?? "∞"} tone="amber" />
        <StatCard label="Pending orders" value={pendingCount} tone="amber" />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Processing" value={processingCount} />
        <StatCard label="Delivered" value={deliveredCount} tone="green" />
        <StatCard label="Cancelled" value={cancelledCount} tone="red" />
        <StatCard label="Out-of-stock variants" value={outOfStockVariants} tone={outOfStockVariants > 0 ? "red" : "green"} hint={`${lowStock} low stock`} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* recent orders */}
        <AdminCard className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg">Recent orders</h2>
            <Link href="/admin/orders" className="text-sm text-cognac-600 hover:underline">View all</Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="py-8 text-center text-ink-muted">No orders yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-ink/10 text-left text-xs text-ink-muted">
                    <th className="pb-2 font-medium">Order</th>
                    <th className="pb-2 font-medium">Customer</th>
                    <th className="pb-2 font-medium">Total</th>
                    <th className="pb-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/5">
                  {recentOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-paper-warm">
                      <td className="py-2.5">
                        <Link href={`/admin/orders/${o.id}`} className="font-medium hover:text-cognac-600">{o.orderNumber}</Link>
                        <p className="text-xs text-ink-muted">{formatDateTime(o.createdAt)}</p>
                      </td>
                      <td className="py-2.5">{o.customerName}<p className="text-xs text-ink-muted">{o.customerPhone}</p></td>
                      <td className="py-2.5 font-medium">{formatPrice(o.total)}</td>
                      <td className="py-2.5"><Badge label={ORDER_STATUS_META[o.status as OrderStatus].label} tone={ORDER_STATUS_META[o.status as OrderStatus].tone} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </AdminCard>

        {/* payment breakdown */}
        <AdminCard>
          <h2 className="mb-4 font-display text-lg">Today's payments</h2>
          {paymentBreakdown.length === 0 ? (
            <p className="text-sm text-ink-muted">No orders today.</p>
          ) : (
            <div className="space-y-3">
              {paymentBreakdown.map((p) => (
                <div key={p.paymentMethodName} className="flex items-center justify-between text-sm">
                  <span className="text-ink-soft">{p.paymentMethodName}</span>
                  <span className="font-medium">{p._count} orders</span>
                </div>
              ))}
            </div>
          )}
          <div className="mt-6 space-y-2 border-t border-ink/10 pt-4 text-sm">
            <div className="flex justify-between"><span className="text-ink-muted">Daily limit</span><span className="font-medium">{capacity.dailyLimit ?? "∞"}</span></div>
            <div className="flex justify-between"><span className="text-ink-muted">Used today</span><span className="font-medium">{capacity.dailyUsed}</span></div>
            <div className="flex justify-between"><span className="text-ink-muted">Hourly used</span><span className="font-medium">{capacity.hourlyUsed}{capacity.hourlyLimit != null ? ` / ${capacity.hourlyLimit}` : ""}</span></div>
          </div>
        </AdminCard>
      </div>
    </div>
  );
}
