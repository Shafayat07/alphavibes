"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { UploadCloud, X, Loader2, ImageIcon } from "lucide-react";

type ExistingImage = { id: string; url: string };

export function ImageUploader({
  kind,
  productId,
  slot,
  existing = [],
  currentUrl,
  label,
}: {
  kind: "product" | "brand";
  productId?: string;
  slot?: "logo" | "cover";
  existing?: ExistingImage[];
  currentUrl?: string | null;
  label?: string;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(currentUrl || null);

  const upload = async (file: File) => {
    setError(null);
    setBusy(true);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("kind", kind);
    if (productId) fd.append("productId", productId);
    if (slot) fd.append("slot", slot);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const data = await res.json();
    setBusy(false);
    if (data.ok) {
      setPreview(data.url);
      router.refresh();
    } else {
      setError(data.error || "Upload failed");
    }
  };

  const onPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) upload(file);
    e.target.value = "";
  };

  const removeImage = async (id: string) => {
    await fetch(`/api/admin/upload?imageId=${id}`, { method: "DELETE" });
    router.refresh();
  };

  return (
    <div>
      {label && <label className="label">{label}</label>}

      {/* existing product images */}
      {kind === "product" && existing.length > 0 && (
        <div className="mb-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
          {existing.map((img) => (
            <div key={img.id} className="group relative aspect-square overflow-hidden rounded-lg border border-ink/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url} alt="" className="h-full w-full object-cover" />
              <button
                onClick={() => removeImage(img.id)}
                className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-paper/90 text-sale opacity-0 transition-opacity group-hover:opacity-100"
                aria-label="Remove"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* brand single preview */}
      {kind === "brand" && preview && (
        <div className="mb-3 overflow-hidden rounded-xl border border-ink/10 bg-paper-warm p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="" className="mx-auto max-h-32 object-contain" />
        </div>
      )}

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-ink/25 bg-paper-warm px-4 py-6 text-sm text-ink-muted transition-colors hover:border-cognac-500 hover:text-cognac-400"
      >
        {busy ? <Loader2 className="h-6 w-6 animate-spin" /> : <UploadCloud className="h-6 w-6" />}
        <span>{busy ? "Uploading…" : "Click to upload an image"}</span>
        <span className="text-2xs">JPG, PNG or WebP · up to 6 MB</span>
      </button>
      <input ref={inputRef} type="file" accept="image/*" onChange={onPick} className="hidden" />
      {error && <p className="mt-2 text-xs text-sale">{error}</p>}
    </div>
  );
}
