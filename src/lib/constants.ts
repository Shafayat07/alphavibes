// Centralized "enum-like" constants & domain vocabulary.
// SQLite has no enums — these are the single source of truth used across
// the app for validation and display.

export const ROLES = ["CUSTOMER", "STAFF", "MANAGER", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];
export const ADMIN_ROLES: Role[] = ["ADMIN", "MANAGER", "STAFF"];

export const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "PACKED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "RETURNED",
  "FAILED",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

// Statuses that release/restore stock when an order enters them.
export const STOCK_RELEASING_STATUSES: OrderStatus[] = [
  "CANCELLED",
  "RETURNED",
  "FAILED",
];

export const PAYMENT_STATUSES = [
  "PENDING",
  "PAID",
  "PARTIALLY_PAID",
  "FAILED",
  "REFUNDED",
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const GENDERS = ["men", "women", "kids", "unisex"] as const;
export type Gender = (typeof GENDERS)[number];

export const CUSTOMER_TYPES = ["regular", "vip", "wholesale"] as const;

export const OUT_OF_STOCK_BEHAVIORS = ["hide", "show_disabled", "notify"] as const;

export const PROMO_TYPES = [
  "PERCENT",
  "FIXED",
  "BUY_X_GET_Y",
  "FREE_SHIPPING",
] as const;

export const PROMO_SCOPES = ["ALL", "PRODUCT", "CATEGORY", "BRAND"] as const;

// Bangladesh divisions (used for shipping zones & address selection)
export const DIVISIONS = [
  "Dhaka",
  "Chattogram",
  "Khulna",
  "Rajshahi",
  "Sylhet",
  "Barishal",
  "Rangpur",
  "Mymensingh",
] as const;

// A representative subset of districts per division for the checkout selector.
export const DISTRICTS: Record<string, string[]> = {
  Dhaka: ["Dhaka", "Gazipur", "Narayanganj", "Tangail", "Manikganj", "Munshiganj", "Narsingdi"],
  Chattogram: ["Chattogram", "Cox's Bazar", "Cumilla", "Feni", "Noakhali", "Bandarban"],
  Khulna: ["Khulna", "Jashore", "Satkhira", "Bagerhat", "Kushtia"],
  Rajshahi: ["Rajshahi", "Bogura", "Pabna", "Natore", "Sirajganj"],
  Sylhet: ["Sylhet", "Moulvibazar", "Habiganj", "Sunamganj"],
  Barishal: ["Barishal", "Bhola", "Patuakhali", "Pirojpur"],
  Rangpur: ["Rangpur", "Dinajpur", "Kurigram", "Gaibandha"],
  Mymensingh: ["Mymensingh", "Jamalpur", "Netrokona", "Sherpur"],
};

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; tone: string }
> = {
  PENDING: { label: "Pending", tone: "amber" },
  CONFIRMED: { label: "Confirmed", tone: "blue" },
  PROCESSING: { label: "Processing", tone: "blue" },
  PACKED: { label: "Packed", tone: "indigo" },
  SHIPPED: { label: "Shipped", tone: "violet" },
  DELIVERED: { label: "Delivered", tone: "green" },
  CANCELLED: { label: "Cancelled", tone: "red" },
  RETURNED: { label: "Returned", tone: "orange" },
  FAILED: { label: "Failed", tone: "red" },
};

export const PAYMENT_STATUS_META: Record<PaymentStatus, { label: string; tone: string }> = {
  PENDING: { label: "Pending", tone: "amber" },
  PAID: { label: "Paid", tone: "green" },
  PARTIALLY_PAID: { label: "Partially Paid", tone: "blue" },
  FAILED: { label: "Failed", tone: "red" },
  REFUNDED: { label: "Refunded", tone: "orange" },
};

export const GUEST_CART_COOKIE = "kdm_cart";
export const SESSION_COOKIE = "kdm_session";
