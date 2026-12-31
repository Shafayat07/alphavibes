import { prisma } from "./prisma";
import { parseJsonArray } from "./utils";
import type { OrderStatus } from "./constants";

// The StoreSettings row is a singleton. Ensure it exists, then read/cache it.
export async function getSettings() {
  let settings = await prisma.storeSettings.findUnique({ where: { id: "singleton" } });
  if (!settings) {
    settings = await prisma.storeSettings.create({ data: { id: "singleton" } });
  }
  return settings;
}

export type StoreSettings = Awaited<ReturnType<typeof getSettings>>;

export function countingStatuses(settings: StoreSettings): OrderStatus[] {
  return parseJsonArray<OrderStatus>(settings.countingStatuses);
}

// Whether the storefront can currently accept a new order at all (master gates).
export function orderingGate(settings: StoreSettings): {
  open: boolean;
  reason?: string;
} {
  if (settings.maintenanceMode) {
    return { open: false, reason: "The store is under maintenance. Please check back soon." };
  }
  if (!settings.storeOpen) {
    return { open: false, reason: "দোকান এখন বন্ধ আছে।" };
  }
  if (settings.ordersPaused) {
    return { open: false, reason: settings.pausedMessage };
  }
  if (!settings.acceptOrders) {
    return { open: false, reason: "We are not accepting orders right now." };
  }
  return { open: true };
}
