"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, AlertCircle, Truck, Tag, Loader2 } from "lucide-react";
import { useCart } from "@/components/store/CartProvider";
import { DIVISIONS, DISTRICTS } from "@/lib/constants";
import { formatPrice, cn } from "@/lib/utils";

type ShippingOption = {
  rateId: string;
  method: string;
  label: string;
  fee: number;
  etaMin: number | null;
  etaMax: number | null;
};
type PaymentMethod = {
  code: string;
  name: string;
  description: string | null;
  isCOD: boolean;
  fee: number;
  discount: number;
  prepayPct: number;
  instructions: string | null;
};
type Quote = {
  ok: boolean;
  errors: string[];
  lines: { name: string; colorName: string; sizeLabel: string; quantity: number; lineTotal: number }[];
  subtotal: number;
  discountTotal: number;
  shippingFee: number;
  paymentFee: number;
  paymentDiscount: number;
  total: number;
  prepaidAmount: number;
  paymentMethodName?: string;
  shippingOptions: ShippingOption[];
  paymentMethods: PaymentMethod[];
  capacity: { open: boolean; reason?: string };
};

// Bangla labels for payment/shipping that come from the DB (code/method stay English).
const PAY_BN: Record<string, string> = {
  cod: "ক্যাশ অন ডেলিভারি",
  bkash: "বিকাশ",
  nagad: "নগদ",
  card: "কার্ড",
  sslcommerz: "অনলাইন পেমেন্ট (SSLCommerz)",
};
const SHIP_BN: Record<string, string> = {
  standard: "স্ট্যান্ডার্ড ডেলিভারি",
  express: "এক্সপ্রেস ডেলিভারি",
};

