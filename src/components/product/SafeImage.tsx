"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

// next/image that falls back to a branded placeholder tile if the file is
// missing (e.g. product photos not uploaded yet), instead of a broken icon.
export function SafeImage(props: ImageProps) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-paper-warm to-paper-card">
        <span className="font-display text-xs font-bold uppercase tracking-widest2 text-cognac-400/60">
          Alpha Vibes
        </span>
      </div>
    );
  }
  return <Image {...props} onError={() => setFailed(true)} />;
}
