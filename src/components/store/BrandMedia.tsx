"use client";

import { useState } from "react";

// Renders a brand image (logo/cover) from /public. If the file hasn't been
// added yet, it fails gracefully to `fallback` instead of a broken image.
// Uses a plain <img> so a missing local file never throws in Next/Image.
export function BrandMedia({
  src,
  alt,
  className,
  fallback = null,
  eager = false,
}: {
  src: string;
  alt: string;
  className?: string;
  fallback?: React.ReactNode;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) return <>{fallback}</>;
  // eslint-disable-next-line @next/next/no-img-element
  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading={eager ? "eager" : "lazy"}
      onError={() => setFailed(true)}
    />
  );
}
