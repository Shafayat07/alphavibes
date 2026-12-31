import bcrypt from "bcryptjs";
import { prisma } from "./prisma";

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-");
}
const U = (id: string) => `https://images.unsplash.com/photo-${id}?w=900&q=80&auto=format&fit=crop`;

// Wipe + load the Alpha Vibes catalogue. Safe to run on the server (uses the
// shared Prisma client / DATABASE_URL). Called by `npm run db:seed` and the
// one-time /api/setup endpoint.
export async function seedDatabase() {
  await prisma.$transaction([
    prisma.inventoryMovement.deleteMany(),
    prisma.notifyRequest.deleteMany(),
    prisma.orderStatusHistory.deleteMany(),
    prisma.paymentTransaction.deleteMany(),
    prisma.payment.deleteMany(),
    prisma.orderItem.deleteMany(),
    prisma.order.deleteMany(),
    prisma.cartItem.deleteMany(),
    prisma.cart.deleteMany(),
    prisma.wishlistItem.deleteMany(),
    prisma.wishlist.deleteMany(),
    prisma.recentlyViewed.deleteMany(),
    prisma.review.deleteMany(),
    prisma.collectionProduct.deleteMany(),
    prisma.collection.deleteMany(),
    prisma.productImage.deleteMany(),
    prisma.productVariant.deleteMany(),
    prisma.product.deleteMany(),
    prisma.category.deleteMany(),
    prisma.brand.deleteMany(),
    prisma.color.deleteMany(),
    prisma.size.deleteMany(),
    prisma.promotionUsage.deleteMany(),
    prisma.promotion.deleteMany(),
    prisma.shippingRate.deleteMany(),
    prisma.shippingZone.deleteMany(),
    prisma.paymentMethod.deleteMany(),
    prisma.banner.deleteMany(),
    prisma.page.deleteMany(),
    prisma.faq.deleteMany(),
    prisma.auditLog.deleteMany(),
    prisma.address.deleteMany(),
    prisma.user.deleteMany(),
  ]);

  await prisma.storeSettings.upsert({
    where: { id: "singleton" },
    update: {},
    create: {
      id: "singleton",
      storeName: "ALPHA VIBES",
      currency: "৳",
      supportPhone: "+880 1700-000000",
      supportEmail: "hello@alphavibes.com",
      logoUrl: "/brand/logo.webp",
      coverUrl: "/brand/cover.webp",
      maxOrdersPerDay: 80,
      maxOrdersPerHour: 20,
      maxQtyPerOrder: 10,
      maxProductsPerOrder: 8,
      maxQtyPerProduct: 5,
      maxQtyPerVariant: 4,
      minOrderValue: 300,
      freeShippingThreshold: 3000,
    },
  });

  const admin = await prisma.user.create({
    data: { email: "admin@alphavibes.com", passwordHash: await bcrypt.hash("admin123", 10), name: "Alpha Admin", role: "ADMIN", phone: "+8801700000000" },
  });
  const customer = await prisma.user.create({
    data: { email: "customer@alphavibes.com", passwordHash: await bcrypt.hash("password123", 10), name: "Rakib Hasan", role: "CUSTOMER", phone: "+8801811111111" },
  });
  await prisma.address.create({
    data: { userId: customer.id, label: "Home", fullName: "Rakib Hasan", phone: "+8801811111111", division: "Dhaka", district: "Dhaka", area: "Uttara", address: "House 9, Sector 7, Uttara", isDefault: true },
  });

  const colorData: [string, string][] = [
    ["Maroon", "#5c1a2b"], ["Olive", "#5b6238"], ["Grey", "#9a9a9a"], ["Teal", "#1f7a6e"],
    ["Green", "#2f7d3a"], ["Black", "#141414"], ["White", "#f0f0f0"], ["Navy", "#22314f"], ["Sand", "#d8c4a0"],
  ];
  const colors = Object.fromEntries(
    await Promise.all(colorData.map(async ([name, hex], i) => [name, await prisma.color.create({ data: { name, hex, sortOrder: i } })]))
  ) as Record<string, { id: string }>;

  const sizeData: [string, number][] = [["S", 0], ["M", 1], ["L", 2], ["XL", 3], ["XXL", 4], ["OS", 5]];
  const sizes = Object.fromEntries(
    await Promise.all(sizeData.map(async ([label, sortOrder]) => [label, await prisma.size.create({ data: { label, system: "ALPHA", sortOrder } })]))
  ) as Record<string, { id: string }>;

  const brand = await prisma.brand.create({ data: { name: "Alpha Vibes", slug: "alpha-vibes", isFeatured: true, description: "Alpha Vibes — men's fashion." } });

  const catDefs = [
    ["T-Shirts", "t-shirts"], ["Hoodies", "hoodies"], ["Shirts", "shirts"],
    ["Jackets", "jackets"], ["Pants", "pants"], ["Accessories", "accessories"],
  ];
  const cats: Record<string, { id: string }> = {};
  for (const [i, [name, slug]] of catDefs.entries()) {
    cats[slug] = await prisma.category.create({ data: { name, slug, gender: "men", showInNav: true, sortOrder: i } });
  }

  type Def = {
    name: string; cat: string; price: number; sale?: number; colors: string[];
    sizes: string[]; image: string | null; featured?: boolean; best?: boolean; newArr?: boolean; material?: string;
  };
  const APPAREL = ["S", "M", "L", "XL"];
  const products: Def[] = [
    { name: "Just Do It Vibe Tank", cat: "t-shirts", price: 690, sale: 550, colors: ["Maroon"], sizes: APPAREL, image: "/products/tank-justdoit.png", best: true, newArr: true, material: "Cotton blend jersey" },
    { name: "Phenomenal Camping Tank", cat: "t-shirts", price: 690, colors: ["Olive"], sizes: APPAREL, image: "/products/tank-camping.png", newArr: true, material: "100% cotton" },
    { name: "Chicago Bulls Tank", cat: "t-shirts", price: 750, colors: ["Grey"], sizes: APPAREL, image: "/products/tank-bulls.png", best: true, material: "Cotton blend" },
    { name: "Deutscher Football Tank", cat: "t-shirts", price: 720, colors: ["Teal"], sizes: APPAREL, image: "/products/tank-football.png", featured: true, material: "Dry-fit jersey" },
    { name: "Klassiker Classic Tank", cat: "t-shirts", price: 690, sale: 590, colors: ["Green"], sizes: APPAREL, image: "/products/tank-klassiker.png", material: "100% cotton" },
    { name: "Jumpman 23 Tank", cat: "t-shirts", price: 790, colors: ["Green"], sizes: APPAREL, image: "/products/tank-jordan23.png", featured: true, best: true, material: "Cotton blend" },
    { name: "Essential Oversized Hoodie", cat: "hoodies", price: 1490, colors: ["Black", "Olive"], sizes: APPAREL, image: U("1556821840-3a63f95609a7"), newArr: true, material: "Fleece-back cotton" },
    { name: "Gold Crest Pullover Hoodie", cat: "hoodies", price: 1650, sale: 1390, colors: ["Black"], sizes: APPAREL, image: U("1620799140408-edc6dcb6d633"), featured: true, best: true, material: "Heavyweight cotton" },
    { name: "Classic Oxford Shirt", cat: "shirts", price: 1290, colors: ["White", "Navy"], sizes: APPAREL, image: U("1596755094514-f87e34085b2c"), material: "Oxford cotton" },
    { name: "Checked Flannel Shirt", cat: "shirts", price: 1390, colors: ["Maroon"], sizes: APPAREL, image: U("1588359348347-9bc6cbbb689e"), newArr: true, material: "Brushed flannel" },
    { name: "Alpha Bomber Jacket", cat: "jackets", price: 2490, colors: ["Black"], sizes: APPAREL, image: U("1551028719-00167b16eac5"), featured: true, material: "Nylon shell" },
    { name: "Washed Denim Jacket", cat: "jackets", price: 2290, colors: ["Navy"], sizes: APPAREL, image: U("1543076447-215ad9ba6923"), best: true, material: "Cotton denim" },
    { name: "Tactical Cargo Joggers", cat: "pants", price: 1290, colors: ["Black", "Olive"], sizes: APPAREL, image: U("1552902865-b72c031ac5ea"), best: true, newArr: true, material: "Stretch cotton" },
    { name: "Slim Chino Pants", cat: "pants", price: 1390, colors: ["Sand", "Navy"], sizes: APPAREL, image: U("1473966968600-fa801b869a1a"), material: "Cotton twill" },
    { name: "Embroidered Logo Cap", cat: "accessories", price: 590, colors: ["Black"], sizes: ["OS"], image: U("1588850561407-ed78c282e89b"), newArr: true, material: "Cotton twill" },
    { name: "Alpha Canvas Tote", cat: "accessories", price: 690, colors: ["Black"], sizes: ["OS"], image: U("1591561954557-26941169b49e"), material: "Heavy canvas" },
  ];

  const createdFeatured: string[] = [];
  for (const [i, def] of products.entries()) {
    const sku = `AV-${1001 + i}`;
    const product = await prisma.product.create({
      data: {
        name: def.name, slug: slugify(def.name), sku, brandId: brand.id, categoryId: cats[def.cat].id, gender: "men",
        description: `${def.name} by Alpha Vibes — ${def.material || "premium fabric"} with a clean, confident fit. Good clothes, good mood.`,
        specs: JSON.stringify([
          { label: "Fabric", value: def.material || "Premium cotton" },
          { label: "Fit", value: "Regular" },
          { label: "Care", value: "Machine wash cold" },
          { label: "Origin", value: "Made in Bangladesh" },
        ]),
        material: def.material, price: def.price, salePrice: def.sale ?? null,
        isPublished: true, isFeatured: !!def.featured, isBestSeller: !!def.best, isNewArrival: !!def.newArr,
        maxPerOrder: 5, soldCount: Math.floor(Math.random() * 120),
        ratingAvg: 4 + Math.random(), ratingCount: 4 + Math.floor(Math.random() * 60),
      },
    });
    if (def.image) await prisma.productImage.create({ data: { productId: product.id, url: def.image, alt: def.name, sortOrder: 0 } });

    let vi = 0;
    for (const colorName of def.colors) {
      for (const sizeLabel of def.sizes) {
        const roll = (i + vi) % 6;
        const stock = roll === 0 ? 0 : roll === 1 ? 2 : 4 + ((vi * 3 + i) % 14);
        await prisma.productVariant.create({
          data: { productId: product.id, colorId: colors[colorName].id, sizeId: sizes[sizeLabel].id, sku: `${sku}-${colorName.slice(0, 2).toUpperCase()}-${sizeLabel}`, stock },
        });
        vi++;
      }
    }
    await prisma.review.create({ data: { productId: product.id, authorName: "Verified Buyer", rating: 5, comment: "Great quality and fit. Highly recommend!" } });
    if (def.featured) createdFeatured.push(product.id);
  }

  const coll = await prisma.collection.create({ data: { name: "Vibe Picks", slug: "vibe-picks", showOnHome: true, description: "Our current favourites.", sortOrder: 0 } });
  for (const [i, id] of createdFeatured.entries()) {
    await prisma.collectionProduct.create({ data: { collectionId: coll.id, productId: id, sortOrder: i } });
  }

  await prisma.banner.createMany({
    data: [
      { title: "Wear Your Vibe", subtitle: "Men's Fashion", imageUrl: "/brand/cover.png", ctaLabel: "Shop new", linkUrl: "/new", placement: "hero", sortOrder: 0 },
      { title: "Season Sale", subtitle: "Limited time", imageUrl: U("1441984904996-e0b6ba687e04"), ctaLabel: "Shop sale", linkUrl: "/sale", placement: "promo", sortOrder: 0 },
    ],
  });

  await prisma.paymentMethod.createMany({
    data: [
      { code: "cod", name: "Cash on Delivery", isCOD: true, isEnabled: true, sortOrder: 0, description: "Pay in cash when your order arrives.", minOrder: 300, maxOrder: 8000, instructions: "Please keep the exact amount ready for the delivery agent." },
      { code: "bkash", name: "bKash", isCOD: false, isEnabled: true, sortOrder: 1, description: "Pay instantly with bKash.", instructions: "Send payment to bKash Merchant 01700-000000 and enter the TrxID." },
      { code: "nagad", name: "Nagad", isCOD: false, isEnabled: true, sortOrder: 2, description: "Pay with Nagad.", instructions: "Send payment to Nagad Merchant 01700-000000 and enter the TrxID." },
      { code: "card", name: "Card", isCOD: false, isEnabled: true, sortOrder: 3, description: "Visa, Mastercard & Amex." },
      { code: "sslcommerz", name: "SSLCommerz", isCOD: false, isEnabled: false, sortOrder: 4, description: "All-in-one online payment gateway." },
    ],
  });

  const insideDhaka = await prisma.shippingZone.create({ data: { name: "Inside Dhaka", divisions: JSON.stringify(["Dhaka"]), districts: JSON.stringify(["Dhaka"]), sortOrder: 0 } });
  const outsideDhaka = await prisma.shippingZone.create({ data: { name: "Outside Dhaka", divisions: JSON.stringify([]), districts: JSON.stringify([]), sortOrder: 1, isDefault: true } });
  await prisma.shippingRate.createMany({
    data: [
      { zoneId: insideDhaka.id, method: "standard", label: "Standard Delivery", fee: 60, codFee: 10, freeThreshold: 3000, etaMin: 1, etaMax: 2 },
      { zoneId: insideDhaka.id, method: "express", label: "Express Delivery", fee: 120, codFee: 10, etaMin: 0, etaMax: 1 },
      { zoneId: outsideDhaka.id, method: "standard", label: "Standard Delivery", fee: 120, codFee: 20, freeThreshold: 3000, etaMin: 2, etaMax: 4 },
      { zoneId: outsideDhaka.id, method: "express", label: "Express Delivery", fee: 200, codFee: 20, etaMin: 1, etaMax: 2 },
    ],
  });

  await prisma.promotion.createMany({
    data: [
      { name: "Welcome 10%", code: "WELCOME10", type: "PERCENT", value: 10, scope: "ALL", minOrder: 1000, maxDiscount: 500, perCustomerLimit: 1, isActive: true },
      { name: "Free Shipping", code: "FREESHIP", type: "FREE_SHIPPING", value: 0, scope: "ALL", minOrder: 1500, isActive: true },
    ],
  });

  await prisma.page.createMany({
    data: [
      { slug: "about", title: "About Alpha Vibes", content: "Alpha Vibes is a Dhaka-based men's fashion label. Good clothes, good mood — we help you wear your vibe with premium everyday pieces at honest prices.", showInFooter: true, sortOrder: 0 },
      { slug: "shipping-policy", title: "Shipping Policy", content: "We deliver nationwide. Inside Dhaka: 1–2 days. Outside Dhaka: 2–4 days. Free delivery on orders over ৳3,000.", showInFooter: true, sortOrder: 1 },
      { slug: "returns", title: "Returns & Exchange", content: "Unworn items with tags can be exchanged within 7 days of delivery.", showInFooter: true, sortOrder: 2 },
      { slug: "size-guide", title: "Size Guide", content: "Our tees and tanks fit true to size (S, M, L, XL). If you're between sizes, size up for a relaxed fit.", showInFooter: true, sortOrder: 3 },
      { slug: "contact", title: "Contact Us", content: "Message us on Facebook or call +880 1700-000000.", showInFooter: true, sortOrder: 4 },
    ],
  });

  await prisma.faq.createMany({
    data: [
      { question: "How do I choose the right size?", answer: "Check the Size Guide on each product. Our pieces fit true to size.", sortOrder: 0 },
      { question: "What payment methods do you accept?", answer: "Cash on Delivery, bKash, Nagad and cards.", sortOrder: 1 },
      { question: "How long does delivery take?", answer: "1–2 days inside Dhaka and 2–4 days outside Dhaka.", sortOrder: 2 },
      { question: "Can I exchange an item?", answer: "Yes — unworn items with tags can be exchanged within 7 days.", sortOrder: 3 },
    ],
  });

  return { ok: true };
}
