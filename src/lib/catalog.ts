import { prisma } from "./prisma";
import type { Prisma } from "@prisma/client";

export const productCardSelect = {
  id: true,
  name: true,
  slug: true,
  sku: true,
  price: true,
  salePrice: true,
  gender: true,
  isNewArrival: true,
  isBestSeller: true,
  soldCount: true,
  ratingAvg: true,
  ratingCount: true,
  createdAt: true,
  brand: { select: { name: true, slug: true } },
  category: { select: { name: true, slug: true } },
  images: { orderBy: { sortOrder: "asc" }, take: 2, select: { url: true, alt: true } },
  variants: {
    where: { isActive: true },
    select: {
      id: true,
      stock: true,
      color: { select: { id: true, name: true, hex: true } },
      size: { select: { id: true, label: true, sortOrder: true } },
    },
  },
} satisfies Prisma.ProductSelect;

export type ProductCardData = Prisma.ProductGetPayload<{ select: typeof productCardSelect }>;

export type ProductFilters = {
  gender?: string;
  categorySlug?: string;
  brandSlugs?: string[];
  colorIds?: string[];
  sizeIds?: string[];
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  onSale?: boolean;
  minDiscount?: number;
  search?: string;
  sort?: string;
  page?: number;
  perPage?: number;
};

export function buildProductWhere(f: ProductFilters): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = { isPublished: true };
  const and: Prisma.ProductWhereInput[] = [];

  if (f.gender) where.gender = f.gender;

  if (f.categorySlug) {
    and.push({
      OR: [
        { category: { slug: f.categorySlug } },
        { category: { parent: { slug: f.categorySlug } } },
      ],
    });
  }
  if (f.brandSlugs?.length) and.push({ brand: { slug: { in: f.brandSlugs } } });

  if (f.colorIds?.length)
    and.push({ variants: { some: { colorId: { in: f.colorIds }, isActive: true } } });
  if (f.sizeIds?.length)
    and.push({ variants: { some: { sizeId: { in: f.sizeIds }, isActive: true } } });

  if (f.inStock) and.push({ variants: { some: { stock: { gt: 0 }, isActive: true } } });
  if (f.onSale) and.push({ salePrice: { not: null } });

  if (f.search) {
    const q = f.search.trim();
    and.push({
      OR: [
        { name: { contains: q } },
        { sku: { contains: q } },
        { description: { contains: q } },
        { brand: { name: { contains: q } } },
        { category: { name: { contains: q } } },
        { variants: { some: { sku: { contains: q } } } },
        { variants: { some: { color: { name: { contains: q } } } } },
      ],
    });
  }

  // price range uses effective price approximation on base fields
  if (f.minPrice != null || f.maxPrice != null) {
    const priceCond: Prisma.FloatFilter = {};
    if (f.minPrice != null) priceCond.gte = f.minPrice;
    if (f.maxPrice != null) priceCond.lte = f.maxPrice;
    and.push({ OR: [{ salePrice: priceCond }, { AND: [{ salePrice: null }, { price: priceCond }] }] });
  }

  if (and.length) where.AND = and;
  return where;
}

export function buildProductOrderBy(sort?: string): Prisma.ProductOrderByWithRelationInput {
  switch (sort) {
    case "newest":
      return { createdAt: "desc" };
    case "price_asc":
      return { price: "asc" };
    case "price_desc":
      return { price: "desc" };
    case "best_selling":
      return { soldCount: "desc" };
    default:
      return { isFeatured: "desc" };
  }
}

export async function getProducts(f: ProductFilters) {
  const perPage = f.perPage ?? 12;
  const page = Math.max(1, f.page ?? 1);
  const where = buildProductWhere(f);

  let [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      select: productCardSelect,
      orderBy: buildProductOrderBy(f.sort),
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    prisma.product.count({ where }),
  ]);

  // Post-filter by discount % if requested (depends on both price fields)
  if (f.minDiscount) {
    items = items.filter((p) => {
      if (!p.salePrice) return false;
      return ((p.price - p.salePrice) / p.price) * 100 >= f.minDiscount!;
    });
  }

  return { items, total, page, perPage, pages: Math.ceil(total / perPage) };
}

export async function getProductBySlug(slug: string) {
  return prisma.product.findUnique({
    where: { slug },
    include: {
      brand: true,
      category: { include: { parent: true } },
      images: { orderBy: { sortOrder: "asc" } },
      variants: {
        where: { isActive: true },
        include: { color: true, size: true },
        orderBy: { size: { sortOrder: "asc" } },
      },
      reviews: { where: { isApproved: true }, orderBy: { createdAt: "desc" }, take: 10 },
    },
  });
}

export async function getFilterFacets() {
  const [brands, colors, sizes] = await Promise.all([
    prisma.brand.findMany({ orderBy: { name: "asc" }, select: { name: true, slug: true } }),
    prisma.color.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true, hex: true } }),
    prisma.size.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, label: true } }),
  ]);
  return { brands, colors, sizes };
}

// Homepage data in a single batched call.
export async function getHomeData() {
  const [featured, bestSellers, newArrivals, saleProducts, banners, brands, collections] =
    await Promise.all([
      prisma.product.findMany({ where: { isPublished: true, isFeatured: true }, select: productCardSelect, take: 8 }),
      prisma.product.findMany({ where: { isPublished: true, isBestSeller: true }, orderBy: { soldCount: "desc" }, select: productCardSelect, take: 8 }),
      prisma.product.findMany({ where: { isPublished: true, isNewArrival: true }, orderBy: { createdAt: "desc" }, select: productCardSelect, take: 8 }),
      prisma.product.findMany({ where: { isPublished: true, salePrice: { not: null } }, select: productCardSelect, take: 8 }),
      prisma.banner.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
      prisma.brand.findMany({ where: { isFeatured: true }, orderBy: { sortOrder: "asc" } }),
      prisma.collection.findMany({
        where: { isActive: true, showOnHome: true },
        orderBy: { sortOrder: "asc" },
        include: { products: { include: { product: { select: productCardSelect } }, take: 8 } },
      }),
    ]);
  return { featured, bestSellers, newArrivals, saleProducts, banners, brands, collections };
}

export async function getNavCategories() {
  return prisma.category.findMany({
    where: { parentId: null, showInNav: true, isActive: true },
    orderBy: { sortOrder: "asc" },
    include: {
      children: { where: { showInNav: true, isActive: true }, orderBy: { sortOrder: "asc" } },
    },
  });
}
