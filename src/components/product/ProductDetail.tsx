"use client";

import { useMemo, useState, useEffect } from "react";
import Image from "next/image";
import { SafeImage } from "./SafeImage";
import { useRouter } from "next/navigation";
import { Minus, Plus, Truck, RefreshCw, Ruler, ChevronDown, Bell, Check } from "lucide-react";
import { useCart } from "@/components/store/CartProvider";
import { WishlistButton } from "@/components/store/WishlistButton";
import { Price } from "@/components/ui/Price";
import { StarRating } from "@/components/ui/StarRating";
import { recentlyViewed } from "@/lib/client-store";
import { formatPrice, cn } from "@/lib/utils";

type Variant = {
  id: string;
  stock: number;
  maxPerOrder: number | null;
  color: { id: string; name: string; hex: string };
  size: { id: string; label: string; sortOrder: number };
};

type Props = {
  product: {
    id: string;
    name: string;
    sku: string;
    price: number;
    salePrice: number | null;
    description: string | null;
    material: string | null;
    ratingAvg: number;
    ratingCount: number;
    maxPerOrder: number | null;
    onlinePaymentOnly: boolean;
    brand: { name: string; slug: string } | null;
    images: { url: string; alt: string | null }[];
    variants: Variant[];
    specs: { label: string; value: string }[];
  };
};

