import Link from "next/link";
import { getSettings } from "@/lib/settings";
import { AdminHeader, AdminCard } from "@/components/admin/ui";
import { saveGeneralSettings } from "@/app/admin/_actions/settings";
import { ArrowRight } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminSettings() {
  const settings = await getSettings();

  return (
    <div>
      <AdminHeader title="Store Settings" subtitle="General store information." />

      <div className="grid gap-6 lg:grid-cols-2">
        <AdminCard>
          <h2 className="mb-4 font-display text-lg">General</h2>
          <form action={saveGeneralSettings} className="space-y-4">
            <div>
              <label className="label">Store name</label>
              <input name="storeName" defaultValue={settings.storeName} className="input" />
            </div>
            <div>
              <label className="label">Currency symbol</label>
              <input name="currency" defaultValue={settings.currency} className="input" />
            </div>
            <div>
              <label className="label">Support phone</label>
              <input name="supportPhone" defaultValue={settings.supportPhone ?? ""} className="input" />
            </div>
            <div>
              <label className="label">Support email</label>
              <input name="supportEmail" defaultValue={settings.supportEmail ?? ""} className="input" />
            </div>
            <button type="submit" className="btn-primary">Save</button>
          </form>
        </AdminCard>

        <div className="space-y-4">
          <AdminCard>
            <h2 className="font-display text-lg">Order control</h2>
            <p className="mt-1 text-sm text-ink-muted">Daily/hourly limits, store open/close, pause, quantity caps and out-of-stock behavior.</p>
            <Link href="/admin/order-control" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-cognac-600 hover:underline">
              Open Order Control <ArrowRight className="h-4 w-4" />
            </Link>
          </AdminCard>
          <AdminCard>
            <h2 className="font-display text-lg">Payments</h2>
            <p className="mt-1 text-sm text-ink-muted">Enable/disable methods, set COD limits, fees and availability rules.</p>
            <Link href="/admin/payments" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-cognac-600 hover:underline">
              Open Payment Methods <ArrowRight className="h-4 w-4" />
            </Link>
          </AdminCard>
          <AdminCard>
            <h2 className="font-display text-lg">Shipping</h2>
            <p className="mt-1 text-sm text-ink-muted">Delivery zones, standard & express rates, COD fees and free-shipping thresholds.</p>
            <Link href="/admin/shipping" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-cognac-600 hover:underline">
              Open Shipping <ArrowRight className="h-4 w-4" />
            </Link>
          </AdminCard>
        </div>
      </div>
    </div>
  );
}
