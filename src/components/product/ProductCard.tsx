import Link from "next/link";
import Image from "next/image";
import { SafeImage } from "./SafeImage";
import { Price } from "@/components/ui/Price";
import { WishlistButton } from "@/components/store/WishlistButton";
import type { ProductCardData } from "@/lib/catalog";
import { discountPercent } from "@/lib/utils";
import { cn } from "@/lib/utils";

export function ProductCard({ product, priority }: { product: ProductCardData; priority?: boolean }) {
  const totalStock = product.variants.reduce((s, v) => s + v.stock, 0);
  const outOfStock = totalStock === 0;
  const disc = discountPercent(product.price, product.salePrice);

  // unique colors
  const colorMap = new Map<string, { name: string; hex: string }>();
  for (const v of product.variants) if (!colorMap.has(v.color.id)) colorMap.set(v.color.id, v.color);
  const colors = [...colorMap.values()];

  const img = product.images[0]?.url;
  const hoverImg = product.images[1]?.url;

  return (
    <div className="group relative">
      <Link href={`/product/${product.slug}`} className="block">
        <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-paper-warm">
          {img ? (
            <SafeImage
              src={img}
              alt={product.images[0]?.alt || product.name}
              fill
              sizes="(max-width:640px) 50vw, (max-width:1024px) 33vw, 22vw"
              priority={priority}
              className={cn(
                "object-cover transition-all duration-700 group-hover:scale-105",
                hoverImg && "group-hover:opacity-0"
              )}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-paper-warm to-paper-card">
              <span className="font-display text-xs font-bold uppercase tracking-widest2 text-cognac-400/60">Alpha Vibes</span>
            </div>
          )}
          {hoverImg && (
            <Image
              src={hoverImg}
              alt=""
              fill
              sizes="(max-width:640px) 50vw, (max-width:1024px) 33vw, 22vw"
              className="object-cover opacity-0 transition-opacity duration-700 group-hover:opacity-100"
            />
          )}

          {/* badges */}
          <div className="absolute left-3 top-3 flex flex-col gap-1.5">
            {disc > 0 && (
              <span className="rounded-full bg-sale px-2.5 py-1 text-2xs font-semibold text-white">
                −{disc}%
              </span>
            )}
            {product.isNewArrival && (
              <span className="rounded-full bg-ink px-2.5 py-1 text-2xs font-semibold text-paper">New</span>
            )}
            {outOfStock && (
              <span className="rounded-full bg-ink/70 px-2.5 py-1 text-2xs font-semibold text-paper">
                Sold out
              </span>
            )}
          </div>
        </div>
      </Link>

      <div className="absolute right-3 top-3">
        <WishlistButton productId={product.id} />
      </div>

      <div className="mt-3 space-y-1">
        {product.brand && (
          <p className="text-2xs font-semibold uppercase tracking-widest2 text-ink-muted">
            {product.brand.name}
          </p>
        )}
        <Link href={`/product/${product.slug}`}>
          <h3 className="line-clamp-1 text-sm font-medium text-ink transition-colors group-hover:text-cognac-600">
            {product.name}
          </h3>
        </Link>
        <Price price={product.price} salePrice={product.salePrice} size="sm" />
        {colors.length > 0 && (
          <div className="flex items-center gap-1 pt-1">
            {colors.slice(0, 5).map((c) => (
              <span
                key={c.name}
                title={c.name}
                className="h-3 w-3 rounded-full border border-ink/15"
                style={{ backgroundColor: c.hex }}
              />
            ))}
            {colors.length > 5 && <span className="text-2xs text-ink-muted">+{colors.length - 5}</span>}
          </div>
        )}
      </div>
    </div>
  );
}
