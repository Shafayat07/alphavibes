"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { updateOrderStatus, updatePaymentStatus } from "@/lib/orders";
import type { OrderStatus, PaymentStatus } from "@/lib/constants";

export async function changeOrderStatus(orderId: string, status: string, note?: string) {
  const admin = await requireAdmin();
  const res = await updateOrderStatus(orderId, status as OrderStatus, admin.id, note);
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/orders");
  revalidatePath("/admin");
  return res;
}

export async function changePaymentStatus(orderId: string, status: string, note?: string) {
  const admin = await requireAdmin();
  const res = await updatePaymentStatus(orderId, status as PaymentStatus, admin.id, note);
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/orders");
  return res;
}
