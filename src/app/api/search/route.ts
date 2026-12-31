import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { effectivePrice } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() || "";
  if (q.length < 2) return NextResponse.json({ products: [], brands: [], categories: [] });

  const [products, brands, categories] = await Promise.all([
    prisma.product.findMany({
      where: {
        isPublished: true,
        OR: [
          { name: { contains: q } },
          { sku: { contains: q } },
          { brand: { name: { contains: q } } },
          { variants: { some: { sku: { contains: q } } } },
        ],
      },
      select: {
        name: true,
        slug: true,
        price: true,
        salePrice: true,
        images: { take: 1, orderBy: { sortOrder: "asc" }, select: { url: true } },
        brand: { select: { name: true } },
      },
      take: 6,
    }),
    prisma.brand.findMany({ where: { name: { contains: q } }, select: { name: true, slug: true }, take: 4 }),
    prisma.category.findMany({
      where: { name: { contains: q }, isActive: true },
      select: { name: true, slug: true },
      take: 4,
    }),
  ]);

  return NextResponse.json({
    products: products.map((p) => ({
      name: p.name,
      slug: p.slug,
      brand: p.brand?.name ?? null,
      price: effectivePrice(p),
      image: p.images[0]?.url ?? null,
    })),
    brands,
    categories,
  });
}
