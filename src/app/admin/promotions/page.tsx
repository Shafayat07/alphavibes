import { prisma } from "@/lib/prisma";
import { AdminHeader, AdminCard, Badge } from "@/components/admin/ui";
import { savePromotion } from "@/app/admin/_actions/config";
import { PROMO_TYPES, PROMO_SCOPES } from "@/lib/constants";
import { formatPrice, formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminPromotions() {
  const promos = await prisma.promotion.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div>
      <AdminHeader title="Promotions & Coupons" subtitle="Discounts, coupons and campaigns — toggled without code." />

      <div className="mb-6 space-y-3">
        {promos.map((p) => (
          <AdminCard key={p.id}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium">{p.name}</span>
                  {p.code && <span className="rounded bg-ink/5 px-2 py-0.5 font-mono text-xs">{p.code}</span>}
                  <Badge label={p.isActive ? "Active" : "Inactive"} tone={p.isActive ? "green" : "red"} />
                  {p.isAutomatic && <Badge label="Automatic" tone="amber" />}
                </div>
                <p className="mt-1 text-xs text-ink-muted">
                  {p.type} {p.type === "PERCENT" ? `${p.value}%` : p.type === "FIXED" ? formatPrice(p.value) : ""} · scope {p.scope}
                  {p.minOrder ? ` · min ${formatPrice(p.minOrder)}` : ""}
                  {p.usageLimit ? ` · used ${p.usedCount}/${p.usageLimit}` : ` · used ${p.usedCount}`}
                </p>
              </div>
            </div>
          </AdminCard>
        ))}
      </div>

      <AdminCard>
        <h2 className="mb-4 font-display text-lg">Create promotion / coupon</h2>
        <form action={savePromotion} className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="label">Name</label>
            <input name="name" className="input" required placeholder="e.g. Eid Special" />
          </div>
          <div>
            <label className="label">Coupon code (blank = automatic)</label>
            <input name="code" className="input" placeholder="EID20" />
          </div>
          <div>
            <label className="label">Type</label>
            <select name="type" className="input">{PROMO_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</select>
          </div>
          <div>
            <label className="label">Value (% or ৳)</label>
            <input name="value" type="number" className="input" />
          </div>
          <div>
            <label className="label">Scope</label>
            <select name="scope" className="input">{PROMO_SCOPES.map((s) => <option key={s} value={s}>{s}</option>)}</select>
          </div>
          <div>
            <label className="label">Scope IDs (comma-sep, for product/category/brand)</label>
            <input name="scopeIds" className="input" placeholder="Leave blank for ALL" />
          </div>
          <div><label className="label">Min order (৳)</label><input name="minOrder" type="number" className="input" /></div>
          <div><label className="label">Max discount (৳)</label><input name="maxDiscount" type="number" className="input" /></div>
          <div><label className="label">Buy qty (BXGY)</label><input name="buyQty" type="number" className="input" /></div>
          <div><label className="label">Get qty (BXGY)</label><input name="getQty" type="number" className="input" /></div>
          <div><label className="label">Usage limit</label><input name="usageLimit" type="number" className="input" placeholder="Unlimited" /></div>
          <div><label className="label">Per-customer limit</label><input name="perCustomerLimit" type="number" className="input" placeholder="Unlimited" /></div>
          <div className="flex items-center gap-4 sm:col-span-3">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isActive" defaultChecked className="h-4 w-4 accent-cognac-500" /> Active</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isAutomatic" className="h-4 w-4 accent-cognac-500" /> Apply automatically (no code)</label>
            <button type="submit" className="btn-primary ml-auto">Create</button>
          </div>
        </form>
      </AdminCard>
    </div>
  );
}
