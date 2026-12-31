import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { formatPrice, formatDateTime } from "@/lib/utils";
import { AdminHeader, AdminCard, Badge } from "@/components/admin/ui";
import { OrderStatusControl } from "@/components/admin/OrderStatusControl";
import { ORDER_STATUS_META, PAYMENT_STATUS_META, type OrderStatus, type PaymentStatus } from "@/lib/constants";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminOrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: { include: { product: { include: { images: { take: 1, orderBy: { sortOrder: "asc" } } } } } },
      history: { orderBy: { createdAt: "desc" } },
      user: { select: { name: true, email: true } },
    },
  });
  if (!order) notFound();

  return (
    <div>
      <Link href="/admin/orders" className="mb-4 inline-flex items-center gap-1 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Back to orders
      </Link>
      <AdminHeader
        title={order.orderNumber}
        subtitle={`Placed ${formatDateTime(order.createdAt)}`}
        action={
          <div className="flex gap-2">
            <Badge label={ORDER_STATUS_META[order.status as OrderStatus].label} tone={ORDER_STATUS_META[order.status as OrderStatus].tone} />
            <Badge label={PAYMENT_STATUS_META[order.paymentStatus as PaymentStatus].label} tone={PAYMENT_STATUS_META[order.paymentStatus as PaymentStatus].tone} />
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {/* items */}
          <AdminCard>
            <h2 className="mb-4 font-display text-lg">Items</h2>
            <div className="divide-y divide-ink/10">
              {order.items.map((item) => (
                <div key={item.id} className="flex gap-4 py-3">
                  <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-paper-warm">
                    {item.product?.images[0] && <Image src={item.product.images[0].url} alt={item.productName} fill className="object-cover" sizes="56px" />}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">{item.productName}</p>
                    <p className="text-xs text-ink-muted">{item.colorName} · Size {item.sizeLabel} · SKU {item.sku}</p>
                    <p className="text-xs text-ink-muted">{formatPrice(item.unitPrice)} × {item.quantity}</p>
                  </div>
                  <span className="font-medium">{formatPrice(item.lineTotal)}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-1 border-t border-ink/10 pt-4 text-sm">
              <Row label="Subtotal" value={formatPrice(order.subtotal)} />
              {order.discountTotal > 0 && <Row label={`Discount${order.couponCode ? ` (${order.couponCode})` : ""}`} value={`−${formatPrice(order.discountTotal)}`} />}
              <Row label="Shipping" value={formatPrice(order.shippingFee)} />
              {order.paymentFee !== 0 && <Row label="Payment fee" value={formatPrice(order.paymentFee)} />}
              <div className="flex justify-between border-t border-ink/10 pt-2 text-base font-semibold">
                <span>Total</span><span>{formatPrice(order.total)}</span>
              </div>
            </div>
          </AdminCard>

          {/* timeline */}
          <AdminCard>
            <h2 className="mb-4 font-display text-lg">Timeline</h2>
            <ol className="space-y-4">
              {order.history.map((h) => (
                <li key={h.id} className="flex gap-3">
                  <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-cognac-500" />
                  <div>
                    <p className="text-sm">
                      <span className="font-medium capitalize">{h.type}</span>: {h.fromStatus ? `${h.fromStatus} → ` : ""}{h.toStatus}
                    </p>
                    {h.note && <p className="text-xs text-ink-muted">{h.note}</p>}
                    <p className="text-2xs text-ink-muted">{formatDateTime(h.createdAt)} · {h.changedBy}</p>
                  </div>
                </li>
              ))}
            </ol>
          </AdminCard>
        </div>

        <div className="space-y-6">
          <AdminCard>
            <h2 className="mb-4 font-display text-lg">Update status</h2>
            <OrderStatusControl orderId={order.id} status={order.status} paymentStatus={order.paymentStatus} />
          </AdminCard>

          <AdminCard>
            <h2 className="mb-3 font-display text-lg">Customer</h2>
            <p className="text-sm font-medium">{order.customerName}</p>
            <p className="text-sm text-ink-muted">{order.customerPhone}</p>
            {order.customerEmail && <p className="text-sm text-ink-muted">{order.customerEmail}</p>}
            {order.user && <p className="mt-1 text-2xs text-ink-muted">Registered: {order.user.email}</p>}
            <h3 className="mb-1 mt-4 text-xs font-semibold uppercase tracking-wide text-ink-muted">Deliver to</h3>
            <p className="text-sm text-ink-soft">{order.address}, {order.area}, {order.district}, {order.division}</p>
            {order.deliveryNotes && <p className="mt-1 text-xs text-ink-muted">Note: {order.deliveryNotes}</p>}
            <h3 className="mb-1 mt-4 text-xs font-semibold uppercase tracking-wide text-ink-muted">Payment</h3>
            <p className="text-sm text-ink-soft">{order.paymentMethodName}</p>
          </AdminCard>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-ink-muted">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
