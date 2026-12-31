import { prisma } from "@/lib/prisma";
import { AdminHeader, AdminCard, Badge } from "@/components/admin/ui";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { getSettings } from "@/lib/settings";
import { saveBanner, savePage } from "@/app/admin/_actions/config";

export const dynamic = "force-dynamic";

export default async function AdminContent() {
  const [banners, pages, settings] = await Promise.all([
    prisma.banner.findMany({ orderBy: [{ placement: "asc" }, { sortOrder: "asc" }] }),
    prisma.page.findMany({ orderBy: { sortOrder: "asc" } }),
    getSettings(),
  ]);

  return (
    <div>
      <AdminHeader title="Content" subtitle="Brand assets, homepage banners and site pages." />

      <AdminCard className="mb-6">
        <h2 className="mb-1 font-display text-lg">Brand assets</h2>
        <p className="mb-4 text-sm text-ink-muted">Upload your logo and cover banner — they appear on the homepage.</p>
        <div className="grid gap-6 sm:grid-cols-2">
          <ImageUploader kind="brand" slot="logo" label="Logo (round)" currentUrl={settings.logoUrl} />
          <ImageUploader kind="brand" slot="cover" label="Cover banner (wide)" currentUrl={settings.coverUrl} />
        </div>
      </AdminCard>

      <AdminCard className="mb-6">
        <h2 className="mb-4 font-display text-lg">Banners</h2>
        <div className="mb-5 space-y-3">
          {banners.map((b) => (
            <form key={b.id} action={saveBanner} className="grid items-end gap-2 rounded-xl border border-ink/10 p-3 sm:grid-cols-6">
              <input type="hidden" name="id" value={b.id} />
              <div className="sm:col-span-2"><label className="label">Title</label><input name="title" defaultValue={b.title ?? ""} className="input py-1.5 text-sm" /></div>
              <div className="sm:col-span-2"><label className="label">Image URL</label><input name="imageUrl" defaultValue={b.imageUrl} className="input py-1.5 text-sm" /></div>
              <div><label className="label">Placement</label>
                <select name="placement" defaultValue={b.placement} className="input py-1.5 text-sm">
                  <option value="hero">hero</option><option value="promo">promo</option><option value="strip">strip</option>
                </select>
              </div>
              <div><label className="label">Link</label><input name="linkUrl" defaultValue={b.linkUrl ?? ""} className="input py-1.5 text-sm" /></div>
              <div className="sm:col-span-3"><label className="label">Subtitle</label><input name="subtitle" defaultValue={b.subtitle ?? ""} className="input py-1.5 text-sm" /></div>
              <div className="sm:col-span-2"><label className="label">CTA label</label><input name="ctaLabel" defaultValue={b.ctaLabel ?? ""} className="input py-1.5 text-sm" /></div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isActive" defaultChecked={b.isActive} className="h-4 w-4 accent-cognac-500" /> Active</label>
              <button type="submit" className="btn-primary py-1.5 text-sm sm:col-span-6">Save banner</button>
            </form>
          ))}
        </div>
        <form action={saveBanner} className="grid gap-2 border-t border-ink/10 pt-4 sm:grid-cols-4">
          <p className="text-sm font-medium sm:col-span-4">Add banner</p>
          <input name="title" placeholder="Title" className="input py-1.5 text-sm" />
          <input name="imageUrl" placeholder="Image URL" className="input py-1.5 text-sm sm:col-span-2" required />
          <select name="placement" className="input py-1.5 text-sm"><option value="hero">hero</option><option value="promo">promo</option><option value="strip">strip</option></select>
          <input type="hidden" name="isActive" value="on" />
          <button type="submit" className="btn-primary py-1.5 text-sm sm:col-span-4">Add banner</button>
        </form>
      </AdminCard>

      <AdminCard>
        <h2 className="mb-4 font-display text-lg">Pages</h2>
        <div className="space-y-3">
          {pages.map((p) => (
            <details key={p.id} className="rounded-xl border border-ink/10">
              <summary className="flex cursor-pointer list-none items-center justify-between p-3 text-sm">
                <span className="font-medium">{p.title} <span className="text-ink-muted">/pages/{p.slug}</span></span>
                <Badge label={p.isPublished ? "Published" : "Draft"} tone={p.isPublished ? "green" : "amber"} />
              </summary>
              <form action={savePage} className="space-y-3 border-t border-ink/10 p-3">
                <input type="hidden" name="id" value={p.id} />
                <input name="title" defaultValue={p.title} className="input py-1.5 text-sm" />
                <textarea name="content" defaultValue={p.content} className="input min-h-[120px] text-sm" />
                <div className="flex items-center gap-4 text-sm">
                  <label className="flex items-center gap-2"><input type="checkbox" name="isPublished" defaultChecked={p.isPublished} className="h-4 w-4 accent-cognac-500" /> Published</label>
                  <label className="flex items-center gap-2"><input type="checkbox" name="showInFooter" defaultChecked={p.showInFooter} className="h-4 w-4 accent-cognac-500" /> Footer link</label>
                  <button type="submit" className="btn-primary ml-auto py-1.5 text-sm">Save page</button>
                </div>
              </form>
            </details>
          ))}
        </div>
        <form action={savePage} className="mt-4 grid gap-2 border-t border-ink/10 pt-4">
          <p className="text-sm font-medium">Add page</p>
          <input name="title" placeholder="Page title" className="input py-1.5 text-sm" required />
          <textarea name="content" placeholder="Content" className="input min-h-[80px] text-sm" />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isPublished" defaultChecked className="h-4 w-4 accent-cognac-500" /> Published</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="showInFooter" className="h-4 w-4 accent-cognac-500" /> Show in footer</label>
          <button type="submit" className="btn-primary py-1.5 text-sm">Add page</button>
        </form>
      </AdminCard>
    </div>
  );
}
