"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Search, X, TrendingUp, Clock } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { useScrollLock } from "@/lib/use-scroll-lock";

type Results = {
  products: { name: string; slug: string; brand: string | null; price: number; image: string | null }[];
  brands: { name: string; slug: string }[];
  categories: { name: string; slug: string }[];
};

const POPULAR = ["Sneakers", "Boots", "Sale", "Loafers", "Sandals"];
const RECENT_KEY = "kdm_recent_search";

export function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Results | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  useScrollLock(open);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
      try {
        setRecent(JSON.parse(localStorage.getItem(RECENT_KEY) || "[]"));
      } catch {}
    } else {
      setQ("");
      setResults(null);
    }
  }, [open]);

  useEffect(() => {
    if (q.trim().length < 2) {
      setResults(null);
      return;
    }
    const t = setTimeout(async () => {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      setResults(await res.json());
    }, 220);
    return () => clearTimeout(t);
  }, [q]);

  const submit = (term: string) => {
    const t = term.trim();
    if (!t) return;
    const next = [t, ...recent.filter((r) => r !== t)].slice(0, 6);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    onClose();
    router.push(`/search?q=${encodeURIComponent(t)}`);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60]">
      <div className="absolute inset-0 bg-ink/40 backdrop-blur-sm" onClick={onClose} />
      <div className="absolute inset-x-0 top-0 bg-paper shadow-lift animate-fade-up">
        <div className="container-wide py-5">
          <div className="flex items-center gap-3 border-b border-ink/15 pb-3">
            <Search className="h-5 w-5 text-ink-muted" />
            <input
              ref={inputRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submit(q)}
              placeholder="Search products, brands, SKU…"
              className="flex-1 bg-transparent text-lg outline-none placeholder:text-ink-muted"
            />
            <button onClick={onClose} aria-label="Close" className="rounded-full p-1.5 hover:bg-ink/5">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="max-h-[70vh] overflow-y-auto py-5">
            {!results && (
              <div className="grid gap-6 sm:grid-cols-2">
                {recent.length > 0 && (
                  <div>
                    <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">
                      <Clock className="h-3.5 w-3.5" /> Recent searches
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {recent.map((r) => (
                        <button key={r} onClick={() => submit(r)} className="rounded-full border border-ink/15 px-3 py-1.5 text-sm hover:border-ink">
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div>
                  <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">
                    <TrendingUp className="h-3.5 w-3.5" /> Popular
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {POPULAR.map((r) => (
                      <button key={r} onClick={() => submit(r)} className="rounded-full border border-ink/15 px-3 py-1.5 text-sm hover:border-ink">
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {results && (
              <div className="grid gap-8 md:grid-cols-[1fr_240px]">
                <div>
                  <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-muted">Products</p>
                  {results.products.length === 0 ? (
                    <p className="text-sm text-ink-muted">No products found for “{q}”.</p>
                  ) : (
                    <div className="grid gap-2">
                      {results.products.map((p) => (
                        <Link
                          key={p.slug}
                          href={`/product/${p.slug}`}
                          onClick={onClose}
                          className="flex items-center gap-3 rounded-xl p-2 hover:bg-paper-warm"
                        >
                          <div className="relative h-14 w-12 shrink-0 overflow-hidden rounded-lg bg-paper-warm">
                            {p.image && <Image src={p.image} alt={p.name} fill className="object-cover" sizes="48px" />}
                          </div>
                          <div className="min-w-0 flex-1">
                            {p.brand && <p className="text-2xs uppercase tracking-wide text-ink-muted">{p.brand}</p>}
                            <p className="truncate text-sm font-medium">{p.name}</p>
                          </div>
                          <span className="text-sm font-semibold">{formatPrice(p.price)}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
                <div className="space-y-6">
                  {results.brands.length > 0 && (
                    <div>
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">Brands</p>
                      {results.brands.map((b) => (
                        <Link key={b.slug} href={`/brand/${b.slug}`} onClick={onClose} className="block py-1 text-sm hover:text-cognac-600">
                          {b.name}
                        </Link>
                      ))}
                    </div>
                  )}
                  {results.categories.length > 0 && (
                    <div>
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">Categories</p>
                      {results.categories.map((c) => (
                        <Link key={c.slug} href={`/category/${c.slug}`} onClick={onClose} className="block py-1 text-sm hover:text-cognac-600">
                          {c.name}
                        </Link>
                      ))}
                    </div>
                  )}
                  <button onClick={() => submit(q)} className="btn-outline w-full text-sm">
                    See all results
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
