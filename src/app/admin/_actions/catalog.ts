"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { adjustStock } from "@/lib/inventory";
import { slugify } from "@/lib/utils";

function num(v: FormDataEntryValue | null): number | null {
  if (v == null || v === "") return null;
  const n = Number(v);
  return Number.isNaN(n) ? null : n;
}

export async function saveProduct(formData: FormData) {
  const admin = await requireAdmin();
  const id = formData.get("id") as string | null;

  const name = (formData.get("name") as string).trim();
  const data = {
    name,
    description: (formData.get("description") as string) || null,
    brandId: (formData.get("brandId") as string) || null,
    categoryId: (formData.get("categoryId") as string) || null,
    gender: (formData.get("gender") as string) || "unisex",
    price: num(formData.get("price")) ?? 0,
    salePrice: num(formData.get("salePrice")),
    material: (formData.get("material") as string) || null,
    isPublished: formData.get("isPublished") === "on",
    isFeatured: formData.get("isFeatured") === "on",
    isBestSeller: formData.get("isBestSeller") === "on",
    isNewArrival: formData.get("isNewArrival") === "on",
    onlinePaymentOnly: formData.get("onlinePaymentOnly") === "on",
    maxPerOrder: num(formData.get("maxPerOrder")),
    maxPerCustomerDay: num(formData.get("maxPerCustomerDay")),
  };

  if (id) {
    await prisma.product.update({ where: { id }, data });
    await logAudit({ userId: admin.id, action: "product.update", entity: "Product", entityId: id, summary: `Updated product ${name}` });
    revalidatePath(`/admin/products/${id}`);
    revalidatePath("/admin/products");
    revalidatePath(`/product/${(await prisma.product.findUnique({ where: { id }, select: { slug: true } }))?.slug}`);
  } else {
    const sku = (formData.get("sku") as string)?.trim() || `KDM-${Date.now().toString().slice(-6)}`;
    const created = await prisma.product.create({ data: { ...data, sku, slug: slugify(name) + "-" + Math.random().toString(36).slice(2, 6) } });
    await logAudit({ userId: admin.id, action: "product.create", entity: "Product", entityId: created.id, summary: `Created product ${name}` });
    redirect(`/admin/products/${created.id}`);
  }
}

// Bulk-update variant stock levels from the inventory grid.
export async function saveVariantStock(formData: FormData) {
  const admin = await requireAdmin();
  const productId = formData.get("productId") as string;
  const entries = [...formData.entries()].filter(([k]) => k.startsWith("stock_"));

  await prisma.$transaction(async (tx) => {
    for (const [key, val] of entries) {
      const variantId = key.replace("stock_", "");
      const newStock = Math.max(0, Number(val) || 0);
      await adjustStock(tx, variantId, newStock, "Admin stock update", admin.id);
    }
  });

  await logAudit({ userId: admin.id, action: "inventory.adjust", entity: "Product", entityId: productId, summary: "Updated variant stock" });
  revalidatePath(`/admin/products/${productId}`);
  revalidatePath("/admin/inventory");
}

export async function togglePublished(id: string, published: boolean) {
  await requireAdmin();
  await prisma.product.update({ where: { id }, data: { isPublished: published } });
  revalidatePath("/admin/products");
}

// Taxonomy: brands & categories
export async function saveBrand(formData: FormData) {
  await requireAdmin();
  const id = formData.get("id") as string | null;
  const name = (formData.get("name") as string).trim();
  const data = { name, isFeatured: formData.get("isFeatured") === "on", sortOrder: num(formData.get("sortOrder")) ?? 0 };
  if (id) await prisma.brand.update({ where: { id }, data });
  else await prisma.brand.create({ data: { ...data, slug: slugify(name) } });
  revalidatePath("/admin/taxonomy");
}

export async function saveCategory(formData: FormData) {
  await requireAdmin();
  const id = formData.get("id") as string | null;
  const name = (formData.get("name") as string).trim();
  const data = {
    name,
    gender: (formData.get("gender") as string) || null,
    parentId: (formData.get("parentId") as string) || null,
    showInNav: formData.get("showInNav") === "on",
    isActive: formData.get("isActive") === "on",
    sortOrder: num(formData.get("sortOrder")) ?? 0,
  };
  if (id) await prisma.category.update({ where: { id }, data });
  else await prisma.category.create({ data: { ...data, slug: slugify(name) + "-" + Math.random().toString(36).slice(2, 5) } });
  revalidatePath("/admin/taxonomy");
}
