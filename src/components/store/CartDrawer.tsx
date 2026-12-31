"use client";

import Link from "next/link";
import Image from "next/image";
import { X, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useCart } from "./CartProvider";
import { formatPrice } from "@/lib/utils";
import { useScrollLock } from "@/lib/use-scroll-lock";

export function CartDrawer() {
  const { open, setOpen, lines, subtotal, itemCount, update, remove } = useCart();
  useScrollLock(open);

  return (
    <>
      {/* overlay */}
      <div
        className={`fixed inset-0 z-50 bg-ink/40 backdrop-blur-sm transition-opacity ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={() => setOpen(false)}
      />
      {/* panel */}
      <aside
        className={`fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col bg-paper shadow-lift transition-transform duration-300 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <header className="flex items-center justify-between border-b border-ink/10 px-6 py-5">
          <h2 className="font-display text-lg">Your bag ({itemCount})</h2>
          <button onClick={() => setOpen(false)} aria-label="Close" className="rounded-full p-1 hover:bg-ink/5">
            <X className="h-5 w-5" />
          </button>
        </header>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <ShoppingBag className="h-10 w-10 text-ink/30" />
            <p className="text-ink-muted">Your bag is empty.</p>
            <button onClick={() => setOpen(false)} className="btn-primary">
              Continue shopping
            </button>
          </div>
        ) : (
          <>
            <div className="thin-scroll flex-1 space-y-4 overflow-y-auto px-6 py-5">
              {lines.map((line) => (
                <div key={line.itemId} className="flex gap-4">
                  <Link
                    href={`/product/${line.slug}`}
                    onClick={() => setOpen(false)}
                    className="relative h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-paper-warm"
                  >
                    {line.image && <Image src={line.image} alt={line.name} fill className="object-cover" sizes="80px" />}
                  </Link>
                  <div className="flex flex-1 flex-col">
                    <div className="flex justify-between gap-2">
                      <Link href={`/product/${line.slug}`} onClick={() => setOpen(false)} className="text-sm font-medium">
                        {line.name}
                      </Link>
                      <button onClick={() => remove(line.itemId)} aria-label="Remove" className="text-ink-muted hover:text-sale">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {line.colorName} · Size {line.sizeLabel}
                    </p>
                    {!line.inStock && <p className="mt-0.5 text-xs text-sale">Out of stock</p>}
                    <div className="mt-auto flex items-center justify-between pt-2">
                      <div className="flex items-center rounded-full border border-ink/15">
                        <button
                          onClick={() => update(line.itemId, Math.max(1, line.quantity - 1))}
                          className="grid h-8 w-8 place-items-center hover:text-cognac-600"
                          aria-label="Decrease"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-7 text-center text-sm">{line.quantity}</span>
                        <button
                          onClick={() => update(line.itemId, Math.min(line.available, line.quantity + 1))}
                          disabled={line.quantity >= line.available}
                          className="grid h-8 w-8 place-items-center hover:text-cognac-600 disabled:opacity-30"
                          aria-label="Increase"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="text-sm font-semibold">{formatPrice(line.lineTotal)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <footer className="border-t border-ink/10 px-6 py-5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-ink-muted">Subtotal</span>
                <span className="text-lg font-semibold">{formatPrice(subtotal)}</span>
              </div>
              <p className="mt-1 text-xs text-ink-muted">Shipping & discounts calculated at checkout.</p>
              <div className="mt-4 grid gap-2">
                <Link href="/checkout" onClick={() => setOpen(false)} className="btn-primary w-full">
                  Checkout
                </Link>
                <Link href="/cart" onClick={() => setOpen(false)} className="btn-outline w-full">
                  View bag
                </Link>
              </div>
            </footer>
          </>
        )}
      </aside>
    </>
  );
}
