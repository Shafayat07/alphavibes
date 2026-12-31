import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatPrice, formatDate } from "@/lib/utils";
import { ORDER_STATUS_META, type OrderStatus } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function AccountOverview() {
  const user = (await getCurrentUser())!;
  const [orders, addressCount] = await Promise.all([
    prisma.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 3, include: { items: true } }),
    prisma.address.count({ where: { userId: user.id } }),
  ]);
  const totalOrders = await prisma.order.count({ where: { userId: user.id } });

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Total orders" value={String(totalOrders)} />
        <Stat label="Saved addresses" value={String(addressCount)} />
        <Stat label="Member since" value={formatDate(new Date())} />
      </div>

      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg">Recent orders</h2>
          <Link href="/account/orders" className="text-sm text-cognac-600 hover:underline">View all</Link>
        </div>
        {orders.length === 0 ? (
          <p className="rounded-xl border border-dashed border-ink/20 p-8 text-center text-ink-muted">
            You haven’t placed any orders yet.
          </p>
        ) : (
          <div className="space-y-3">
            {orders.map((o) => (
              <Link key={o.id} href={`/order/${o.orderNumber}`} className="card flex items-center justify-between p-4 hover:shadow-lift">
                <div>
                  <p className="font-medium">{o.orderNumber}</p>
                  <p className="text-xs text-ink-muted">{formatDate(o.createdAt)} · {o.items.length} items</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">{formatPrice(o.total)}</p>
                  <span className="text-xs text-ink-muted">{ORDER_STATUS_META[o.status as OrderStatus].label}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-5">
      <p className="text-2xs uppercase tracking-wide text-ink-muted">{label}</p>
      <p className="mt-1 font-display text-2xl">{value}</p>
    </div>
  );
}
