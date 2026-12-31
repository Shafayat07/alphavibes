import Link from "next/link";
import { getSettings, countingStatuses } from "@/lib/settings";
import { getOrderCapacity } from "@/lib/order-limits";
import { prisma } from "@/lib/prisma";
import { AdminHeader, StatCard, AdminCard } from "@/components/admin/ui";
import { PauseButton } from "@/components/admin/PauseButton";
import { saveStoreSettings } from "@/app/admin/_actions/settings";
import { ORDER_STATUSES } from "@/lib/constants";
import { CheckCircle2, XCircle } from "lucide-react";

export const dynamic = "force-dynamic";

function Field({ label, name, value, placeholder, hint }: { label: string; name: string; value: number | null; placeholder?: string; hint?: string }) {
  return (
    <div>
      <label className="label">{label}</label>
      <input name={name} type="number" defaultValue={value ?? ""} placeholder={placeholder || "No limit"} className="input" />
      {hint && <p className="mt-1 text-2xs text-ink-muted">{hint}</p>}
    </div>
  );
}

function Toggle({ label, name, checked, hint }: { label: string; name: string; checked: boolean; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-ink/10 p-3">
      <div>
        <span className="text-sm font-medium">{label}</span>
        {hint && <p className="text-2xs text-ink-muted">{hint}</p>}
      </div>
      <input type="checkbox" name={name} defaultChecked={checked} className="mt-0.5 h-5 w-5 accent-cognac-500" />
    </label>
  );
}

