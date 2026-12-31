import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { getProductBySlug, getProducts } from "@/lib/catalog";
import { ProductDetail } from "@/components/product/ProductDetail";
import { ProductGrid } from "@/components/product/ProductGrid";
import { RecentlyViewed } from "@/components/product/RecentlyViewed";
import { parseJson } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product not found" };
  return {
    title: product.name,
    description: product.description || `${product.name} by ${product.brand?.name ?? "KADAM"}`,
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product || !product.isPublished) notFound();

  const specs = parseJson<{ label: string; value: string }[]>(product.specs, []);

  const related = await getProducts({
    gender: product.gender,
    categorySlug: product.category?.slug,
    perPage: 5,
  });
  const relatedItems = related.items.filter((p) => p.id !== product.id).slice(0, 4);

  const parentSlug = product.category?.parent?.slug || product.gender;

  return (
    <div>
      {/* breadcrumb */}
      <div className="container-wide pt-6">
        <nav className="flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
          <Link href="/" className="hover:text-ink">Home</Link>
          {product.category && (
            <>
              <span>/</span>
              <Link href={`/category/${product.category.slug}`} className="hover:text-ink">{product.category.name}</Link>
            </>
          )}
          <span>/</span>
          <span className="text-ink">{product.name}</span>
        </nav>
      </div>

      <div className="container-wide py-8">
        <ProductDetail
          product={{
            id: product.id,
            name: product.name,
            sku: product.sku,
            price: product.price,
            salePrice: product.salePrice,
            description: product.description,
            material: product.material,
            ratingAvg: product.ratingAvg,
            ratingCount: product.ratingCount,
            maxPerOrder: product.maxPerOrder,
            onlinePaymentOnly: product.onlinePaymentOnly,
            brand: product.brand ? { name: product.brand.name, slug: product.brand.slug } : null,
            images: product.images.map((i) => ({ url: i.url, alt: i.alt })),
            variants: product.variants.map((v) => ({
              id: v.id,
              stock: v.stock,
              maxPerOrder: v.maxPerOrder,
              color: { id: v.color.id, name: v.color.name, hex: v.color.hex },
              size: { id: v.size.id, label: v.size.label, sortOrder: v.size.sortOrder },
            })),
            specs,
          }}
        />
      </div>

      {/* reviews */}
      {product.reviews.length > 0 && (
        <section className="container-wide border-t border-ink/10 py-14">
          <h2 className="mb-8 text-2xl font-semibold tracking-tight">Customer reviews</h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {product.reviews.map((r) => (
              <div key={r.id} className="card p-5">
                <div className="mb-2 flex text-cognac-500">
                  {"★".repeat(r.rating)}
                  <span className="text-ink/20">{"★".repeat(5 - r.rating)}</span>
                </div>
                <p className="text-sm text-ink-soft">{r.comment}</p>
                <p className="mt-3 text-xs font-medium text-ink-muted">{r.authorName}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* related */}
      {relatedItems.length > 0 && (
        <section className="container-wide border-t border-ink/10 py-14">
          <h2 className="mb-8 text-2xl font-semibold tracking-tight">You may also like</h2>
          <ProductGrid products={relatedItems} />
        </section>
      )}

      <RecentlyViewed excludeId={product.id} />
    </div>
  );
}
