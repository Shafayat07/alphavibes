import { prisma } from "@/lib/prisma";
import { parseJsonArray, formatPrice } from "@/lib/utils";
import { AdminHeader, AdminCard } from "@/components/admin/ui";
import { saveShippingRate, saveShippingZone } from "@/app/admin/_actions/config";
import { DIVISIONS } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function AdminShipping() {
  const zones = await prisma.shippingZone.findMany({ orderBy: { sortOrder: "asc" }, include: { rates: { orderBy: { method: "asc" } } } });

  return (
    <div>
      <AdminHeader title="Shipping" subtitle="Delivery zones and charges." />

      <div className="space-y-6">
        {zones.map((zone) => (
          <AdminCard key={zone.id}>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg">{zone.name} {zone.isDefault && <span className="text-2xs text-cognac-600">(default)</span>}</h2>
                <p className="text-xs text-ink-muted">
                  {parseJsonArray(zone.divisions).length ? `Divisions: ${parseJsonArray(zone.divisions).join(", ")}` : "Fallback zone"}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {zone.rates.map((r) => (
                <form key={r.id} action={saveShippingRate} className="grid items-end gap-2 rounded-xl border border-ink/10 p-3 sm:grid-cols-6">
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="zoneId" value={zone.id} />
                  <div className="sm:col-span-2">
                    <label className="label">{r.method === "express" ? "Express" : "Standard"} label</label>
                    <input name="label" defaultValue={r.label} className="input py-1.5 text-sm" />
                    <input type="hidden" name="method" value={r.method} />
                  </div>
                  <div><label className="label">Fee</label><input name="fee" type="number" defaultValue={r.fee} className="input py-1.5 text-sm" /></div>
                  <div><label className="label">COD fee</label><input name="codFee" type="number" defaultValue={r.codFee} className="input py-1.5 text-sm" /></div>
                  <div><label className="label">Free over</label><input name="freeThreshold" type="number" defaultValue={r.freeThreshold ?? ""} placeholder="—" className="input py-1.5 text-sm" /></div>
                  <div className="flex gap-1">
                    <input name="etaMin" type="number" defaultValue={r.etaMin ?? ""} placeholder="min" className="input py-1.5 text-sm" />
                    <input name="etaMax" type="number" defaultValue={r.etaMax ?? ""} placeholder="max" className="input py-1.5 text-sm" />
                  </div>
                  <input type="hidden" name="isActive" value="on" />
                  <button type="submit" className="btn-primary py-1.5 text-sm sm:col-span-6">Save {r.method} rate</button>
                </form>
              ))}
            </div>
          </AdminCard>
        ))}
      </div>

      <AdminCard className="mt-6">
        <h2 className="mb-4 font-display text-lg">Add a zone</h2>
        <form action={saveShippingZone} className="grid gap-3 sm:grid-cols-2">
          <input name="name" placeholder="Zone name (e.g. Chattogram)" className="input" required />
          <input name="divisions" placeholder={`Divisions, comma-sep (e.g. ${DIVISIONS[1]})`} className="input" />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isDefault" className="h-4 w-4 accent-cognac-500" /> Use as default fallback zone</label>
          <button type="submit" className="btn-primary">Create zone</button>
        </form>
        <p className="mt-2 text-2xs text-ink-muted">After creating a zone, add its rates from the zone card (reload to see it).</p>
      </AdminCard>
    </div>
  );
}
