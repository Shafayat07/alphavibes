import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatPrice, formatDate } from "@/lib/utils";
import { ORDER_STATUS_META, PAYMENT_STATUS_META, type OrderStatus, type PaymentStatus } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const user = (await getCurrentUser())!;
  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: { items: true },
  });

  if (orders.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-ink/20 p-12 text-center">
        <p className="text-ink-muted">You haven’t placed any orders yet.</p>
        <Link href="/new" className="btn-primary mt-4">Start shopping</Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="font-display text-lg">Your orders</h2>
      {orders.map((o) => (
        <Link key={o.id} href={`/order/${o.orderNumber}`} className="card block p-5 hover:shadow-lift">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-medium">{o.orderNumber}</p>
              <p className="text-xs text-ink-muted">{formatDate(o.createdAt)} · {o.items.length} items · {o.paymentMethodName}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-ink/5 px-2.5 py-1 text-2xs">{ORDER_STATUS_META[o.status as OrderStatus].label}</span>
              <span className="rounded-full bg-ink/5 px-2.5 py-1 text-2xs">{PAYMENT_STATUS_META[o.paymentStatus as PaymentStatus].label}</span>
              <span className="font-semibold">{formatPrice(o.total)}</span>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
