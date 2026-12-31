import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { AdminHeader, AdminCard } from "@/components/admin/ui";
import { saveProduct } from "@/app/admin/_actions/catalog";
import { GENDERS } from "@/lib/constants";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function NewProduct() {
  const [brands, categories] = await Promise.all([
    prisma.brand.findMany({ orderBy: { name: "asc" } }),
    prisma.category.findMany({ orderBy: { sortOrder: "asc" }, include: { parent: true } }),
  ]);

  return (
    <div>
      <Link href="/admin/products" className="mb-4 inline-flex items-center gap-1 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Back to products
      </Link>
      <AdminHeader title="New product" subtitle="Create the product, then add variant stock on the next screen." />

      <AdminCard className="max-w-2xl">
        <form action={saveProduct} className="space-y-4">
          <div>
            <label className="label">Name</label>
            <input name="name" className="input" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">SKU / product code</label>
              <input name="sku" className="input" placeholder="Auto-generated if blank" />
            </div>
            <div>
              <label className="label">Gender</label>
              <select name="gender" className="input">{GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}</select>
            </div>
            <div>
              <label className="label">Price (৳)</label>
              <input name="price" type="number" className="input" required />
            </div>
            <div>
              <label className="label">Sale price (৳)</label>
              <input name="salePrice" type="number" className="input" placeholder="No sale" />
            </div>
            <div>
              <label className="label">Brand</label>
              <select name="brandId" className="input"><option value="">—</option>{brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
            </div>
            <div>
              <label className="label">Category</label>
              <select name="categoryId" className="input"><option value="">—</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.parent ? `${c.parent.name} → ${c.name}` : c.name}</option>)}</select>
            </div>
          </div>
          <div>
            <label className="label">Description</label>
            <textarea name="description" className="input min-h-[90px]" />
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isPublished" defaultChecked className="h-4 w-4 accent-cognac-500" /> Publish immediately</label>
          <button type="submit" className="btn-primary">Create product</button>
        </form>
      </AdminCard>
    </div>
  );
}
