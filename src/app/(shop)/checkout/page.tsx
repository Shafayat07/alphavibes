import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getCartDetail } from "@/lib/cart";
import { getCurrentUser } from "@/lib/auth";
import { getSettings, orderingGate } from "@/lib/settings";
import { prisma } from "@/lib/prisma";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { AlertCircle } from "lucide-react";

export const metadata: Metadata = { title: "Checkout" };
export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const { lines } = await getCartDetail();
  const inStock = lines.filter((l) => l.inStock);
  if (inStock.length === 0) redirect("/cart");

  const [user, settings] = await Promise.all([getCurrentUser(), getSettings()]);
  const gate = orderingGate(settings);

  if (!gate.open) {
    return (
      <div className="container-wide py-20">
        <div className="mx-auto max-w-lg rounded-2xl border border-sale/30 bg-sale/5 p-8 text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-sale" />
          <h1 className="mt-4 font-display text-xl">অর্ডার নেওয়া এখন বন্ধ আছে</h1>
          <p className="mt-2 text-ink-soft">{gate.reason}</p>
        </div>
      </div>
    );
  }

  if (!user && !settings.guestCheckout) {
    redirect("/login?redirect=/checkout");
  }

  let address = null;
  if (user) {
    address = await prisma.address.findFirst({
      where: { userId: user.id },
      orderBy: { isDefault: "desc" },
    });
  }

  const prefill = {
    name: user?.name || "",
    phone: address?.phone || "",
    email: user?.email || "",
    division: address?.division || "",
    district: address?.district || "",
    area: address?.area || "",
    address: address?.address || "",
  };

  return (
    <div className="container-wide py-10">
      <h1 className="mb-8 font-display text-3xl font-semibold">চেকআউট</h1>
      <CheckoutForm prefill={prefill} />
    </div>
  );
}
