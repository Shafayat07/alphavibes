"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

export type CartLineClient = {
  itemId: string;
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  image: string | null;
  colorName: string;
  sizeLabel: string;
  unitPrice: number;
  originalPrice: number;
  quantity: number;
  available: number;
  inStock: boolean;
  lineTotal: number;
};

type CartState = {
  lines: CartLineClient[];
  subtotal: number;
  itemCount: number;
  loading: boolean;
  open: boolean;
  setOpen: (v: boolean) => void;
  refresh: () => Promise<void>;
  add: (variantId: string, quantity?: number) => Promise<{ ok: boolean; error?: string }>;
  update: (itemId: string, quantity: number) => Promise<void>;
  remove: (itemId: string) => Promise<void>;
};

const CartContext = createContext<CartState | null>(null);

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}

async function post(action: string, payload: Record<string, unknown>) {
  const res = await fetch("/api/cart/mutate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...payload }),
  });
  return res.json();
}

export function CartProvider({
  children,
  initialCount = 0,
}: {
  children: React.ReactNode;
  initialCount?: number;
}) {
  const [lines, setLines] = useState<CartLineClient[]>([]);
  const [subtotal, setSubtotal] = useState(0);
  const [itemCount, setItemCount] = useState(initialCount);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const apply = (data: { lines?: CartLineClient[]; subtotal?: number; itemCount?: number }) => {
    if (data.lines) setLines(data.lines);
    if (data.subtotal != null) setSubtotal(data.subtotal);
    if (data.itemCount != null) setItemCount(data.itemCount);
  };

  const refresh = useCallback(async () => {
    const res = await fetch("/api/cart");
    const data = await res.json();
    apply(data);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const add: CartState["add"] = async (variantId, quantity = 1) => {
    setLoading(true);
    const data = await post("add", { variantId, quantity });
    setLoading(false);
    if (data.ok) {
      apply(data);
      setOpen(true);
      return { ok: true };
    }
    return { ok: false, error: data.error };
  };

  const update: CartState["update"] = async (itemId, quantity) => {
    const data = await post("update", { itemId, quantity });
    if (data.ok) apply(data);
  };

  const remove: CartState["remove"] = async (itemId) => {
    const data = await post("remove", { itemId });
    if (data.ok) apply(data);
  };

  return (
    <CartContext.Provider
      value={{ lines, subtotal, itemCount, loading, open, setOpen, refresh, add, update, remove }}
    >
      {children}
    </CartContext.Provider>
  );
}
