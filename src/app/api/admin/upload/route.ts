import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { revalidatePath } from "next/cache";

export const dynamic = "force-dynamic";

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];
const MAX_BYTES = 6 * 1024 * 1024; // 6 MB

function extFor(type: string) {
  return { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif", "image/gif": "gif" }[type] || "jpg";
}

// Save a file either to Vercel Blob (production/serverless) or to the local
// public/ folder (local dev without a Blob token). Returns a public URL.
async function saveFile(buffer: Buffer, folder: "uploads" | "brand", filename: string, contentType: string): Promise<string> {
  const key = `${folder}/${filename}`;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import("@vercel/blob");
    const blob = await put(key, buffer, { access: "public", contentType, addRandomSuffix: false });
    return blob.url;
  }
  // local-disk fallback
  const dir = path.join(process.cwd(), "public", folder);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, filename), buffer);
  return `/${folder}/${filename}`;
}

export async function POST(req: NextRequest) {
  let admin;
  try {
    admin = await requireAdmin();
  } catch {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const form = await req.formData();
  const file = form.get("file");
  const kind = (form.get("kind") as string) || "product"; // product | brand
  const productId = form.get("productId") as string | null;
  const slot = (form.get("slot") as string) || "logo"; // logo | cover

  if (!(file instanceof Blob)) return NextResponse.json({ ok: false, error: "No file" }, { status: 400 });
  if (!ALLOWED.includes(file.type)) return NextResponse.json({ ok: false, error: "Unsupported file type" }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ ok: false, error: "File too large (max 6 MB)" }, { status: 400 });

  const buffer = Buffer.from(await file.arrayBuffer());
  const ext = extFor(file.type);

  try {
    if (kind === "brand") {
      const url = await saveFile(buffer, "brand", `${slot}-${Date.now()}.${ext}`, file.type);
      await prisma.storeSettings.upsert({
        where: { id: "singleton" },
        update: slot === "cover" ? { coverUrl: url } : { logoUrl: url },
        create: { id: "singleton", ...(slot === "cover" ? { coverUrl: url } : { logoUrl: url }) },
      });
      await logAudit({ userId: admin.id, action: "brand.upload", summary: `Uploaded ${slot} image` });
      revalidatePath("/");
      revalidatePath("/admin/content");
      return NextResponse.json({ ok: true, url });
    }

    // product image
    const url = await saveFile(buffer, "uploads", `${randomUUID()}.${ext}`, file.type);
    if (productId) {
      const count = await prisma.productImage.count({ where: { productId } });
      await prisma.productImage.create({ data: { productId, url, alt: "", sortOrder: count } });
      revalidatePath(`/admin/products/${productId}`);
    }
    return NextResponse.json({ ok: true, url });
  } catch (e) {
    return NextResponse.json({ ok: false, error: "Upload failed" }, { status: 500 });
  }
}

// Remove a product image (and its blob, if stored on Vercel Blob)
export async function DELETE(req: NextRequest) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const id = req.nextUrl.searchParams.get("imageId");
  if (!id) return NextResponse.json({ ok: false }, { status: 400 });
  const img = await prisma.productImage.findUnique({ where: { id } });
  await prisma.productImage.delete({ where: { id } }).catch(() => {});
  if (img) {
    if (process.env.BLOB_READ_WRITE_TOKEN && img.url.includes("blob.vercel-storage.com")) {
      try {
        const { del } = await import("@vercel/blob");
        await del(img.url);
      } catch {}
    }
    revalidatePath(`/admin/products/${img.productId}`);
  }
  return NextResponse.json({ ok: true });
}