// Safe UUID: crypto.randomUUID missing in FB/old WebViews (non-secure context) → fallback.
function safeUUID(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  } catch {}
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export function CheckoutForm({
  prefill,
}: {
  prefill: { name: string; phone: string; email: string; division: string; district: string; area: string; address: string };
}) {
  const router = useRouter();
  const { refresh } = useCart();
  const [form, setForm] = useState({
    customerName: prefill.name,
    customerPhone: prefill.phone,
    customerEmail: prefill.email,
    division: prefill.division,
    district: prefill.district,
    area: prefill.area,
    address: prefill.address,
    deliveryNotes: "",
  });
  const [shippingRateId, setShippingRateId] = useState("");
  const [paymentMethodCode, setPaymentMethodCode] = useState("");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const idempotencyKey = useRef(safeUUID());

  const districts = DISTRICTS[form.division] || [];

  const fetchQuote = useCallback(async () => {
    setQuoting(true);
    const res = await fetch("/api/checkout/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        division: form.division,
        district: form.district,
        shippingRateId,
        paymentMethodCode,
        couponCode: appliedCoupon,
      }),
    });
    const data: Quote = await res.json();
    setQuote(data);
    if (data.shippingOptions.length && !data.shippingOptions.some((o) => o.rateId === shippingRateId)) {
      setShippingRateId(data.shippingOptions[0].rateId);
    }
    if (data.paymentMethods.length && !data.paymentMethods.some((m) => m.code === paymentMethodCode)) {
      setPaymentMethodCode(data.paymentMethods[0].code);
    }
    setQuoting(false);
  }, [form.division, form.district, shippingRateId, paymentMethodCode, appliedCoupon]);

  useEffect(() => {
    const t = setTimeout(fetchQuote, 200);
    return () => clearTimeout(t);
  }, [fetchQuote]);

  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const selectedPayment = quote?.paymentMethods.find((m) => m.code === paymentMethodCode);

  const canSubmit =
    quote?.capacity.open &&
    form.customerName.trim().length > 1 &&
    form.customerPhone.trim().length > 5 &&
    form.division &&
    form.district &&
    form.area.trim() &&
    form.address.trim().length > 3 &&
    shippingRateId &&
    paymentMethodCode &&
    !submitting;

  const submit = async () => {
    setSubmitError(null);
    if (!canSubmit) {
      setSubmitError("সব প্রয়োজনীয় তথ্য পূরণ করুন।");
      return;
    }
    setSubmitting(true);
    const res = await fetch("/api/checkout/place", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        shippingRateId,
        paymentMethodCode,
        couponCode: appliedCoupon,
        idempotencyKey: idempotencyKey.current,
      }),
    });
    const data = await res.json();
    if (data.ok) {
      await refresh();
      router.push(`/order/${data.orderNumber}`);
    } else {
      setSubmitting(false);
      setSubmitError((data.errors || ["কিছু একটা সমস্যা হয়েছে।"]).join(" "));
      fetchQuote();
    }
  };

  if (quote && !quote.capacity.open) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-sale/30 bg-sale/5 p-8 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-sale" />
        <h2 className="mt-4 font-display text-xl">অর্ডার নেওয়া এখন বন্ধ আছে</h2>
        <p className="mt-2 text-ink-soft">{quote.capacity.reason}</p>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_400px]">
      {/* left: form */}
      <div className="space-y-8">
        {/* contact */}
        <section>
          <h2 className="mb-4 font-display text-lg">যোগাযোগের তথ্য</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">আপনার নাম *</label>
              <input className="input" value={form.customerName} onChange={(e) => set("customerName", e.target.value)} placeholder="আপনার নাম লিখুন" />
            </div>
            <div>
              <label className="label">মোবাইল নম্বর *</label>
              <input className="input" value={form.customerPhone} onChange={(e) => set("customerPhone", e.target.value)} placeholder="০১XXXXXXXXX" />
            </div>
            <div className="sm:col-span-2">
              <label className="label">ইমেইল (ঐচ্ছিক)</label>
              <input className="input" type="email" value={form.customerEmail} onChange={(e) => set("customerEmail", e.target.value)} placeholder="email@example.com" />
            </div>
          </div>
        </section>

        {/* shipping address */}
        <section>
          <h2 className="mb-4 font-display text-lg">ডেলিভারি ঠিকানা</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">বিভাগ *</label>
              <select className="input" value={form.division} onChange={(e) => { set("division", e.target.value); set("district", ""); }}>
                <option value="">বিভাগ নির্বাচন করুন</option>
                {DIVISIONS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="label">জেলা *</label>
              <select className="input" value={form.district} onChange={(e) => set("district", e.target.value)} disabled={!form.division}>
                <option value="">জেলা নির্বাচন করুন</option>
                {districts.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="label">থানা / উপজেলা *</label>
              <input className="input" value={form.area} onChange={(e) => set("area", e.target.value)} placeholder="থানা / উপজেলা" />
            </div>
            <div className="sm:col-span-2">
              <label className="label">সম্পূর্ণ ঠিকানা *</label>
              <input className="input" value={form.address} onChange={(e) => set("address", e.target.value)} placeholder="বাসা, রোড, এলাকা, ল্যান্ডমার্ক" />
            </div>
            <div className="sm:col-span-2">
              <label className="label">ডেলিভারি নোট (ঐচ্ছিক)</label>
              <textarea className="input min-h-[70px]" value={form.deliveryNotes} onChange={(e) => set("deliveryNotes", e.target.value)} placeholder="ডেলিভারি সম্পর্কিত কোনো নির্দেশনা" />
            </div>
          </div>
        </section>

        {/* shipping method */}
        <section>
          <h2 className="mb-4 font-display text-lg">ডেলিভারি পদ্ধতি</h2>
          {!form.division ? (
            <p className="text-sm text-ink-muted">ডেলিভারি অপশন দেখতে বিভাগ নির্বাচন করুন।</p>
          ) : quote?.shippingOptions.length === 0 ? (
            <p className="text-sm text-sale">এই এলাকার জন্য কোনো ডেলিভারি অপশন নেই।</p>
          ) : (
            <div className="space-y-2">
              {quote?.shippingOptions.map((o) => (
                <label
                  key={o.rateId}
                  className={cn(
                    "flex cursor-pointer items-center justify-between rounded-xl border p-4",
                    shippingRateId === o.rateId ? "border-cognac-500 bg-cognac-50" : "border-ink/15"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <input type="radio" name="shipping" checked={shippingRateId === o.rateId} onChange={() => setShippingRateId(o.rateId)} className="accent-cognac-500" />
                    <div>
                      <p className="text-sm font-medium">{SHIP_BN[o.method] || o.label}</p>
                      {o.etaMin != null && <p className="text-xs text-ink-muted">{o.etaMin === 0 ? "আজ / আগামীকাল" : `${o.etaMin}–${o.etaMax} দিন`}</p>}
                    </div>
                  </div>
                  <span className="text-sm font-medium">{o.fee === 0 ? "ফ্রি" : formatPrice(o.fee)}</span>
                </label>
              ))}
            </div>
          )}
        </section>

        {/* payment */}
        <section>
          <h2 className="mb-4 font-display text-lg">পেমেন্ট পদ্ধতি</h2>
          {quote?.paymentMethods.length === 0 ? (
            <p className="text-sm text-sale">এই অর্ডারের জন্য কোনো পেমেন্ট পদ্ধতি নেই। কার্ট বা ঠিকানা পরিবর্তন করে দেখুন।</p>
          ) : (
            <div className="space-y-2">
              {quote?.paymentMethods.map((m) => (
                <label
                  key={m.code}
                  className={cn(
                    "block cursor-pointer rounded-xl border p-4",
                    paymentMethodCode === m.code ? "border-cognac-500 bg-cognac-50" : "border-ink/15"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <input type="radio" name="payment" checked={paymentMethodCode === m.code} onChange={() => setPaymentMethodCode(m.code)} className="accent-cognac-500" />
                      <div>
                        <p className="text-sm font-medium">{PAY_BN[m.code] || m.name}</p>
                        {m.description && <p className="text-xs text-ink-muted">{m.description}</p>}
                      </div>
                    </div>
                    {m.fee > 0 && <span className="text-xs text-ink-muted">+{formatPrice(m.fee)}</span>}
                    {m.discount > 0 && <span className="text-xs text-sage-700">−{formatPrice(m.discount)}</span>}
                  </div>
                  {paymentMethodCode === m.code && m.instructions && (
                    <p className="mt-3 rounded-lg bg-paper-warm px-3 py-2 text-xs text-ink-soft">{m.instructions}</p>
                  )}
                  {paymentMethodCode === m.code && !m.isCOD && m.prepayPct === 0 && (
                    <p className="mt-2 text-xs text-ink-muted">সম্পূর্ণ পেমেন্ট অনলাইনে।</p>
                  )}
                </label>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* right: summary */}
      <aside className="h-fit lg:sticky lg:top-24">
        <div className="card p-6">
          <h2 className="font-display text-lg">অর্ডারের সারসংক্ষেপ</h2>

          <div className="mt-4 max-h-56 space-y-3 overflow-y-auto">
            {quote?.lines.map((l, i) => (
              <div key={i} className="flex justify-between gap-3 text-sm">
                <span className="text-ink-soft">
                  {l.name} <span className="text-ink-muted">×{l.quantity}</span>
                  <br />
                  <span className="text-xs text-ink-muted">{l.colorName} · {l.sizeLabel}</span>
                </span>
                <span className="font-medium">{formatPrice(l.lineTotal)}</span>
              </div>
            ))}
          </div>

          {/* coupon */}
          <div className="mt-4 flex gap-2 border-t border-ink/10 pt-4">
            <input
              className="input py-2"
              placeholder="কুপন কোড"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
            />
            <button
              className="btn-outline shrink-0 px-4 py-2 text-sm"
              onClick={() => setAppliedCoupon(couponInput.trim().toUpperCase())}
            >
              প্রয়োগ করুন
            </button>
          </div>
          {appliedCoupon && quote && (
            <p className={cn("mt-2 flex items-center gap-1 text-xs", quote.discountTotal > 0 ? "text-sage-700" : "text-sale")}>
              <Tag className="h-3 w-3" />
              {quote.discountTotal > 0 ? `কুপন "${appliedCoupon}" প্রয়োগ হয়েছে` : `কুপন "${appliedCoupon}" বৈধ নয়`}
            </p>
          )}

          <div className="mt-4 space-y-2 border-t border-ink/10 pt-4 text-sm">
            <Row label="সাবটোটাল" value={formatPrice(quote?.subtotal ?? 0)} />
            {(quote?.discountTotal ?? 0) > 0 && <Row label="ডিসকাউন্ট" value={`−${formatPrice(quote!.discountTotal)}`} tone="sage" />}
            <Row label="ডেলিভারি চার্জ" value={quote?.shippingFee ? formatPrice(quote.shippingFee) : form.division ? "ফ্রি" : "—"} />
            {(quote?.paymentFee ?? 0) > 0 && <Row label="পেমেন্ট ফি" value={formatPrice(quote!.paymentFee)} />}
            {(quote?.paymentDiscount ?? 0) > 0 && <Row label="পেমেন্ট ডিসকাউন্ট" value={`−${formatPrice(quote!.paymentDiscount)}`} tone="sage" />}
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-ink/10 pt-4">
            <span className="font-medium">সর্বমোট</span>
            <span className="text-2xl font-semibold">
              {quoting ? <Loader2 className="h-5 w-5 animate-spin" /> : formatPrice(quote?.total ?? 0)}
            </span>
          </div>
          {selectedPayment && !selectedPayment.isCOD && (quote?.prepaidAmount ?? 0) > 0 && (
            <p className="mt-1 text-xs text-ink-muted">এখন পেমেন্ট: {formatPrice(quote!.prepaidAmount)}</p>
          )}
          {selectedPayment?.isCOD && (
            <p className="mt-1 flex items-center gap-1 text-xs text-ink-muted"><Truck className="h-3 w-3" /> পণ্য হাতে পেয়ে পেমেন্ট</p>
          )}

          {quote && quote.errors.length > 0 && (
            <div className="mt-4 rounded-lg bg-sale/5 p-3 text-xs text-sale">
              {quote.errors.map((e, i) => <p key={i}>{e}</p>)}
            </div>
          )}
          {submitError && <p className="mt-3 text-sm text-sale">{submitError}</p>}

          <button onClick={submit} disabled={!canSubmit} className="btn-primary mt-5 w-full">
            {submitting ? <><Loader2 className="h-4 w-4 animate-spin" /> অর্ডার হচ্ছে…</> : <><Lock className="h-4 w-4" /> অর্ডার করুন</>}
          </button>
          <p className="mt-3 text-center text-xs text-ink-muted">
            অর্ডার করার মাধ্যমে আপনি আমাদের শর্তাবলী ও নীতিমালায় সম্মত হচ্ছেন।
          </p>
        </div>
      </aside>
    </div>
  );
}

function Row({ label, value, tone }: { label: string; value: string; tone?: "sage" }) {
  return (
    <div className="flex justify-between">
      <span className="text-ink-muted">{label}</span>
      <span className={cn("font-medium", tone === "sage" && "text-sage-700")}>{value}</span>
    </div>
  );
}
