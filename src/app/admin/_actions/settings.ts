"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

function num(v: FormDataEntryValue | null): number | null {
  if (v == null || v === "") return null;
  const n = Number(v);
  return Number.isNaN(n) ? null : n;
}
function bool(v: FormDataEntryValue | null): boolean {
  return v === "on" || v === "true" || v === "1";
}

// Save the order-control form (limits, toggles, messages). Deliberately does NOT
// touch storeName / support contact — those are owned by saveGeneralSettings so
// neither form can wipe the other's fields.
export async function saveStoreSettings(formData: FormData) {
  const admin = await requireAdmin();

  const data: Record<string, unknown> = {
    storeOpen: bool(formData.get("storeOpen")),
    acceptOrders: bool(formData.get("acceptOrders")),
    maintenanceMode: bool(formData.get("maintenanceMode")),
    guestCheckout: bool(formData.get("guestCheckout")),
    ordersPaused: bool(formData.get("ordersPaused")),
    pausedMessage: (formData.get("pausedMessage") as string) || undefined,

    codEnabled: bool(formData.get("codEnabled")),
    onlinePaymentEnabled: bool(formData.get("onlinePaymentEnabled")),
    deliveryEnabled: bool(formData.get("deliveryEnabled")),
    expressEnabled: bool(formData.get("expressEnabled")),

    maxOrdersPerDay: num(formData.get("maxOrdersPerDay")),
    maxOrdersPerHour: num(formData.get("maxOrdersPerHour")),
    maxPendingOrders: num(formData.get("maxPendingOrders")),
    maxQtyPerOrder: num(formData.get("maxQtyPerOrder")),
    maxProductsPerOrder: num(formData.get("maxProductsPerOrder")),
    maxQtyPerProduct: num(formData.get("maxQtyPerProduct")),
    maxQtyPerVariant: num(formData.get("maxQtyPerVariant")),
    minOrderValue: num(formData.get("minOrderValue")),
    maxOrderValue: num(formData.get("maxOrderValue")),
    freeShippingThreshold: num(formData.get("freeShippingThreshold")),

    autoReopenNextDay: bool(formData.get("autoReopenNextDay")),
    limitReachedMessage: (formData.get("limitReachedMessage") as string) || undefined,
    outOfStockBehavior: (formData.get("outOfStockBehavior") as string) || "show_disabled",
  };

  // counting statuses (checkboxes)
  const counting = formData.getAll("countingStatuses").map(String);
  if (counting.length) data.countingStatuses = JSON.stringify(counting);

  await prisma.storeSettings.upsert({
    where: { id: "singleton" },
    update: data,
    create: { id: "singleton", ...data },
  });

  await logAudit({ userId: admin.id, action: "settings.update", entity: "StoreSettings", summary: "Updated store settings" });
  revalidatePath("/admin/order-control");
  revalidatePath("/admin/settings");
  revalidatePath("/");
}

// General store info (name, currency, support contact) — separate columns.
export async function saveGeneralSettings(formData: FormData) {
  const admin = await requireAdmin();
  await prisma.storeSettings.upsert({
    where: { id: "singleton" },
    update: {
      storeName: (formData.get("storeName") as string) || "ALPHA VIBES",
      currency: (formData.get("currency") as string) || "৳",
      supportPhone: (formData.get("supportPhone") as string) || null,
      supportEmail: (formData.get("supportEmail") as string) || null,
    },
    create: {
      id: "singleton",
      storeName: (formData.get("storeName") as string) || "ALPHA VIBES",
      currency: (formData.get("currency") as string) || "৳",
    },
  });
  await logAudit({ userId: admin.id, action: "settings.general", summary: "Updated general settings" });
  revalidatePath("/admin/settings");
  revalidatePath("/");
}

// Quick emergency toggle for the pause button.
export async function toggleOrdersPaused(paused: boolean) {
  const admin = await requireAdmin();
  await prisma.storeSettings.upsert({
    where: { id: "singleton" },
    update: { ordersPaused: paused },
    create: { id: "singleton", ordersPaused: paused },
  });
  await logAudit({ userId: admin.id, action: "settings.pause", summary: paused ? "Paused ordering" : "Resumed ordering" });
  revalidatePath("/admin");
  revalidatePath("/admin/order-control");
}
