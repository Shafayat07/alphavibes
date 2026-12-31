import { prisma } from "@/lib/prisma";
import { AdminHeader, AdminCard } from "@/components/admin/ui";
import { saveBrand, saveCategory } from "@/app/admin/_actions/catalog";
import { GENDERS } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function AdminTaxonomy() {
  const [brands, categories, parents] = await Promise.all([
    prisma.brand.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { products: true } } } }),
    prisma.category.findMany({ orderBy: { sortOrder: "asc" }, include: { parent: true, _count: { select: { products: true } } } }),
    prisma.category.findMany({ where: { parentId: null }, orderBy: { name: "asc" } }),
  ]);

  return (
    <div>
      <AdminHeader title="Categories & Brands" subtitle="Organise your catalog." />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* categories */}
        <AdminCard>
          <h2 className="mb-4 font-display text-lg">Categories</h2>
          <div className="mb-4 space-y-1 text-sm">
            {categories.map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded-lg px-2 py-1.5 hover:bg-paper-warm">
                <span>{c.parent ? `${c.parent.name} → ` : ""}<span className="font-medium">{c.name}</span></span>
                <span className="text-xs text-ink-muted">{c._count.products} products</span>
              </div>
            ))}
          </div>
          <form action={saveCategory} className="space-y-3 border-t border-ink/10 pt-4">
            <p className="text-sm font-medium">Add category</p>
            <input name="name" placeholder="Category name" className="input" required />
            <div className="grid grid-cols-2 gap-3">
              <select name="parentId" className="input">
                <option value="">Top-level</option>
                {parents.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <select name="gender" className="input">
                <option value="">Gender —</option>
                {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <div className="flex gap-4 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" name="showInNav" defaultChecked className="h-4 w-4 accent-cognac-500" /> Show in nav</label>
              <label className="flex items-center gap-2"><input type="checkbox" name="isActive" defaultChecked className="h-4 w-4 accent-cognac-500" /> Active</label>
            </div>
            <button type="submit" className="btn-primary">Add category</button>
          </form>
        </AdminCard>

        {/* brands */}
        <AdminCard>
          <h2 className="mb-4 font-display text-lg">Brands</h2>
          <div className="mb-4 space-y-1 text-sm">
            {brands.map((b) => (
              <div key={b.id} className="flex items-center justify-between rounded-lg px-2 py-1.5 hover:bg-paper-warm">
                <span className="font-medium">{b.name}{b.isFeatured && <span className="ml-2 text-2xs text-cognac-600">Featured</span>}</span>
                <span className="text-xs text-ink-muted">{b._count.products} products</span>
              </div>
            ))}
          </div>
          <form action={saveBrand} className="space-y-3 border-t border-ink/10 pt-4">
            <p className="text-sm font-medium">Add brand</p>
            <input name="name" placeholder="Brand name" className="input" required />
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isFeatured" className="h-4 w-4 accent-cognac-500" /> Feature on homepage</label>
            <button type="submit" className="btn-primary">Add brand</button>
          </form>
        </AdminCard>
      </div>
    </div>
  );
}
