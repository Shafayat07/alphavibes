"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, X } from "lucide-react";
import { DIVISIONS, DISTRICTS } from "@/lib/constants";

type Address = {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  division: string;
  district: string;
  area: string;
  address: string;
  isDefault: boolean;
};

export function AddressManager({ addresses }: { addresses: Address[] }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ label: "Home", fullName: "", phone: "", division: "", district: "", area: "", address: "", isDefault: false });
  const set = (k: string, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/account/address", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if ((await res.json()).ok) {
      setAdding(false);
      setForm({ label: "Home", fullName: "", phone: "", division: "", district: "", area: "", address: "", isDefault: false });
      router.refresh();
    }
  };

  const del = async (id: string) => {
    await fetch(`/api/account/address?id=${id}`, { method: "DELETE" });
    router.refresh();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg">Saved addresses</h2>
        {!adding && (
          <button onClick={() => setAdding(true)} className="btn-outline py-2 text-sm">
            <Plus className="h-4 w-4" /> Add address
          </button>
        )}
      </div>

      {adding && (
        <form onSubmit={save} className="card space-y-3 p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-medium">New address</h3>
            <button type="button" onClick={() => setAdding(false)} aria-label="Cancel"><X className="h-4 w-4" /></button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input className="input" placeholder="Full name" required value={form.fullName} onChange={(e) => set("fullName", e.target.value)} />
            <input className="input" placeholder="Phone" required value={form.phone} onChange={(e) => set("phone", e.target.value)} />
            <select className="input" required value={form.division} onChange={(e) => { set("division", e.target.value); set("district", ""); }}>
              <option value="">Division</option>
              {DIVISIONS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <select className="input" required value={form.district} onChange={(e) => set("district", e.target.value)} disabled={!form.division}>
              <option value="">District</option>
              {(DISTRICTS[form.division] || []).map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <input className="input" placeholder="Area" required value={form.area} onChange={(e) => set("area", e.target.value)} />
            <input className="input" placeholder="Full address" required value={form.address} onChange={(e) => set("address", e.target.value)} />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isDefault} onChange={(e) => set("isDefault", e.target.checked)} className="accent-cognac-500" /> Set as default
          </label>
          <button type="submit" className="btn-primary">Save address</button>
        </form>
      )}

      {addresses.length === 0 && !adding ? (
        <p className="rounded-xl border border-dashed border-ink/20 p-8 text-center text-ink-muted">No saved addresses yet.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {addresses.map((a) => (
            <div key={a.id} className="card p-5">
              <div className="flex items-start justify-between">
                <span className="rounded-full bg-ink/5 px-2 py-0.5 text-2xs">{a.label}{a.isDefault && " · Default"}</span>
                <button onClick={() => del(a.id)} aria-label="Delete" className="text-ink-muted hover:text-sale"><Trash2 className="h-4 w-4" /></button>
              </div>
              <p className="mt-2 font-medium">{a.fullName}</p>
              <p className="text-sm text-ink-muted">{a.phone}</p>
              <p className="mt-1 text-sm text-ink-soft">{a.address}, {a.area}, {a.district}, {a.division}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
