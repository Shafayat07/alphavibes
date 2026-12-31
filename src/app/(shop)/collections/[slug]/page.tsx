import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { productCardSelect } from "@/lib/catalog";
import { ProductGrid } from "@/components/product/ProductGrid";

export const dynamic = "force-dynamic";

export default async function CollectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const collection = await prisma.collection.findUnique({
    where: { slug },
    include: { products: { include: { product: { select: productCardSelect } }, orderBy: { sortOrder: "asc" } } },
  });
  if (!collection || !collection.isActive) notFound();

  const products = collection.products.map((cp) => cp.product);

  return (
    <div className="container-wide py-10">
      <header className="mb-8">
        <p className="eyebrow mb-2">Collection</p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{collection.name}</h1>
        {collection.description && <p className="mt-2 max-w-2xl text-ink-muted">{collection.description}</p>}
      </header>
      {products.length === 0 ? (
        <p className="text-ink-muted">No products in this collection yet.</p>
      ) : (
        <ProductGrid products={products} priorityCount={4} />
      )}
    </div>
  );
}
