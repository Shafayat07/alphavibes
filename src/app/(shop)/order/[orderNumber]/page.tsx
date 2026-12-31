import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { CheckCircle2, Package, Truck, Home, Clock } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatPrice, formatDateTime } from "@/lib/utils";
import { ORDER_STATUS_META, PAYMENT_STATUS_META, type OrderStatus, type PaymentStatus } from "@/lib/constants";

export const dynamic = "force-dynamic";

const TIMELINE: { status: OrderStatus; icon: typeof Clock; label: string }[] = [
  { status: "PENDING", icon: Clock, label: "অর্ডার হয়েছে" },
  { status: "CONFIRMED", icon: CheckCircle2, label: "নিশ্চিত হয়েছে" },
  { status: "PROCESSING", icon: Package, label: "প্রস্তুত হচ্ছে" },
  { status: "SHIPPED", icon: Truck, label: "পাঠানো হয়েছে" },
  { status: "DELIVERED", icon: Home, label: "ডেলিভারি হয়েছে" },
];

export default async function OrderPage({ params }: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await params;
  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: {
      items: { include: { product: { include: { images: { take: 1, orderBy: { sortOrder: "asc" } } } } } },
      history: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!order) notFound();

  const statusMeta = ORDER_STATUS_META[order.status as OrderStatus];
  const payMeta = PAYMENT_STATUS_META[order.paymentStatus as PaymentStatus];
  const cancelled = ["CANCELLED", "RETURNED", "FAILED"].includes(order.status);
  const currentStep = TIMELINE.findIndex((t) => t.status === order.status);

  return (
    <div className="container-wide max-w-4xl py-12">
      <div className="rounded-2xl border border-sage-300 bg-sage-100/50 p-6 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-sage-700" />
        <h1 className="mt-4 font-display text-2xl font-semibold">আপনার অর্ডারের জন্য ধন্যবাদ!</h1>
        <p className="mt-1 text-ink-soft">
          অর্ডার <span className="font-semibold">{order.orderNumber}</span> · {formatDateTime(order.createdAt)}
        </p>
        <p className="mt-1 text-sm text-ink-muted">শীঘ্রই আপনাকে নিশ্চিতকরণ জানানো হবে।</p>
      </div>

      {/* status */}
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <span className="rounded-full bg-ink px-3 py-1 text-xs font-medium text-paper">{statusMeta.label}</span>
        <span className="rounded-full border border-ink/15 px-3 py-1 text-xs">পেমেন্ট: {payMeta.label}</span>
        <span className="text-sm text-ink-muted">{order.paymentMethodName}</span>
      </div>

      {/* timeline */}
      {!cancelled && (
        <div className="mt-8 flex items-center justify-between">
          {TIMELINE.map((step, i) => {
            const done = i <= currentStep;
            return (
              <div key={step.status} className="flex flex-1 flex-col items-center text-center">
                <div className="flex w-full items-center">
                  <div className={`h-0.5 flex-1 ${i === 0 ? "bg-transparent" : done ? "bg-cognac-500" : "bg-ink/10"}`} />
                  <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${done ? "bg-cognac-500 text-paper" : "bg-ink/10 text-ink-muted"}`}>
                    <step.icon className="h-4 w-4" />
                  </div>
                  <div className={`h-0.5 flex-1 ${i === TIMELINE.length - 1 ? "bg-transparent" : i < currentStep ? "bg-cognac-500" : "bg-ink/10"}`} />
                </div>
                <span className="mt-2 text-2xs text-ink-muted">{step.label}</span>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-10 grid gap-8 md:grid-cols-[1fr_320px]">
        {/* items */}
        <div>
          <h2 className="mb-4 font-display text-lg">পণ্যসমূহ</h2>
          <div className="divide-y divide-ink/10">
            {order.items.map((item) => (
              <div key={item.id} className="flex gap-4 py-4">
                <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-paper-warm">
                  {item.product?.images[0] && <Image src={item.product.images[0].url} alt={item.productName} fill className="object-cover" sizes="64px" />}
                </div>
                <div className="flex-1">
                  <p className="font-medium">{item.productName}</p>
                  <p className="text-sm text-ink-muted">{item.colorName} · সাইজ {item.sizeLabel} · পরিমাণ {item.quantity}</p>
                  <p className="text-xs text-ink-muted">SKU: {item.sku}</p>
                </div>
                <span className="font-medium">{formatPrice(item.lineTotal)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* summary + address */}
        <aside className="space-y-6">
          <div className="card p-5 text-sm">
            <h3 className="mb-3 font-medium">অর্ডারের সারসংক্ষেপ</h3>
            <Row label="সাবটোটাল" value={formatPrice(order.subtotal)} />
            {order.discountTotal > 0 && <Row label="ছাড়" value={`−${formatPrice(order.discountTotal)}`} />}
            <Row label="ডেলিভারি চার্জ" value={order.shippingFee ? formatPrice(order.shippingFee) : "ফ্রি"} />
            {order.paymentFee !== 0 && <Row label="পেমেন্ট ফি" value={formatPrice(order.paymentFee)} />}
            <div className="mt-2 flex justify-between border-t border-ink/10 pt-2 font-semibold">
              <span>সর্বমোট</span>
              <span>{formatPrice(order.total)}</span>
            </div>
          </div>
          <div className="card p-5 text-sm">
            <h3 className="mb-2 font-medium">ডেলিভারি ঠিকানা</h3>
            <p className="text-ink-soft">{order.customerName}</p>
            <p className="text-ink-soft">{order.customerPhone}</p>
            <p className="mt-1 text-ink-muted">{order.address}, {order.area}, {order.district}, {order.division}</p>
          </div>
        </aside>
      </div>

      <div className="mt-10 text-center">
        <Link href="/" className="btn-outline">শপিং চালিয়ে যান</Link>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between py-1">
      <span className="text-ink-muted">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
