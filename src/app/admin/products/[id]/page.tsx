import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { AdminHeader, AdminCard } from "@/components/admin/ui";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { saveProduct, saveVariantStock } from "@/app/admin/_actions/catalog";
import { GENDERS } from "@/lib/constants";
import { ArrowLeft, ExternalLink } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [product, brands, categories] = await Promise.all([
    prisma.product.findUnique({
      where: { id },
      include: {
        variants: { include: { color: true, size: true }, orderBy: [{ color: { name: "asc" } }, { size: { sortOrder: "asc" } }] },
        images: { orderBy: { sortOrder: "asc" } },
      },
    }),
    prisma.brand.findMany({ orderBy: { name: "asc" } }),
    prisma.category.findMany({ orderBy: { sortOrder: "asc" }, include: { parent: true } }),
  ]);
  if (!product) notFound();

  // group variants by color for the stock grid
  const byColor = new Map<string, typeof product.variants>();
  for (const v of product.variants) {
    if (!byColor.has(v.color.name)) byColor.set(v.color.name, []);
    byColor.get(v.color.name)!.push(v);
  }

  return (
    <div>
      <Link href="/admin/products" className="mb-4 inline-flex items-center gap-1 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Back to products
      </Link>
      <AdminHeader
        title={product.name}
        subtitle={`SKU ${product.sku}`}
        action={<Link href={`/product/${product.slug}`} target="_blank" className="btn-outline py-2 text-sm"><ExternalLink className="h-4 w-4" /> View live</Link>}
      />

      {/* images */}
      <AdminCard className="mb-6">
        <h2 className="mb-1 font-display text-lg">Product photos</h2>
        <p className="mb-4 text-sm text-ink-muted">Upload one or more photos. The first is used as the main image.</p>
        <ImageUploader
          kind="product"
          productId={product.id}
          existing={product.images.map((i) => ({ id: i.id, url: i.url }))}
        />
      </AdminCard>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* details */}
        <AdminCard>
          <h2 className="mb-4 font-display text-lg">Details</h2>
          <form action={saveProduct} className="space-y-4">
            <input type="hidden" name="id" value={product.id} />
            <div>
              <label className="label">Name</label>
              <input name="name" defaultValue={product.name} className="input" required />
            </div>
            <div>
              <label className="label">Description</label>
              <textarea name="description" defaultValue={product.description ?? ""} className="input min-h-[90px]" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Price (৳)</label>
                <input name="price" type="number" defaultValue={product.price} className="input" required />
              </div>
              <div>
                <label className="label">Sale price (৳)</label>
                <input name="salePrice" type="number" defaultValue={product.salePrice ?? ""} placeholder="No sale" className="input" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Brand</label>
                <select name="brandId" defaultValue={product.brandId ?? ""} className="input">
                  <option value="">—</option>
                  {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Category</label>
                <select name="categoryId" defaultValue={product.categoryId ?? ""} className="input">
                  <option value="">—</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.parent ? `${c.parent.name} → ${c.name}` : c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Gender</label>
                <select name="gender" defaultValue={product.gender} className="input">
                  {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Material</label>
                <input name="material" defaultValue={product.material ?? ""} className="input" />
              </div>
              <div>
                <label className="label">Max per order</label>
                <input name="maxPerOrder" type="number" defaultValue={product.maxPerOrder ?? ""} placeholder="No limit" className="input" />
              </div>
              <div>
                <label className="label">Max per customer / day</label>
                <input name="maxPerCustomerDay" type="number" defaultValue={product.maxPerCustomerDay ?? ""} placeholder="No limit" className="input" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                ["isPublished", "Published", product.isPublished],
                ["isFeatured", "Featured", product.isFeatured],
                ["isBestSeller", "Best seller", product.isBestSeller],
                ["isNewArrival", "New arrival", product.isNewArrival],
                ["onlinePaymentOnly", "Online payment only (no COD)", product.onlinePaymentOnly],
              ].map(([name, label, checked]) => (
                <label key={name as string} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name={name as string} defaultChecked={checked as boolean} className="h-4 w-4 accent-cognac-500" /> {label}
                </label>
              ))}
            </div>
            <button type="submit" className="btn-primary">Save details</button>
          </form>
        </AdminCard>

        {/* variant stock grid */}
        <AdminCard>
          <h2 className="mb-1 font-display text-lg">Inventory by colour & size</h2>
          <p className="mb-4 text-sm text-ink-muted">Set stock for every colour / size combination. Zero = out of stock (customers can't buy it).</p>
          {product.variants.length === 0 ? (
            <p className="text-sm text-ink-muted">This product has no variants yet.</p>
          ) : (
            <form action={saveVariantStock} className="space-y-5">
              <input type="hidden" name="productId" value={product.id} />
              {[...byColor.entries()].map(([color, variants]) => (
                <div key={color}>
                  <p className="mb-2 flex items-center gap-2 text-sm font-medium">
                    <span className="h-3 w-3 rounded-full border border-ink/15" style={{ backgroundColor: variants[0].color.hex }} />
                    {color}
                  </p>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {variants.map((v) => (
                      <div key={v.id} className="rounded-xl border border-ink/10 p-2">
                        <label className="text-2xs text-ink-muted">Size {v.size.label}</label>
                        <input
                          name={`stock_${v.id}`}
                          type="number"
                          min={0}
                          defaultValue={v.stock}
                          className={`input mt-1 py-1.5 text-center text-sm ${v.stock === 0 ? "border-sale/40 text-sale" : ""}`}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              <button type="submit" className="btn-primary">Update stock</button>
            </form>
          )}
        </AdminCard>
      </div>
    </div>
  );
}
