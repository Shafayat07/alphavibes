"use client";

import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { wishlist, STORE_EVENT } from "@/lib/client-store";
import { cn } from "@/lib/utils";

export function WishlistButton({
  productId,
  variant = "icon",
  className,
}: {
  productId: string;
  variant?: "icon" | "button";
  className?: string;
}) {
  const [active, setActive] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setActive(wishlist.has(productId));
    const onChange = () => setActive(wishlist.has(productId));
    window.addEventListener(STORE_EVENT, onChange);
    return () => window.removeEventListener(STORE_EVENT, onChange);
  }, [productId]);

  const toggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setActive(wishlist.toggle(productId));
  };

  if (variant === "button") {
    return (
      <button type="button" onClick={toggle} className={cn("btn-outline", className)}>
        <Heart className={cn("h-4 w-4", mounted && active && "fill-sale text-sale")} />
        {mounted && active ? "In wishlist" : "Add to wishlist"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Toggle wishlist"
      className={cn(
        "grid h-9 w-9 place-items-center rounded-full bg-paper-card/90 text-ink shadow-card backdrop-blur transition hover:scale-105",
        className
      )}
    >
      <Heart className={cn("h-4 w-4", mounted && active && "fill-sale text-sale")} />
    </button>
  );
}
