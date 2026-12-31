import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ProductListingView } from "@/components/product/ProductListingView";

export default async function BrandPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const brand = await prisma.brand.findUnique({ where: { slug } });
  if (!brand) notFound();

  return (
    <ProductListingView
      title={brand.name}
      eyebrow="Brand"
      description={brand.description || undefined}
      baseFilters={{ brandSlugs: [slug] }}
      searchParams={sp}
    />
  );
}
