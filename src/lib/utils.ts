import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const CURRENCY = process.env.NEXT_PUBLIC_CURRENCY || "৳";

export function formatPrice(amount: number, withSymbol = true): string {
  const rounded = Math.round(amount);
  const formatted = new Intl.NumberFormat("en-BD").format(rounded);
  return withSymbol ? `${CURRENCY}${formatted}` : formatted;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function discountPercent(price: number, salePrice?: number | null): number {
  if (!salePrice || salePrice >= price || price <= 0) return 0;
  return Math.round(((price - salePrice) / price) * 100);
}

export function effectivePrice(product: { price: number; salePrice?: number | null }): number {
  return product.salePrice != null && product.salePrice < product.price
    ? product.salePrice
    : product.price;
}

// Safe JSON parse for stringified arrays/objects stored in SQLite text columns.
export function parseJsonArray<T = string>(value?: string | null): T[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export function parseJson<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

// Store-timezone "today" as YYYY-MM-DD. Bangladesh = UTC+6, no DST.
export function storeDateString(date = new Date()): string {
  const utc = date.getTime() + date.getTimezoneOffset() * 60000;
  const bd = new Date(utc + 6 * 3600000);
  const y = bd.getFullYear();
  const m = String(bd.getMonth() + 1).padStart(2, "0");
  const d = String(bd.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function storeHour(date = new Date()): number {
  const utc = date.getTime() + date.getTimezoneOffset() * 60000;
  const bd = new Date(utc + 6 * 3600000);
  return bd.getHours();
}

let counter = 0;
export function makeOrderNumber(): string {
  const now = new Date();
  const utc = now.getTime() + now.getTimezoneOffset() * 60000;
  const bd = new Date(utc + 6 * 3600000);
  const yy = String(bd.getFullYear()).slice(2);
  const doy = Math.floor(
    (bd.getTime() - new Date(bd.getFullYear(), 0, 0).getTime()) / 86400000
  );
  const rand = Math.floor(1000 + Math.random() * 9000);
  counter = (counter + 1) % 1000;
  return `KDM-${yy}${String(doy).padStart(3, "0")}-${rand}${String(counter).padStart(3, "0")}`;
}

export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
