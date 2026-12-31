import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/utils";
import { AdminHeader, Badge, EmptyState } from "@/components/admin/ui";
import { Plus } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminProducts({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const products = await prisma.product.findMany({
    where: q ? { OR: [{ name: { contains: q } }, { sku: { contains: q } }] } : {},
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      brand: { select: { name: true } },
      images: { take: 1, orderBy: { sortOrder: "asc" } },
      variants: { select: { stock: true } },
    },
  });

  return (
    <div>
      <AdminHeader
        title="Products"
        subtitle={`${products.length} products`}
        action={<Link href="/admin/products/new" className="btn-primary"><Plus className="h-4 w-4" /> New product</Link>}
      />

      <form className="mb-4">
        <input name="q" defaultValue={q} placeholder="Search products…" className="input max-w-sm" />
      </form>

      {products.length === 0 ? (
        <EmptyState title="No products found." cta={{ href: "/admin/products/new", label: "Create your first product" }} />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-ink/10 bg-paper-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink/10 text-left text-xs text-ink-muted">
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">Price</th>
                <th className="px-4 py-3 font-medium">Stock</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/5">
              {products.map((p) => {
                const stock = p.variants.reduce((s, v) => s + v.stock, 0);
                return (
                  <tr key={p.id} className="hover:bg-paper-warm">
                    <td className="px-4 py-3">
                      <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3">
                        <div className="relative h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-paper-warm">
                          {p.images[0] && <Image src={p.images[0].url} alt={p.name} fill className="object-cover" sizes="40px" />}
                        </div>
                        <div>
                          <p className="font-medium hover:text-cognac-600">{p.name}</p>
                          <p className="text-xs text-ink-muted">{p.brand?.name} · {p.sku}</p>
                        </div>
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      {p.salePrice ? (
                        <span><span className="font-medium">{formatPrice(p.salePrice)}</span> <span className="text-xs text-ink-muted line-through">{formatPrice(p.price)}</span></span>
                      ) : (
                        <span className="font-medium">{formatPrice(p.price)}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={stock === 0 ? "text-sale" : stock <= 5 ? "text-cognac-600" : ""}>{stock}</span>
                    </td>
                    <td className="px-4 py-3"><Badge label={p.isPublished ? "Published" : "Draft"} tone={p.isPublished ? "green" : "amber"} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