export function ProductDetail({ product }: Props) {
  const { add, setOpen } = useCart();
  const router = useRouter();

  const colors = useMemo(() => {
    const map = new Map<string, { id: string; name: string; hex: string }>();
    for (const v of product.variants) if (!map.has(v.color.id)) map.set(v.color.id, v.color);
    return [...map.values()];
  }, [product.variants]);

  const [colorId, setColorId] = useState<string>(colors[0]?.id ?? "");
  const [sizeId, setSizeId] = useState<string>("");
  const [qty, setQty] = useState(1);
  const [activeImg, setActiveImg] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [zoomPos, setZoomPos] = useState({ x: 50, y: 50 });
  const [msg, setMsg] = useState<{ type: "error" | "ok"; text: string } | null>(null);
  const [adding, setAdding] = useState(false);
  const [notified, setNotified] = useState(false);

  useEffect(() => {
    recentlyViewed.push(product.id);
  }, [product.id]);

  const sizesForColor = useMemo(
    () =>
      product.variants
        .filter((v) => v.color.id === colorId)
        .sort((a, b) => a.size.sortOrder - b.size.sortOrder),
    [product.variants, colorId]
  );

  const selectedVariant = sizesForColor.find((v) => v.size.id === sizeId) || null;
  const maxQty = selectedVariant
    ? Math.min(selectedVariant.stock, selectedVariant.maxPerOrder ?? product.maxPerOrder ?? 99)
    : 99;

  useEffect(() => {
    setSizeId("");
    setQty(1);
  }, [colorId]);

  const handleAdd = async (buyNow = false) => {
    if (!selectedVariant) {
      setMsg({ type: "error", text: "Please select a size." });
      return;
    }
    setAdding(true);
    const res = await add(selectedVariant.id, qty);
    setAdding(false);
    if (!res.ok) {
      setMsg({ type: "error", text: res.error || "Could not add to cart." });
      return;
    }
    setMsg({ type: "ok", text: "Added to your bag." });
    if (buyNow) {
      setOpen(false);
      router.push("/checkout");
    }
  };

  const notifyMe = async () => {
    await fetch("/api/notify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId: product.id, variantId: selectedVariant?.id }),
    }).catch(() => {});
    setNotified(true);
  };

  const totalStock = product.variants.reduce((s, v) => s + v.stock, 0);

  return (
    <>
    <div className="grid gap-8 lg:grid-cols-2 lg:gap-10">
      {/* GALLERY */}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:gap-4">
        <div className="flex gap-3 sm:flex-col">
          {product.images.map((img, i) => (
            <button
              key={i}
              onMouseEnter={() => setActiveImg(i)}
              onClick={() => setActiveImg(i)}
              className={cn(
                "relative h-16 w-14 shrink-0 overflow-hidden rounded-lg border-2 sm:h-20 sm:w-16",
                activeImg === i ? "border-cognac-500" : "border-transparent"
              )}
            >
              <SafeImage src={img.url} alt={img.alt || product.name} fill className="object-cover" sizes="64px" />
            </button>
          ))}
        </div>
        <div
          className="relative aspect-[4/5] flex-1 cursor-zoom-in overflow-hidden rounded-2xl bg-paper-warm"
          onMouseEnter={() => setZoom(true)}
          onMouseLeave={() => setZoom(false)}
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setZoomPos({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
          }}
        >
          {product.images[activeImg] ? (
            <SafeImage
              src={product.images[activeImg].url}
              alt={product.images[activeImg].alt || product.name}
              fill
              priority
              sizes="(max-width:1024px) 100vw, 45vw"
              className={cn("object-cover transition-transform duration-200", zoom && "scale-150")}
              style={zoom ? { transformOrigin: `${zoomPos.x}% ${zoomPos.y}%` } : undefined}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-paper-warm to-paper-card">
              <span className="font-display text-sm font-bold uppercase tracking-widest2 text-cognac-400/60">Alpha Vibes</span>
            </div>
          )}
        </div>
      </div>

      {/* INFO */}
      <div className="lg:py-4">
        {product.brand && (
          <p className="text-xs font-semibold uppercase tracking-widest2 text-cognac-400">{product.brand.name}</p>
        )}
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">{product.name}</h1>
        <div className="mt-3 flex items-center gap-4">
          <StarRating value={product.ratingAvg} count={product.ratingCount} />
          <span className="text-xs text-ink-muted">SKU: {product.sku}</span>
        </div>

        <div className="mt-5">
          <Price price={product.price} salePrice={product.salePrice} size="lg" />
        </div>

        {product.description && <p className="mt-5 text-sm leading-relaxed text-ink-soft">{product.description}</p>}

        {/* colours */}
        <div className="mt-7">
          <div className="mb-2 flex items-center justify-between">
            <span className="label mb-0">Colour: {colors.find((c) => c.id === colorId)?.name}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {colors.map((c) => (
              <button
                key={c.id}
                onClick={() => setColorId(c.id)}
                title={c.name}
                className={cn(
                  "grid h-10 w-10 place-items-center rounded-full border-2",
                  colorId === c.id ? "border-cognac-500" : "border-ink/15"
                )}
                style={{ backgroundColor: c.hex }}
              >
                {colorId === c.id && <Check className="h-4 w-4 text-white mix-blend-difference" />}
              </button>
            ))}
          </div>
        </div>

        {/* sizes */}
        <div className="mt-6">
          <div className="mb-2 flex items-center justify-between">
            <span className="label mb-0">Select size</span>
            <button className="flex items-center gap-1 text-xs text-cognac-600 hover:underline">
              <Ruler className="h-3.5 w-3.5" /> Size chart
            </button>
          </div>
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-6">
            {sizesForColor.map((v) => {
              const oos = v.stock <= 0;
              return (
                <button
                  key={v.id}
                  disabled={oos}
                  onClick={() => setSizeId(v.size.id)}
                  className={cn(
                    "relative rounded-xl border py-2.5 text-sm transition",
                    sizeId === v.size.id
                      ? "border-cognac-500 bg-cognac-50 text-cognac-700"
                      : "border-ink/15 hover:border-ink",
                    oos && "cursor-not-allowed border-ink/10 text-ink/30 line-through"
                  )}
                >
                  {v.size.label}
                </button>
              );
            })}
          </div>
          {selectedVariant && selectedVariant.stock > 0 && selectedVariant.stock <= 3 && (
            <p className="mt-2 text-xs text-sale">Only {selectedVariant.stock} left in this size.</p>
          )}
        </div>

        {/* quantity + actions */}
        {selectedVariant && selectedVariant.stock <= 0 ? (
          <div className="mt-7">
            <p className="mb-3 text-sm font-medium text-sale">This size is out of stock.</p>
            <button onClick={notifyMe} disabled={notified} className="btn-outline">
              <Bell className="h-4 w-4" /> {notified ? "We'll notify you" : "Notify me when available"}
            </button>
          </div>
        ) : (
          <div className="mt-7 space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex items-center rounded-full border border-ink/15">
                <button onClick={() => setQty(Math.max(1, qty - 1))} className="grid h-11 w-11 place-items-center hover:text-cognac-600" aria-label="Decrease">
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-10 text-center font-medium">{qty}</span>
                <button
                  onClick={() => setQty(Math.min(maxQty, qty + 1))}
                  disabled={qty >= maxQty}
                  className="grid h-11 w-11 place-items-center hover:text-cognac-600 disabled:opacity-30"
                  aria-label="Increase"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <button onClick={() => handleAdd(false)} disabled={adding} className="btn-primary flex-1">
                {adding ? "Adding…" : "Add to bag"}
              </button>
            </div>
            <div className="flex gap-3">
              <button onClick={() => handleAdd(true)} disabled={adding} className="btn-accent flex-1">
                Buy now
              </button>
              <WishlistButton productId={product.id} variant="button" className="flex-1" />
            </div>
          </div>
        )}

        {msg && (
          <p className={cn("mt-3 text-sm", msg.type === "error" ? "text-sale" : "text-sage-700")}>{msg.text}</p>
        )}
        {product.onlinePaymentOnly && (
          <p className="mt-3 rounded-lg bg-paper-warm px-3 py-2 text-xs text-ink-soft">
            This item is available with online payment only (no Cash on Delivery).
          </p>
        )}

        {/* delivery info */}
        <div className="mt-7 space-y-2 border-t border-ink/10 pt-6 text-sm">
          <p className="flex items-center gap-2 text-ink-soft"><Truck className="h-4 w-4 text-cognac-500" /> Delivery in 1–4 days · Free over ৳3,000</p>
          <p className="flex items-center gap-2 text-ink-soft"><RefreshCw className="h-4 w-4 text-cognac-500" /> Easy 7-day exchange on unworn items</p>
        </div>

        {/* specs accordion */}
        {product.specs.length > 0 && (
          <details className="mt-6 border-t border-ink/10 pt-4" open>
            <summary className="flex cursor-pointer list-none items-center justify-between py-2 font-medium">
              Product details <ChevronDown className="h-4 w-4" />
            </summary>
            <dl className="mt-2 grid gap-2 text-sm">
              {product.specs.map((s) => (
                <div key={s.label} className="flex justify-between border-b border-ink/5 py-1.5">
                  <dt className="text-ink-muted">{s.label}</dt>
                  <dd className="font-medium text-ink">{s.value}</dd>
                </div>
              ))}
            </dl>
          </details>
        )}
      </div>
    </div>

    {/* sticky mobile buy bar */}
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-ink/10 bg-paper/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md lg:hidden">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs text-ink-muted">
            {selectedVariant ? `${colors.find((c) => c.id === colorId)?.name} · Size ${selectedVariant.size.label}` : "Select a size"}
          </p>
          <Price price={product.price} salePrice={product.salePrice} size="sm" />
        </div>
        {selectedVariant && selectedVariant.stock <= 0 ? (
          <button onClick={notifyMe} disabled={notified} className="btn-outline flex-1 py-2.5">
            <Bell className="h-4 w-4" /> {notified ? "Added" : "Notify me"}
          </button>
        ) : (
          <>
            <button onClick={() => handleAdd(false)} disabled={adding} className="btn-outline flex-1 whitespace-nowrap py-2.5">
              Add to bag
            </button>
            <button onClick={() => handleAdd(true)} disabled={adding} className="btn-accent flex-1 whitespace-nowrap py-2.5">
              Buy now
            </button>
          </>
        )}
      </div>
    </div>
    {/* spacer so content isn't hidden behind the bar on mobile */}
    <div className="h-20 lg:hidden" />
    </>
  );
}
