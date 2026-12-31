"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { changeOrderStatus, changePaymentStatus } from "@/app/admin/_actions/orders";
import { ORDER_STATUSES, PAYMENT_STATUSES } from "@/lib/constants";

export function OrderStatusControl({
  orderId,
  status,
  paymentStatus,
}: {
  orderId: string;
  status: string;
  paymentStatus: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [orderStatus, setOrderStatus] = useState(status);
  const [payStatus, setPayStatus] = useState(paymentStatus);
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const applyOrder = () =>
    start(async () => {
      const res = await changeOrderStatus(orderId, orderStatus, note || undefined);
      setMsg(res.ok ? "Order status updated." : res.error || "Failed");
      setNote("");
      router.refresh();
    });

  const applyPayment = () =>
    start(async () => {
      const res = await changePaymentStatus(orderId, payStatus, note || undefined);
      setMsg(res.ok ? "Payment status updated." : res.error || "Failed");
      router.refresh();
    });

  return (
    <div className="space-y-4">
      <div>
        <label className="label">Order status</label>
        <div className="flex gap-2">
          <select value={orderStatus} onChange={(e) => setOrderStatus(e.target.value)} className="input">
            {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <button onClick={applyOrder} disabled={pending || orderStatus === status} className="btn-primary shrink-0 px-4">Update</button>
        </div>
        <p className="mt-1 text-2xs text-ink-muted">Cancelling / returning restores stock automatically.</p>
      </div>

      <div>
        <label className="label">Payment status</label>
        <div className="flex gap-2">
          <select value={payStatus} onChange={(e) => setPayStatus(e.target.value)} className="input">
            {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <button onClick={applyPayment} disabled={pending || payStatus === paymentStatus} className="btn-outline shrink-0 px-4">Update</button>
        </div>
      </div>

      <div>
        <label className="label">Note (optional)</label>
        <input value={note} onChange={(e) => setNote(e.target.value)} className="input" placeholder="Add a note to the timeline" />
      </div>

      {msg && <p className="text-sm text-sage-700">{msg}</p>}
    </div>
  );
}
