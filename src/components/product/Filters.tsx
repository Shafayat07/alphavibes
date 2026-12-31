"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useState, useTransition } from "react";
import { SlidersHorizontal, X, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { useScrollLock } from "@/lib/use-scroll-lock";

type Facets = {
  brands: { name: string; slug: string }[];
  colors: { id: string; name: string; hex: string }[];
  sizes: { id: string; label: string }[];
};

const SORTS = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "best_selling", label: "Best selling" },
];

export function SortSelect() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const current = params.get("sort") || "featured";

  const change = (v: string) => {
    const p = new URLSearchParams(params.toString());
    if (v === "featured") p.delete("sort");
    else p.set("sort", v);
    p.delete("page");
    router.push(`${pathname}?${p.toString()}`);
  };

  return (
    <select value={current} onChange={(e) => change(e.target.value)} className="input w-auto py-2 text-sm">
      {SORTS.map((s) => (
        <option key={s.value} value={s.value}>
          {s.label}
        </option>
      ))}
    </select>
  );
}

function toggleParam(params: URLSearchParams, key: string, value: string) {
  const values = params.getAll(key);
  params.delete(key);
  if (values.includes(value)) values.filter((v) => v !== value).forEach((v) => params.append(key, v));
  else [...values, value].forEach((v) => params.append(key, v));
  params.delete("page");
}

function FilterSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-ink/10 py-5">
      <h4 className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink">{title}</h4>
      {children}
    </div>
  );
}

function FiltersBody({ facets, onNavigate }: { facets: Facets; onNavigate?: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [, startTransition] = useTransition();

  const push = (p: URLSearchParams) => {
    startTransition(() => router.push(`${pathname}?${p.toString()}`));
    onNavigate?.();
  };

  const toggle = (key: string, value: string) => {
    const p = new URLSearchParams(params.toString());
    toggleParam(p, key, value);
    push(p);
  };

  const setSingle = (key: string, value: string | null) => {
    const p = new URLSearchParams(params.toString());
    if (value == null) p.delete(key);
    else p.set(key, value);
    p.delete("page");
    push(p);
  };

  const selectedBrands = params.getAll("brand");
  const selectedColors = params.getAll("color");
  const selectedSizes = params.getAll("size");

  return (
    <div>
      <FilterSection title="Availability">
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={params.get("inStock") === "1"}
            onChange={(e) => setSingle("inStock", e.target.checked ? "1" : null)}
            className="accent-cognac-500"
          />
          In stock only
        </label>
        <label className="mt-2 flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={params.get("onSale") === "1"}
            onChange={(e) => setSingle("onSale", e.target.checked ? "1" : null)}
            className="accent-cognac-500"
          />
          On sale
        </label>
      </FilterSection>

      <FilterSection title="Price">
        <div className="flex items-center gap-2">
          <input
            type="number"
            placeholder="Min"
            defaultValue={params.get("minPrice") || ""}
            onBlur={(e) => setSingle("minPrice", e.target.value || null)}
            className="input py-2 text-sm"
          />
          <span className="text-ink-muted">–</span>
          <input
            type="number"
            placeholder="Max"
            defaultValue={params.get("maxPrice") || ""}
            onBlur={(e) => setSingle("maxPrice", e.target.value || null)}
            className="input py-2 text-sm"
          />
        </div>
      </FilterSection>

      <FilterSection title="Discount">
        <div className="flex flex-wrap gap-2">
          {[10, 20, 30, 50].map((d) => (
            <button
              key={d}
              onClick={() => setSingle("minDiscount", params.get("minDiscount") === String(d) ? null : String(d))}
              className={cn(
                "rounded-full border px-3 py-1 text-xs",
                params.get("minDiscount") === String(d) ? "border-cognac-500 bg-cognac-50 text-cognac-700" : "border-ink/15"
              )}
            >
              {d}%+ off
            </button>
          ))}
        </div>
      </FilterSection>

      {facets.brands.length > 0 && (
        <FilterSection title="Brand">
          <div className="space-y-2">
            {facets.brands.map((b) => (
              <label key={b.slug} className="flex cursor-pointer items-center gap-2 text-sm">
                <input type="checkbox" checked={selectedBrands.includes(b.slug)} onChange={() => toggle("brand", b.slug)} className="accent-cognac-500" />
                {b.name}
              </label>
            ))}
          </div>
        </FilterSection>
      )}

      <FilterSection title="Colour">
        <div className="flex flex-wrap gap-2">
          {facets.colors.map((c) => {
            const active = selectedColors.includes(c.id);
            return (
              <button
                key={c.id}
                onClick={() => toggle("color", c.id)}
                title={c.name}
                className={cn("grid h-8 w-8 place-items-center rounded-full border-2", active ? "border-cognac-500" : "border-ink/15")}
                style={{ backgroundColor: c.hex }}
              >
                {active && <Check className="h-3.5 w-3.5 text-white mix-blend-difference" />}
              </button>
            );
          })}
        </div>
      </FilterSection>

      <FilterSection title="Size">
        <div className="flex flex-wrap gap-2">
          {facets.sizes.map((s) => {
            const active = selectedSizes.includes(s.id);
            return (
              <button
                key={s.id}
                onClick={() => toggle("size", s.id)}
                className={cn(
                  "min-w-[42px] rounded-lg border px-2 py-1.5 text-sm",
                  active ? "border-cognac-500 bg-cognac-50 text-cognac-700" : "border-ink/15"
                )}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      </FilterSection>

      <button onClick={() => push(new URLSearchParams())} className="mt-4 text-sm text-cognac-600 hover:underline">
        Clear all filters
      </button>
    </div>
  );
}

export function Filters({ facets }: { facets: Facets }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  useScrollLock(mobileOpen);

  return (
    <>
      {/* desktop */}
      <aside className="hidden w-60 shrink-0 lg:block">
        <FiltersBody facets={facets} />
      </aside>

      {/* mobile trigger */}
      <button onClick={() => setMobileOpen(true)} className="btn-outline py-2 lg:hidden">
        <SlidersHorizontal className="h-4 w-4" /> Filters
      </button>

      {/* mobile drawer */}
      <div
        className={cn("fixed inset-0 z-50 bg-ink/40 backdrop-blur-sm transition-opacity lg:hidden", mobileOpen ? "opacity-100" : "pointer-events-none opacity-0")}
        onClick={() => setMobileOpen(false)}
      />
      <aside
        className={cn(
          "fixed bottom-0 left-0 z-50 flex max-h-[85vh] w-full flex-col rounded-t-3xl bg-paper shadow-lift transition-transform duration-300 lg:hidden",
          mobileOpen ? "translate-y-0" : "translate-y-full"
        )}
      >
        <div className="flex items-center justify-between border-b border-ink/10 px-5 py-4">
          <h3 className="font-display text-lg">Filters</h3>
          <button onClick={() => setMobileOpen(false)} aria-label="Close" className="rounded-full p-1 hover:bg-ink/5">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="thin-scroll overflow-y-auto px-5">
          <FiltersBody facets={facets} onNavigate={() => setMobileOpen(false)} />
        </div>
        <div className="border-t border-ink/10 p-4">
          <button onClick={() => setMobileOpen(false)} className="btn-primary w-full">
            Show results
          </button>
        </div>
      </aside>
    </>
  );
}
