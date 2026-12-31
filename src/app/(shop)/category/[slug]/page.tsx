import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ProductListingView } from "@/components/product/ProductListingView";

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const category = await prisma.category.findUnique({
    where: { slug },
    include: { parent: true },
  });
  if (!category) notFound();

  return (
    <ProductListingView
      title={category.name}
      eyebrow={category.parent ? category.parent.name : "Collection"}
      description={category.description || undefined}
      baseFilters={{ categorySlug: slug }}
      searchParams={sp}
    />
  );
}