export default async function OrderControlPage() {
  const [settings, capacity, methods] = await Promise.all([
    getSettings(),
    getOrderCapacity(),
    prisma.paymentMethod.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  const counting = countingStatuses(settings);

  return (
    <div>
      <AdminHeader
        title="Order Control"
        subtitle="Control exactly how many orders you accept, and under what conditions."
        action={<PauseButton paused={settings.ordersPaused} />}
      />

      {/* live snapshot */}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Store status" value={capacity.open ? "OPEN" : "CLOSED"} tone={capacity.open ? "green" : "red"} />
        <StatCard label="Today's orders" value={`${capacity.dailyUsed} / ${capacity.dailyLimit ?? "∞"}`} />
        <StatCard label="Orders remaining" value={capacity.dailyRemaining ?? "∞"} tone="amber" />
        <StatCard label="Hourly" value={`${capacity.hourlyUsed} / ${capacity.hourlyLimit ?? "∞"}`} />
      </div>

      <form action={saveStoreSettings} className="space-y-6">
        {/* master switches */}
        <AdminCard>
          <h2 className="mb-4 font-display text-lg">Store status</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Toggle label="Store open" name="storeOpen" checked={settings.storeOpen} hint="Master switch for the storefront" />
            <Toggle label="Accept orders" name="acceptOrders" checked={settings.acceptOrders} hint="Allow checkout" />
            <Toggle label="Guest checkout" name="guestCheckout" checked={settings.guestCheckout} />
            <Toggle label="Maintenance mode" name="maintenanceMode" checked={settings.maintenanceMode} hint="Show maintenance page" />
            <Toggle label="Auto-reopen next day" name="autoReopenNextDay" checked={settings.autoReopenNextDay} hint="Daily limit resets each day" />
          </div>
        </AdminCard>

        {/* order limits */}
        <AdminCard>
          <h2 className="mb-4 font-display text-lg">Order limits</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Max orders per day" name="maxOrdersPerDay" value={settings.maxOrdersPerDay} hint="Checkout stops when reached" />
            <Field label="Max orders per hour" name="maxOrdersPerHour" value={settings.maxOrdersPerHour} />
            <Field label="Max pending orders" name="maxPendingOrders" value={settings.maxPendingOrders} />
            <Field label="Max items per order" name="maxQtyPerOrder" value={settings.maxQtyPerOrder} />
            <Field label="Max products per order" name="maxProductsPerOrder" value={settings.maxProductsPerOrder} />
            <Field label="Max qty per product" name="maxQtyPerProduct" value={settings.maxQtyPerProduct} />
            <Field label="Max qty per variant" name="maxQtyPerVariant" value={settings.maxQtyPerVariant} />
            <Field label="Min order value (৳)" name="minOrderValue" value={settings.minOrderValue} />
            <Field label="Max order value (৳)" name="maxOrderValue" value={settings.maxOrderValue} />
          </div>
        </AdminCard>

        {/* counting statuses */}
        <AdminCard>
          <h2 className="mb-1 font-display text-lg">Which statuses count toward the limit?</h2>
          <p className="mb-4 text-sm text-ink-muted">Cancelled, failed and returned orders are usually excluded so they don't use up your daily quota.</p>
          <div className="flex flex-wrap gap-2">
            {ORDER_STATUSES.map((s) => (
              <label key={s} className="flex cursor-pointer items-center gap-2 rounded-full border border-ink/15 px-3 py-1.5 text-sm">
                <input type="checkbox" name="countingStatuses" value={s} defaultChecked={counting.includes(s)} className="accent-cognac-500" />
                {s}
              </label>
            ))}
          </div>
        </AdminCard>

        {/* payment & delivery master switches */}
        <AdminCard>
          <h2 className="mb-4 font-display text-lg">Payment & delivery</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Toggle label="Cash on Delivery" name="codEnabled" checked={settings.codEnabled} />
            <Toggle label="Online payment" name="onlinePaymentEnabled" checked={settings.onlinePaymentEnabled} />
            <Toggle label="Delivery" name="deliveryEnabled" checked={settings.deliveryEnabled} />
            <Toggle label="Express delivery" name="expressEnabled" checked={settings.expressEnabled} />
          </div>
          <p className="mt-3 text-xs text-ink-muted">
            Fine-tune each method under <Link href="/admin/payments" className="text-cognac-600 hover:underline">Payment Methods</Link>.
          </p>
        </AdminCard>

        {/* messages */}
        <AdminCard>
          <h2 className="mb-4 font-display text-lg">Customer messages</h2>
          <div className="grid gap-4">
            <div>
              <label className="label">Limit-reached message</label>
              <input name="limitReachedMessage" defaultValue={settings.limitReachedMessage} className="input" />
            </div>
            <div>
              <label className="label">Paused message</label>
              <input name="pausedMessage" defaultValue={settings.pausedMessage} className="input" />
            </div>
            <div>
              <label className="label">Out-of-stock behavior</label>
              <select name="outOfStockBehavior" defaultValue={settings.outOfStockBehavior} className="input">
                <option value="show_disabled">Show as disabled (recommended)</option>
                <option value="hide">Hide out-of-stock sizes</option>
                <option value="notify">Show "Notify me"</option>
              </select>
            </div>
            <Field label="Free shipping over (৳)" name="freeShippingThreshold" value={settings.freeShippingThreshold} hint="Orders above this get free standard shipping" />
          </div>
        </AdminCard>

        {/* hidden fields to preserve other settings not on this form */}
        <input type="hidden" name="ordersPaused" value={settings.ordersPaused ? "on" : ""} />

        {/* payment methods quick view */}
        <AdminCard>
          <h2 className="mb-4 font-display text-lg">Payment methods</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {methods.map((m) => (
              <div key={m.id} className="flex items-center gap-2 text-sm">
                {m.isEnabled ? <CheckCircle2 className="h-4 w-4 text-sage-700" /> : <XCircle className="h-4 w-4 text-ink/30" />}
                <span className={m.isEnabled ? "" : "text-ink-muted line-through"}>{m.name}</span>
              </div>
            ))}
          </div>
        </AdminCard>

        <div className="sticky bottom-4 flex justify-end">
          <button type="submit" className="btn-primary shadow-lift">Save all settings</button>
        </div>
      </form>
    </div>
  );
}
