import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-");
}

// Curated Unsplash footwear photo IDs (real product-style imagery).
const IMG = (id: string) =>
  `https://images.unsplash.com/photo-${id}?w=900&q=80&auto=format&fit=crop`;

const SHOE_IMAGES = [
  "1542291026-7eec264c27ff",
  "1460353581641-37baddab0fa2",
  "1600185365483-26d7a4cc7519",
  "1595950653106-6c9ebd614d3a",
  "1549298916-b41d501d3772",
  "1608231387042-66d1773070a5",
  "1606107557195-0e29a4b5b4aa",
  "1543163521-1bf539c55dd2",
  "1491553895911-0055eca6402d",
  "1525966222134-fcfa99b8ae77",
  "1600269452121-4f2416e55c28",
  "1584735175315-9d5df23860e6",
  "1595341888016-a392ef81b7de",
  "1560769629-975ec94e6a86",
  "1551107696-a4b0c5a0d9a2",
  "1520256862855-398228c41684",
  "1614252369475-531eba835eb1",
  "1512374382149-233c42b6a83b",
  "1449505278894-297fdb3edbc1",
  "1556906781-9a412961c28c",
];

async function main() {
  console.log("Seeding KADAM store…");

  // ------------------------------------------------------------------ wipe
  // Order matters due to FKs; delete children first.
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

  // -------------------------------------------------------------- settings
  await prisma.storeSettings.upsert({
    where: { id: "singleton" },
    update: {},
    create: {
      id: "singleton",
      storeName: "KADAM",
      currency: "৳",
      supportPhone: "+880 1700-000000",
      supportEmail: "hello@kadam.example",
      maxOrdersPerDay: 50,
      maxOrdersPerHour: 15,
      maxQtyPerOrder: 10,
      maxProductsPerOrder: 8,
      maxQtyPerProduct: 5,
      maxQtyPerVariant: 4,
      minOrderValue: 300,
      freeShippingThreshold: 3000,
    },
  });

  // ------------------------------------------------------------------ users
  const adminPass = await bcrypt.hash("admin123", 10);
  const custPass = await bcrypt.hash("password123", 10);
  const admin = await prisma.user.create({
    data: { email: "admin@kadam.example", passwordHash: adminPass, name: "Store Admin", role: "ADMIN", phone: "+8801700000000" },
  });
  const customer = await prisma.user.create({
    data: { email: "customer@kadam.example", passwordHash: custPass, name: "Ayesha Rahman", role: "CUSTOMER", phone: "+8801811111111" },
  });
  await prisma.address.create({
    data: {
      userId: customer.id, label: "Home", fullName: "Ayesha Rahman", phone: "+8801811111111",
      division: "Dhaka", district: "Dhaka", area: "Dhanmondi", address: "House 12, Road 7, Dhanmondi", isDefault: true,
    },
  });

  // ----------------------------------------------------------- colors/sizes
  const colorData = [
    ["Black", "#1a1a1a"], ["White", "#f5f5f5"], ["Cognac Tan", "#a65a2e"], ["Navy", "#22314f"],
    ["Olive", "#5b6238"], ["Grey", "#8a8a8a"], ["Burgundy", "#5c1a2b"], ["Sand", "#d8c4a0"],
  ];
  const colors = await Promise.all(
    colorData.map(([name, hex], i) => prisma.color.create({ data: { name, hex, sortOrder: i } }))
  );
  const sizeLabels = ["6", "7", "8", "9", "10", "11"];
  const sizes = await Promise.all(
    sizeLabels.map((label, i) => prisma.size.create({ data: { label, system: "UK", sortOrder: i } }))
  );
  const kidSizeLabels = ["1", "2", "3", "4", "5"];
  const kidSizes = await Promise.all(
    kidSizeLabels.map((label, i) => prisma.size.create({ data: { label: `K${label}`, system: "UK", sortOrder: 20 + i } }))
  );

  // --------------------------------------------------------------- brands
  const brandNames = ["Meridian", "Aster & Vale", "Northbound", "Lumen", "Terra Roma", "Kestrel"];
  const brands = await Promise.all(
    brandNames.map((name, i) =>
      prisma.brand.create({
        data: { name, slug: slugify(name), isFeatured: i < 4, sortOrder: i, description: `${name} — crafted footwear.` },
      })
    )
  );

  // ------------------------------------------------------------ categories
  const genders = [
    { name: "Men", gender: "men" },
    { name: "Women", gender: "women" },
    { name: "Kids", gender: "kids" },
    { name: "Accessories", gender: "unisex" },
  ];
  const topCats: Record<string, { id: string }> = {};
  for (const [i, g] of genders.entries()) {
    const c = await prisma.category.create({
      data: { name: g.name, slug: slugify(g.name), gender: g.gender, showInNav: true, sortOrder: i },
    });
    topCats[g.gender] = c;
  }
  const subDefs = [
    ["men", ["Sneakers", "Formal", "Boots", "Sandals", "Loafers"]],
    ["women", ["Sneakers", "Heels", "Flats", "Boots", "Sandals"]],
    ["kids", ["Sneakers", "School", "Sandals"]],
    ["unisex", ["Bags", "Belts", "Socks", "Shoe Care"]],
  ] as const;
  const subCats: Record<string, { id: string; gender: string; name: string }[]> = {};
  for (const [gender, subs] of subDefs) {
    subCats[gender] = [];
    for (const [i, name] of subs.entries()) {
      const c = await prisma.category.create({
        data: {
          name, slug: slugify(`${gender}-${name}`), gender, parentId: topCats[gender].id,
          showInNav: true, sortOrder: i,
        },
      });
      subCats[gender].push({ id: c.id, gender, name });
    }
  }

  // --------------------------------------------------------------- products
  const productDefs: {
    name: string; gender: string; sub: string; price: number; sale?: number;
    featured?: boolean; best?: boolean; newArr?: boolean; onlineOnly?: boolean;
    material?: string; specs?: { label: string; value: string }[];
  }[] = [
    { name: "Aero Runner Knit", gender: "men", sub: "Sneakers", price: 4990, sale: 3990, featured: true, best: true, newArr: true, material: "Engineered knit upper" },
    { name: "Heritage Oxford Brogue", gender: "men", sub: "Formal", price: 6490, sale: 5190, featured: true, material: "Full-grain leather" },
    { name: "Trailhead Chukka Boot", gender: "men", sub: "Boots", price: 7290, best: true, material: "Oiled suede" },
    { name: "Coastline Slide", gender: "men", sub: "Sandals", price: 1990, sale: 1490, newArr: true },
    { name: "Camden Penny Loafer", gender: "men", sub: "Loafers", price: 5590, featured: true, material: "Calf leather" },
    { name: "Cloudstep Court", gender: "women", sub: "Sneakers", price: 4590, sale: 3690, best: true, newArr: true },
    { name: "Aria Block Heel", gender: "women", sub: "Heels", price: 5290, featured: true, onlineOnly: true },
    { name: "Willow Ballet Flat", gender: "women", sub: "Flats", price: 3290, sale: 2490 },
    { name: "Nordic Ankle Boot", gender: "women", sub: "Boots", price: 6890, best: true },
    { name: "Lagoon Strap Sandal", gender: "women", sub: "Sandals", price: 2790, newArr: true },
    { name: "Sprout Play Sneaker", gender: "kids", sub: "Sneakers", price: 2490, sale: 1990, newArr: true },
    { name: "Scholar School Shoe", gender: "kids", sub: "School", price: 2290, best: true },
    { name: "Splash Kids Sandal", gender: "kids", sub: "Sandals", price: 1290 },
    { name: "Voyager Weekender Bag", gender: "unisex", sub: "Bags", price: 5990, sale: 4790, featured: true, material: "Waxed canvas & leather" },
    { name: "Artisan Leather Belt", gender: "unisex", sub: "Belts", price: 1790 },
    { name: "Everyday Crew Socks (3-pack)", gender: "unisex", sub: "Socks", price: 690 },
    { name: "Renew Shoe Care Kit", gender: "unisex", sub: "Shoe Care", price: 1290, newArr: true },
    { name: "Metro Runner Lite", gender: "men", sub: "Sneakers", price: 4290, best: true },
    { name: "Slate Derby Shoe", gender: "men", sub: "Formal", price: 5990, sale: 4790 },
    { name: "Luna Platform Sneaker", gender: "women", sub: "Sneakers", price: 4990, featured: true, newArr: true },
  ];

  let imgCursor = 0;
  const allProducts: { id: string; gender: string; sub: string }[] = [];

  for (const [i, def] of productDefs.entries()) {
    const subCat = subCats[def.gender].find((s) => s.name === def.sub) || subCats[def.gender][0];
    const brand = brands[i % brands.length];
    const sku = `KDM-${String(1001 + i)}`;
    const specs = def.specs || [
      { label: "Upper", value: def.material || "Premium textile" },
      { label: "Sole", value: "Cushioned rubber outsole" },
      { label: "Closure", value: "Lace-up" },
      { label: "Origin", value: "Handcrafted" },
    ];

    const product = await prisma.product.create({
      data: {
        name: def.name,
        slug: slugify(def.name),
        sku,
        brandId: brand.id,
        categoryId: subCat.id,
        gender: def.gender,
        description:
          `The ${def.name} pairs everyday comfort with a considered, modern silhouette. ` +
          `Built with ${def.material || "quality materials"} and a supportive footbed for all-day wear.`,
        specs: JSON.stringify(specs),
        material: def.material,
        price: def.price,
        salePrice: def.sale ?? null,
        isPublished: true,
        isFeatured: !!def.featured,
        isBestSeller: !!def.best,
        isNewArrival: !!def.newArr,
        onlinePaymentOnly: !!def.onlineOnly,
        maxPerOrder: def.gender === "unisex" ? null : 3,
        soldCount: Math.floor(Math.random() * 200),
        ratingAvg: 4 + Math.random(),
        ratingCount: 5 + Math.floor(Math.random() * 90),
      },
    });

    // images (3 per product)
    for (let k = 0; k < 3; k++) {
      await prisma.productImage.create({
        data: {
          productId: product.id,
          url: IMG(SHOE_IMAGES[imgCursor % SHOE_IMAGES.length]),
          alt: `${def.name} view ${k + 1}`,
          sortOrder: k,
        },
      });
      imgCursor++;
    }

    // variants: pick 2-3 colors x sizes with varied stock (some zero)
    const isKid = def.gender === "kids";
    const isAccessory = def.gender === "unisex";
    const productColors = colors.slice(i % 3, (i % 3) + (isAccessory ? 2 : 3));
    const productSizes = isAccessory
      ? [sizes[2]] // one-size-ish for accessories
      : isKid
      ? kidSizes
      : sizes;

    let variantIdx = 0;
    for (const color of productColors) {
      for (const size of productSizes) {
        // deterministic-ish stock: make some zero to demo out-of-stock
        const roll = (i + variantIdx) % 7;
        const stock = roll === 0 ? 0 : roll === 1 ? 2 : 3 + ((variantIdx * 2 + i) % 12);
        await prisma.productVariant.create({
          data: {
            productId: product.id,
            colorId: color.id,
            sizeId: size.id,
            sku: `${sku}-${color.name.slice(0, 2).toUpperCase()}-${size.label}`,
            stock,
          },
        });
        variantIdx++;
      }
    }

    // a couple of reviews
    await prisma.review.create({
      data: { productId: product.id, authorName: "Verified Buyer", rating: 5, comment: "Great fit and quality." },
    });

    allProducts.push({ id: product.id, gender: def.gender, sub: def.sub });
  }

  // ------------------------------------------------------------ collections
  const featuredCollection = await prisma.collection.create({
    data: { name: "Autumn Edit", slug: "autumn-edit", showOnHome: true, description: "Warm tones, timeless shapes.", sortOrder: 0 },
  });
  for (const [i, p] of allProducts.slice(0, 8).entries()) {
    await prisma.collectionProduct.create({
      data: { collectionId: featuredCollection.id, productId: p.id, sortOrder: i },
    });
  }

  // ---------------------------------------------------------------- banners
  await prisma.banner.createMany({
    data: [
      {
        title: "The Autumn Edit",
        subtitle: "Considered footwear for the season ahead",
        imageUrl: IMG("1600185365483-26d7a4cc7519"),
        ctaLabel: "Shop new arrivals",
        linkUrl: "/collections/autumn-edit",
        placement: "hero",
        sortOrder: 0,
      },
      {
        title: "Up to 30% off",
        subtitle: "Selected styles, while stocks last",
        imageUrl: IMG("1543163521-1bf539c55dd2"),
        ctaLabel: "Shop sale",
        linkUrl: "/sale",
        placement: "promo",
        sortOrder: 0,
      },
      {
        title: "Free shipping over ৳3,000",
        imageUrl: IMG("1491553895911-0055eca6402d"),
        placement: "strip",
        sortOrder: 0,
      },
    ],
  });

  // -------------------------------------------------------- payment methods
  await prisma.paymentMethod.createMany({
    data: [
      {
        code: "cod", name: "Cash on Delivery", isCOD: true, isEnabled: true, sortOrder: 0,
        description: "Pay in cash when your order arrives.", minOrder: 500, maxOrder: 5000,
        instructions: "Please keep the exact amount ready for the delivery agent.",
      },
      {
        code: "bkash", name: "bKash", isCOD: false, isEnabled: true, sortOrder: 1,
        description: "Pay instantly with bKash.", extraFeePct: 0,
        instructions: "Send payment to bKash Merchant 01700-000000 and enter the TrxID.",
      },
      {
        code: "nagad", name: "Nagad", isCOD: false, isEnabled: true, sortOrder: 2,
        description: "Pay with Nagad.",
        instructions: "Send payment to Nagad Merchant 01700-000000 and enter the TrxID.",
      },
      {
        code: "card", name: "Card", isCOD: false, isEnabled: true, sortOrder: 3,
        description: "Visa, Mastercard & Amex.",
      },
      {
        code: "sslcommerz", name: "SSLCommerz", isCOD: false, isEnabled: false, sortOrder: 4,
        description: "All-in-one online payment gateway.",
      },
    ],
  });

  // ------------------------------------------------------------ shipping
  const insideDhaka = await prisma.shippingZone.create({
    data: {
      name: "Inside Dhaka", divisions: JSON.stringify(["Dhaka"]), districts: JSON.stringify(["Dhaka"]),
      sortOrder: 0, isDefault: false,
    },
  });
  const outsideDhaka = await prisma.shippingZone.create({
    data: { name: "Outside Dhaka", divisions: JSON.stringify([]), districts: JSON.stringify([]), sortOrder: 1, isDefault: true },
  });
  await prisma.shippingRate.createMany({
    data: [
      { zoneId: insideDhaka.id, method: "standard", label: "Standard Delivery", fee: 60, codFee: 10, freeThreshold: 3000, etaMin: 1, etaMax: 2 },
      { zoneId: insideDhaka.id, method: "express", label: "Express Delivery", fee: 150, codFee: 10, etaMin: 0, etaMax: 1 },
      { zoneId: outsideDhaka.id, method: "standard", label: "Standard Delivery", fee: 120, codFee: 20, freeThreshold: 3000, etaMin: 2, etaMax: 4 },
      { zoneId: outsideDhaka.id, method: "express", label: "Express Delivery", fee: 220, codFee: 20, etaMin: 1, etaMax: 2 },
    ],
  });

  // ---------------------------------------------------------- promotions
  await prisma.promotion.createMany({
    data: [
      {
        name: "Welcome 10%", code: "WELCOME10", type: "PERCENT", value: 10, scope: "ALL",
        minOrder: 1500, maxDiscount: 1000, perCustomerLimit: 1, isActive: true,
      },
      {
        name: "Free Shipping Weekend", code: "FREESHIP", type: "FREE_SHIPPING", value: 0, scope: "ALL",
        minOrder: 2000, isActive: true,
      },
      {
        name: "Season Sale (auto)", type: "PERCENT", value: 5, scope: "ALL",
        isActive: true, isAutomatic: true, minOrder: 5000, maxDiscount: 500,
      },
    ],
  });

  // ---------------------------------------------------------------- pages
  await prisma.page.createMany({
    data: [
      { slug: "about", title: "About KADAM", content: "KADAM is an independent footwear label focused on considered design and everyday comfort.", showInFooter: true, sortOrder: 0 },
      { slug: "shipping-policy", title: "Shipping Policy", content: "We deliver nationwide. Inside Dhaka: 1–2 days. Outside Dhaka: 2–4 days. Free shipping over ৳3,000.", showInFooter: true, sortOrder: 1 },
      { slug: "returns", title: "Returns & Exchange", content: "Unworn items can be exchanged within 7 days of delivery with the original packaging.", showInFooter: true, sortOrder: 2 },
      { slug: "privacy", title: "Privacy Policy", content: "We respect your privacy and never sell your data.", showInFooter: true, sortOrder: 3 },
      { slug: "terms", title: "Terms & Conditions", content: "By using this site you agree to our terms.", showInFooter: true, sortOrder: 4 },
      { slug: "contact", title: "Contact Us", content: "Email hello@kadam.example or call +880 1700-000000.", showInFooter: true, sortOrder: 5 },
    ],
  });

  await prisma.faq.createMany({
    data: [
      { question: "How do I choose the right size?", answer: "Use the size chart on each product page. Our shoes fit true to UK sizing.", sortOrder: 0 },
      { question: "What payment methods do you accept?", answer: "Cash on Delivery, bKash, Nagad and cards, subject to availability.", sortOrder: 1 },
      { question: "How long does delivery take?", answer: "1–2 days inside Dhaka and 2–4 days outside Dhaka.", sortOrder: 2 },
      { question: "Can I return or exchange an item?", answer: "Yes, unworn items can be exchanged within 7 days.", sortOrder: 3 },
    ],
  });

  console.log("✔ Seed complete.");
  console.log("  Admin:    admin@kadam.example / admin123");
  console.log("  Customer: customer@kadam.example / password123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
