"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { slugify } from "@/lib/utils";

function num(v: FormDataEntryValue | null): number | null {
  if (v == null || v === "") return null;
  const n = Number(v);
  return Number.isNaN(n) ? null : n;
}
function jsonList(v: string | null): string | null {
  if (!v || !v.trim()) return null;
  const arr = v.split(",").map((s) => s.trim()).filter(Boolean);
  return arr.length ? JSON.stringify(arr) : null;
}

// ---- Shipping ----
export async function saveShippingRate(formData: FormData) {
  await requireAdmin();
  const id = formData.get("id") as string | null;
  const data = {
    zoneId: formData.get("zoneId") as string,
    method: (formData.get("method") as string) || "standard",
    label: (formData.get("label") as string) || "Delivery",
    fee: num(formData.get("fee")) ?? 0,
    codFee: num(formData.get("codFee")) ?? 0,
    freeThreshold: num(formData.get("freeThreshold")),
    etaMin: num(formData.get("etaMin")),
    etaMax: num(formData.get("etaMax")),
    isActive: formData.get("isActive") === "on",
  };
  if (id) await prisma.shippingRate.update({ where: { id }, data });
  else await prisma.shippingRate.create({ data });
  revalidatePath("/admin/shipping");
}

export async function saveShippingZone(formData: FormData) {
  await requireAdmin();
  const name = (formData.get("name") as string).trim();
  await prisma.shippingZone.create({
    data: {
      name,
      divisions: jsonList(formData.get("divisions") as string),
      districts: jsonList(formData.get("districts") as string),
      isDefault: formData.get("isDefault") === "on",
    },
  });
  revalidatePath("/admin/shipping");
}

// ---- Promotions ----
export async function savePromotion(formData: FormData) {
  const admin = await requireAdmin();
  const id = formData.get("id") as string | null;
  const code = ((formData.get("code") as string) || "").trim().toUpperCase();
  const data = {
    name: (formData.get("name") as string).trim(),
    code: code || null,
    type: (formData.get("type") as string) || "PERCENT",
    value: num(formData.get("value")) ?? 0,
    scope: (formData.get("scope") as string) || "ALL",
    scopeIds: jsonList(formData.get("scopeIds") as string),
    buyQty: num(formData.get("buyQty")),
    getQty: num(formData.get("getQty")),
    minOrder: num(formData.get("minOrder")),
    maxDiscount: num(formData.get("maxDiscount")),
    usageLimit: num(formData.get("usageLimit")),
    perCustomerLimit: num(formData.get("perCustomerLimit")),
    isActive: formData.get("isActive") === "on",
    isAutomatic: formData.get("isAutomatic") === "on",
  };
  if (id) await prisma.promotion.update({ where: { id }, data });
  else await prisma.promotion.create({ data });
  await logAudit({ userId: admin.id, action: "promotion.save", entity: "Promotion", summary: `Saved promotion ${data.name}` });
  revalidatePath("/admin/promotions");
}

export async function togglePromotion(id: string, active: boolean) {
  await requireAdmin();
  await prisma.promotion.update({ where: { id }, data: { isActive: active } });
  revalidatePath("/admin/promotions");
}

export async function deletePromotion(id: string) {
  await requireAdmin();
  await prisma.promotionUsage.deleteMany({ where: { promotionId: id } });
  await prisma.promotion.delete({ where: { id } }).catch(() => {});
  revalidatePath("/admin/promotions");
}

// ---- Content ----
export async function saveBanner(formData: FormData) {
  await requireAdmin();
  const id = formData.get("id") as string | null;
  const data = {
    title: (formData.get("title") as string) || null,
    subtitle: (formData.get("subtitle") as string) || null,
    imageUrl: (formData.get("imageUrl") as string) || "",
    linkUrl: (formData.get("linkUrl") as string) || null,
    ctaLabel: (formData.get("ctaLabel") as string) || null,
    placement: (formData.get("placement") as string) || "hero",
    isActive: formData.get("isActive") === "on",
    sortOrder: num(formData.get("sortOrder")) ?? 0,
  };
  if (id) await prisma.banner.update({ where: { id }, data });
  else await prisma.banner.create({ data });
  revalidatePath("/admin/content");
  revalidatePath("/");
}

export async function deleteBanner(id: string) {
  await requireAdmin();
  await prisma.banner.delete({ where: { id } }).catch(() => {});
  revalidatePath("/admin/content");
  revalidatePath("/");
}

export async function savePage(formData: FormData) {
  await requireAdmin();
  const id = formData.get("id") as string | null;
  const title = (formData.get("title") as string).trim();
  const data = {
    title,
    content: (formData.get("content") as string) || "",
    isPublished: formData.get("isPublished") === "on",
    showInFooter: formData.get("showInFooter") === "on",
  };
  if (id) await prisma.page.update({ where: { id }, data });
  else await prisma.page.create({ data: { ...data, slug: slugify(title) } });
  revalidatePath("/admin/content");
}

// ---- Customers ----
export async function toggleCustomerBlock(id: string, blocked: boolean) {
  const admin = await requireAdmin();
  await prisma.user.update({ where: { id }, data: { isBlocked: blocked } });
  await logAudit({ userId: admin.id, action: "customer.block", entity: "User", entityId: id, summary: blocked ? "Blocked customer" : "Unblocked customer" });
  revalidatePath("/admin/customers");
}
