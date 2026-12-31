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
function jsonList(v: string | null): string | null {
  if (!v || !v.trim()) return null;
  const arr = v.split(",").map((s) => s.trim()).filter(Boolean);
  return arr.length ? JSON.stringify(arr) : null;
}

export async function savePaymentMethod(formData: FormData) {
  const admin = await requireAdmin();
  const id = formData.get("id") as string | null;
  const data = {
    code: (formData.get("code") as string).trim().toLowerCase(),
    name: (formData.get("name") as string) || "",
    description: (formData.get("description") as string) || null,
    isEnabled: formData.get("isEnabled") === "on",
    isCOD: formData.get("isCOD") === "on",
    sortOrder: num(formData.get("sortOrder")) ?? 0,
    minOrder: num(formData.get("minOrder")),
    maxOrder: num(formData.get("maxOrder")),
    extraFee: num(formData.get("extraFee")) ?? 0,
    extraFeePct: num(formData.get("extraFeePct")) ?? 0,
    discount: num(formData.get("discount")) ?? 0,
    discountPct: num(formData.get("discountPct")) ?? 0,
    prepayPct: num(formData.get("prepayPct")) ?? 0,
    allowedDivisions: jsonList(formData.get("allowedDivisions") as string),
    allowedProducts: jsonList(formData.get("allowedProducts") as string),
    allowedCategories: jsonList(formData.get("allowedCategories") as string),
    allowedCustomerTypes: jsonList(formData.get("allowedCustomerTypes") as string),
    instructions: (formData.get("instructions") as string) || null,
  };

  if (id) {
    await prisma.paymentMethod.update({ where: { id }, data });
  } else {
    await prisma.paymentMethod.create({ data });
  }
  await logAudit({ userId: admin.id, action: "payment.method.save", entity: "PaymentMethod", entityId: id || undefined, summary: `Saved payment method ${data.name}` });
  revalidatePath("/admin/payments");
}

export async function togglePaymentMethod(id: string, enabled: boolean) {
  await requireAdmin();
  await prisma.paymentMethod.update({ where: { id }, data: { isEnabled: enabled } });
  revalidatePath("/admin/payments");
  revalidatePath("/admin/order-control");
}

export async function deletePaymentMethod(id: string) {
  await requireAdmin();
  await prisma.paymentMethod.delete({ where: { id } }).catch(() => {});
  revalidatePath("/admin/payments");
}
