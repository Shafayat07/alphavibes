import { prisma } from "@/lib/prisma";
import { parseJsonArray } from "@/lib/utils";
import { AdminHeader, AdminCard, Badge } from "@/components/admin/ui";
import { savePaymentMethod } from "@/app/admin/_actions/payments";
import { DIVISIONS } from "@/lib/constants";

export const dynamic = "force-dynamic";

function F({ label, name, value, type = "text", placeholder }: { label: string; name: string; value?: string | number | null; type?: string; placeholder?: string }) {
  return (
    <div>
      <label className="label">{label}</label>
      <input name={name} type={type} defaultValue={value ?? ""} placeholder={placeholder} className="input" />
    </div>
  );
}

export default async function AdminPayments() {
  const methods = await prisma.paymentMethod.findMany({ orderBy: { sortOrder: "asc" } });

  return (
    <div>
      <AdminHeader title="Payment Methods" subtitle="Enable, disable and configure every payment option. Nothing is hard-coded." />

      <div className="space-y-4">
        {methods.map((m) => (
          <details key={m.id} className="group rounded-2xl border border-ink/10 bg-paper-card">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5">
              <div className="flex items-center gap-3">
                <span className="font-medium">{m.name}</span>
                <span className="text-xs text-ink-muted">{m.code}</span>
                {m.isCOD && <Badge label="COD" tone="amber" />}
              </div>
              <Badge label={m.isEnabled ? "Enabled" : "Disabled"} tone={m.isEnabled ? "green" : "red"} />
            </summary>
            <form action={savePaymentMethod} className="border-t border-ink/10 p-5">
              <input type="hidden" name="id" value={m.id} />
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <F label="Display name" name="name" value={m.name} />
                <F label="Code" name="code" value={m.code} />
                <F label="Sort order" name="sortOrder" value={m.sortOrder} type="number" />
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="label">Description</label>
                  <input name="description" defaultValue={m.description ?? ""} className="input" />
                </div>
                <F label="Min order (৳)" name="minOrder" value={m.minOrder} type="number" placeholder="No minimum" />
                <F label="Max order (৳)" name="maxOrder" value={m.maxOrder} type="number" placeholder="No maximum" />
                <F label="Prepayment %" name="prepayPct" value={m.prepayPct} type="number" placeholder="0" />
                <F label="Extra fee (৳)" name="extraFee" value={m.extraFee} type="number" />
                <F label="Extra fee %" name="extraFeePct" value={m.extraFeePct} type="number" />
                <F label="Discount (৳)" name="discount" value={m.discount} type="number" />
                <F label="Discount %" name="discountPct" value={m.discountPct} type="number" />
                <F label="Allowed divisions (comma-sep)" name="allowedDivisions" value={parseJsonArray(m.allowedDivisions).join(", ")} placeholder={`All — e.g. ${DIVISIONS[0]}, ${DIVISIONS[1]}`} />
                <F label="Allowed customer types" name="allowedCustomerTypes" value={parseJsonArray(m.allowedCustomerTypes).join(", ")} placeholder="All — e.g. regular, vip" />
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="label">Payment instructions (shown at checkout)</label>
                  <textarea name="instructions" defaultValue={m.instructions ?? ""} className="input min-h-[70px]" />
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isEnabled" defaultChecked={m.isEnabled} className="h-4 w-4 accent-cognac-500" /> Enabled</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isCOD" defaultChecked={m.isCOD} className="h-4 w-4 accent-cognac-500" /> Cash on Delivery</label>
                <button type="submit" className="btn-primary ml-auto">Save method</button>
              </div>
              <p className="mt-2 text-2xs text-ink-muted">
                Tip: set a COD max of ৳5,000, restrict to certain divisions, or leave a product's COD off via the product's “online payment only” flag.
              </p>
            </form>
          </details>
        ))}
      </div>

      {/* add new */}
      <AdminCard className="mt-6">
        <h2 className="mb-4 font-display text-lg">Add a payment method</h2>
        <form action={savePaymentMethod} className="grid gap-4 sm:grid-cols-3">
          <F label="Display name" name="name" placeholder="e.g. Rocket" />
          <F label="Code" name="code" placeholder="rocket" />
          <F label="Sort order" name="sortOrder" type="number" />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isEnabled" defaultChecked className="h-4 w-4 accent-cognac-500" /> Enabled</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isCOD" className="h-4 w-4 accent-cognac-500" /> Cash on Delivery</label>
          <button type="submit" className="btn-primary">Create method</button>
        </form>
      </AdminCard>
    </div>
  );
}
