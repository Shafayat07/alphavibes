import { ProductListingView } from "@/components/product/ProductListingView";

export default async function SalePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  return (
    <ProductListingView
      title="Sale"
      eyebrow="Limited time"
      description="Selected styles at reduced prices, while stocks last."
      baseFilters={{ onSale: true }}
      searchParams={{ ...sp, onSale: "1" }}
    />
  );
}
