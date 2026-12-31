import { ProductListingView } from "@/components/product/ProductListingView";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q) || "";
  return (
    <ProductListingView
      title={q ? `Results for “${q}”` : "All products"}
      eyebrow="Search"
      baseFilters={{ search: q || undefined }}
      searchParams={sp}
    />
  );
}
