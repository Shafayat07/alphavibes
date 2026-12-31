import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { productCardSelect } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const ids = (req.nextUrl.searchParams.get("ids") || "").split(",").filter(Boolean).slice(0, 12);
  if (ids.length === 0) return NextResponse.json({ products: [] });
  const products = await prisma.product.findMany({
    where: { id: { in: ids }, isPublished: true },
    select: productCardSelect,
  });
  // preserve requested order
  const map = new Map(products.map((p) => [p.id, p]));
  return NextResponse.json({ products: ids.map((id) => map.get(id)).filter(Boolean) });
}
