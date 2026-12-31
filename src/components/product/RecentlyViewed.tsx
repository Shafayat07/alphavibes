"use client";

import { useEffect, useState } from "react";
import { recentlyViewed } from "@/lib/client-store";
import { ProductCard } from "./ProductCard";
import type { ProductCardData } from "@/lib/catalog";

export function RecentlyViewed({ excludeId }: { excludeId?: string }) {
  const [products, setProducts] = useState<ProductCardData[]>([]);

  useEffect(() => {
    const ids = recentlyViewed.all().filter((id) => id !== excludeId).slice(0, 6);
    if (ids.length === 0) return;
    fetch(`/api/products/by-ids?ids=${ids.join(",")}`)
      .then((r) => r.json())
      .then((d) => setProducts(d.products || []))
      .catch(() => {});
  }, [excludeId]);

  if (products.length === 0) return null;

  return (
    <section className="container-wide py-14">
      <h2 className="mb-8 text-2xl font-semibold tracking-tight">Recently viewed</h2>
      <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-6">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}
