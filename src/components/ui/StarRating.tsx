import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function StarRating({ value, count, className }: { value: number; count?: number; className?: string }) {
  const rounded = Math.round(value * 2) / 2;
  return (
    <span className={cn("inline-flex items-center gap-1", className)}>
      <span className="flex">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            className={cn(
              "h-3.5 w-3.5",
              i <= rounded ? "fill-cognac-500 text-cognac-500" : "fill-ink/10 text-ink/20"
            )}
          />
        ))}
      </span>
      {count != null && <span className="text-2xs text-ink-muted">({count})</span>}
    </span>
  );
}
