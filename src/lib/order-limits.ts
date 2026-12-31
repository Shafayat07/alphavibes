import type { Prisma, PrismaClient } from "@prisma/client";
import { prisma } from "./prisma";
import { getSettings, countingStatuses, orderingGate, type StoreSettings } from "./settings";
import { storeDateString } from "./utils";

type Db = PrismaClient | Prisma.TransactionClient;

export type OrderCapacity = {
  open: boolean;
  reason?: string;
  dailyLimit: number | null;
  dailyUsed: number;
  dailyRemaining: number | null;
  hourlyLimit: number | null;
  hourlyUsed: number;
  pendingLimit: number | null;
  pendingUsed: number;
};

// Count orders placed today that count toward the limit (by configurable status).
async function countTodayOrders(db: Db, settings: StoreSettings): Promise<number> {
  const statuses = countingStatuses(settings);
  return db.order.count({
    where: { placedDate: storeDateString(), status: { in: statuses } },
  });
}

async function countLastHourOrders(db: Db, settings: StoreSettings): Promise<number> {
  const statuses = countingStatuses(settings);
  const since = new Date(Date.now() - 60 * 60 * 1000);
  return db.order.count({
    where: { createdAt: { gte: since }, status: { in: statuses } },
  });
}

async function countPending(db: Db): Promise<number> {
  return db.order.count({ where: { status: "PENDING" } });
}

// Full capacity snapshot for admin dashboards & storefront gating.
export async function getOrderCapacity(db: Db = prisma): Promise<OrderCapacity> {
  const settings = await getSettings();
  const gate = orderingGate(settings);

  const [dailyUsed, hourlyUsed, pendingUsed] = await Promise.all([
    countTodayOrders(db, settings),
    countLastHourOrders(db, settings),
    countPending(db),
  ]);

  const dailyLimit = settings.maxOrdersPerDay ?? null;
  const dailyRemaining =
    dailyLimit == null ? null : Math.max(0, dailyLimit - dailyUsed);

  let open = gate.open;
  let reason = gate.reason;

  if (open && dailyLimit != null && dailyUsed >= dailyLimit) {
    open = false;
    reason = settings.limitReachedMessage;
  }
  if (open && settings.maxOrdersPerHour != null && hourlyUsed >= settings.maxOrdersPerHour) {
    open = false;
    reason = "এই ঘণ্টার অর্ডার সীমা পূর্ণ হয়েছে। একটু পরে আবার চেষ্টা করুন।";
  }
  if (open && settings.maxPendingOrders != null && pendingUsed >= settings.maxPendingOrders) {
    open = false;
    reason = "এই মুহূর্তে প্রচুর অর্ডার প্রক্রিয়া হচ্ছে। একটু পরে আবার চেষ্টা করুন।";
  }

  return {
    open,
    reason,
    dailyLimit,
    dailyUsed,
    dailyRemaining,
    hourlyLimit: settings.maxOrdersPerHour ?? null,
    hourlyUsed,
    pendingLimit: settings.maxPendingOrders ?? null,
    pendingUsed,
  };
}

// Per-customer / per-day product limit check.
export async function customerDailyProductQty(
  db: Db,
  productId: string,
  userId?: string | null,
  phone?: string | null
): Promise<number> {
  if (!userId && !phone) return 0;
  const orders = await db.order.findMany({
    where: {
      placedDate: storeDateString(),
      status: { notIn: ["CANCELLED", "FAILED", "RETURNED"] },
      OR: [
        ...(userId ? [{ userId }] : []),
        ...(phone ? [{ customerPhone: phone }] : []),
      ],
    },
    select: { items: { where: { productId }, select: { quantity: true } } },
  });
  return orders.reduce(
    (sum, o) => sum + o.items.reduce((s, i) => s + i.quantity, 0),
    0
  );
}
