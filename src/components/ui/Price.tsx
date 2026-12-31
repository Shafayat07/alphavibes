import { formatPrice, discountPercent } from "@/lib/utils";
import { cn } from "@/lib/utils";

export function Price({
  price,
  salePrice,
  size = "md",
  className,
}: {
  price: number;
  salePrice?: number | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const onSale = salePrice != null && salePrice < price;
  const sizes = {
    sm: "text-sm",
    md: "text-base",
    lg: "text-2xl",
  };
  return (
    <span className={cn("inline-flex items-baseline gap-2", className)}>
      <span className={cn("font-semibold text-ink", sizes[size])}>
        {formatPrice(onSale ? salePrice! : price)}
      </span>
      {onSale && (
        <>
          <span className={cn("text-ink-muted line-through", size === "lg" ? "text-base" : "text-xs")}>
            {formatPrice(price)}
          </span>
          <span className="text-2xs font-semibold text-sale">
            −{discountPercent(price, salePrice)}%
          </span>
        </>
      )}
    </span>
  );
}
