import { ProductListingView } from "@/components/product/ProductListingView";

export default async function NewArrivalsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  return (
    <ProductListingView
      title="New Arrivals"
      eyebrow="Just landed"
      description="The latest additions to the Alpha Vibes collection."
      baseFilters={{ sort: (sp.sort as string) || "newest" }}
      searchParams={{ ...sp }}
    />
  );
}
