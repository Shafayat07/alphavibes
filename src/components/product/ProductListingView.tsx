import Link from "next/link";
import { getProducts, getFilterFacets, type ProductFilters } from "@/lib/catalog";
import { ProductGrid } from "./ProductGrid";
import { Filters, SortSelect } from "./Filters";

function parseFilters(searchParams: Record<string, string | string[] | undefined>): ProductFilters {
  const arr = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? [v] : []);
  const num = (v: string | string[] | undefined) => {
    const s = Array.isArray(v) ? v[0] : v;
    const n = s ? Number(s) : undefined;
    return n != null && !Number.isNaN(n) ? n : undefined;
  };
  return {
    brandSlugs: arr(searchParams.brand),
    colorIds: arr(searchParams.color),
    sizeIds: arr(searchParams.size),
    minPrice: num(searchParams.minPrice),
    maxPrice: num(searchParams.maxPrice),
    minDiscount: num(searchParams.minDiscount),
    inStock: searchParams.inStock === "1",
    onSale: searchParams.onSale === "1",
    sort: (Array.isArray(searchParams.sort) ? searchParams.sort[0] : searchParams.sort) || undefined,
    page: num(searchParams.page) ?? 1,
    search: (Array.isArray(searchParams.q) ? searchParams.q[0] : searchParams.q) || undefined,
  };
}

function Pagination({ page, pages, baseQuery }: { page: number; pages: number; baseQuery: string }) {
  if (pages <= 1) return null;
  const mk = (p: number) => {
    const params = new URLSearchParams(baseQuery);
    params.set("page", String(p));
    return `?${params.toString()}`;
  };
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === pages || Math.abs(p - page) <= 1
  );
  return (
    <div className="mt-12 flex items-center justify-center gap-2">
      {page > 1 && <Link href={mk(page - 1)} className="btn-outline py-2">Prev</Link>}
      {nums.map((p, i) => (
        <span key={p} className="flex items-center gap-2">
          {i > 0 && p - nums[i - 1] > 1 && <span className="text-ink-muted">…</span>}
          <Link
            href={mk(p)}
            className={
              p === page
                ? "grid h-10 w-10 place-items-center rounded-full bg-ink text-paper"
                : "grid h-10 w-10 place-items-center rounded-full border border-ink/15 hover:border-ink"
            }
          >
            {p}
          </Link>
        </span>
      ))}
      {page < pages && <Link href={mk(page + 1)} className="btn-outline py-2">Next</Link>}
    </div>
  );
}

export async function ProductListingView({
  title,
  eyebrow,
  description,
  baseFilters,
  searchParams,
}: {
  title: string;
  eyebrow?: string;
  description?: string;
  baseFilters: Partial<ProductFilters>;
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const urlFilters = parseFilters(searchParams);
  const filters: ProductFilters = { ...urlFilters, ...baseFilters };
  const [{ items, total, page, pages }, facets] = await Promise.all([
    getProducts(filters),
    getFilterFacets(),
  ]);

  const baseQuery = new URLSearchParams(
    Object.entries(searchParams).flatMap(([k, v]) =>
      Array.isArray(v) ? v.map((x) => [k, x]) : v ? [[k, v]] : []
    ) as [string, string][]
  ).toString();

  return (
    <div className="container-wide py-10">
      <header className="mb-8">
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-ink-muted">{description}</p>}
      </header>

      <div className="flex gap-10">
        <Filters facets={facets} />
        <div className="min-w-0 flex-1">
          <div className="mb-6 flex items-center justify-between gap-4">
            <p className="text-sm text-ink-muted">{total} {total === 1 ? "product" : "products"}</p>
            <SortSelect />
          </div>
          {items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-ink/20 py-24 text-center">
              <p className="text-ink-muted">No products match your filters.</p>
            </div>
          ) : (
            <>
              <ProductGrid products={items} priorityCount={4} />
              <Pagination page={page} pages={pages} baseQuery={baseQuery} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
