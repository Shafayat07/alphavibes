import type { Prisma, PrismaClient } from "@prisma/client";
import { prisma } from "./prisma";
import { parseJsonArray } from "./utils";

type Db = PrismaClient | Prisma.TransactionClient;

export type ShippingOption = {
  zoneId: string;
  zoneName: string;
  rateId: string;
  method: string;
  label: string;
  fee: number;
  codFee: number;
  freeThreshold: number | null;
  etaMin: number | null;
  etaMax: number | null;
};

// Resolve the shipping zone for a division/district. Falls back to the default zone.
export async function resolveZone(db: Db, division: string, district?: string) {
  const zones = await db.shippingZone.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    include: { rates: { where: { isActive: true } } },
  });

  // exact district match first, then division match, then default
  let match = zones.find((z) => parseJsonArray(z.districts).includes(district || ""));
  if (!match) match = zones.find((z) => parseJsonArray(z.divisions).includes(division));
  if (!match) match = zones.find((z) => z.isDefault);
  if (!match) match = zones[0];
  return match ?? null;
}

// All shipping options for a destination, with express filtered by settings.
export async function getShippingOptions(
  division: string,
  district: string | undefined,
  opts: { expressEnabled: boolean; deliveryEnabled: boolean }
): Promise<ShippingOption[]> {
  if (!opts.deliveryEnabled) return [];
  const zone = await resolveZone(prisma, division, district);
  if (!zone) return [];
  return zone.rates
    .filter((r) => (r.method === "express" ? opts.expressEnabled : true))
    .map((r) => ({
      zoneId: zone.id,
      zoneName: zone.name,
      rateId: r.id,
      method: r.method,
      label: r.label,
      fee: r.fee,
      codFee: r.codFee,
      freeThreshold: r.freeThreshold,
      etaMin: r.etaMin,
      etaMax: r.etaMax,
    }));
}

// Compute the effective shipping fee for a chosen rate given subtotal & COD.
export function computeShippingFee(
  rate: { fee: number; codFee: number; freeThreshold: number | null },
  subtotal: number,
  isCOD: boolean,
  globalFreeThreshold?: number | null
): number {
  const threshold = rate.freeThreshold ?? globalFreeThreshold ?? null;
  let fee = rate.fee;
  if (threshold != null && subtotal >= threshold) fee = 0;
  if (isCOD) fee += rate.codFee;
  return Math.max(0, fee);
}
