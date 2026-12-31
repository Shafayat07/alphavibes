import Link from "next/link";
import { ArrowRight, Truck, RefreshCw, ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getHomeData } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { ProductGrid } from "@/components/product/ProductGrid";
import { Reveal } from "@/components/store/Reveal";
import { BrandMedia } from "@/components/store/BrandMedia";
import { SafeImage } from "@/components/product/SafeImage";

export const dynamic = "force-dynamic";

function SectionHead({ eyebrow, title, href }: { eyebrow?: string; title: string; href?: string }) {
  return (
    <div className="mb-8 flex items-end justify-between gap-4">
      <Reveal>
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h2>
      </Reveal>
      {href && (
        <Link href={href} className="link-underline hidden shrink-0 items-center gap-1 text-sm font-medium text-ink-soft hover:text-ink sm:flex">
          View all <ArrowRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}

export default async function HomePage() {
  const [{ newArrivals, bestSellers, saleProducts, featured }, settings, catRows] = await Promise.all([
    getHomeData(),
    getSettings(),
    prisma.category.findMany({
      where: { isActive: true, products: { some: { isPublished: true } } },
      orderBy: { sortOrder: "asc" },
      select: {
        name: true,
        slug: true,
        imageUrl: true,
        products: {
          where: { isPublished: true },
          orderBy: { isFeatured: "desc" },
          take: 1,
          select: { images: { take: 1, orderBy: { sortOrder: "asc" }, select: { url: true } } },
        },
      },
    }),
  ]);
  const catThumbs = catRows.map((c) => ({
    name: c.name,
    slug: c.slug,
    image: c.imageUrl || c.products[0]?.images[0]?.url || null,
  }));

  const topRow = (newArrivals.length ? newArrivals : featured).slice(0, 8);
  const logoSrc = settings.logoUrl || "/brand/logo.png";
  const coverSrc = settings.coverUrl || "/brand/cover.png";

  return (
    <div>
      {/* ===== HERO — the brand cover, clean and full-width ===== */}
      <section className="relative">
        <BrandMedia
          src={coverSrc}
          alt="Alpha Vibes — Men's Fashion"
          eager
          className="h-[44vh] min-h-[260px] w-full bg-paper object-contain sm:h-[58vh] sm:max-h-[640px]"
          fallback={
            <div className="flex h-[56vh] min-h-[320px] w-full flex-col items-center justify-center bg-paper-warm text-center">
              <p className="eyebrow">Men’s Fashion · Dhaka</p>
              <h1 className="mt-3 font-display text-6xl font-bold uppercase leading-[0.9] sm:text-8xl">
                <span className="block">Alpha</span>
                <span className="block text-cognac-400">Vibes</span>
              </h1>
              <p className="mt-4 text-sm uppercase tracking-[0.3em] text-ink-soft">Wear Your Vibe</p>
            </div>
          }
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-paper to-transparent" />
      </section>

      {/* intro + CTAs */}
      <section className="container-wide -mt-2 pb-2 pt-8 text-center sm:pt-10">
        <Reveal>
          <p className="eyebrow">Wear your vibe</p>
          <h1 className="mx-auto mt-3 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
            Premium men’s fashion, made for everyday confidence.
          </h1>
          <p className="mx-auto mt-3 max-w-md text-ink-soft">
            Tees, hoodies, shirts, jackets and more — good clothes, good mood.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/new" className="btn-primary px-8">Shop new arrivals <ArrowRight className="h-4 w-4" /></Link>
            <Link href="/sale" className="btn-outline px-8">Shop sale</Link>
          </div>
        </Reveal>
      </section>

      {/* thin trust row */}
      <section className="container-wide">
        <div className="grid grid-cols-1 gap-4 rounded-2xl border border-ink/10 bg-paper-card px-6 py-5 sm:grid-cols-3">
          {[
            { icon: Truck, title: "Fast delivery", desc: "1–4 days nationwide" },
            { icon: ShieldCheck, title: "Cash on delivery", desc: "Pay when it arrives" },
            { icon: RefreshCw, title: "Easy exchange", desc: "7-day returns" },
          ].map((f) => (
            <div key={f.title} className="flex items-center justify-center gap-3 text-center sm:justify-start sm:text-left">
              <f.icon className="h-5 w-5 shrink-0 text-cognac-400" />
              <div>
                <p className="text-sm font-medium">{f.title}</p>
                <p className="text-xs text-ink-muted">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ===== CATEGORIES — image-led, DB-driven (only categories with products) ===== */}
      {catThumbs.length > 0 && (
      <section className="container-wide section-y">
        <SectionHead eyebrow="Shop by category" title="Browse the collection" />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-6">
          {catThumbs.map((c, i) => (
            <Reveal key={c.slug} delay={i * 60}>
              <Link href={`/category/${c.slug}`} className="group block">
                <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-paper-warm">
                  {c.image ? (
                    <SafeImage
                      src={c.image}
                      alt={c.name}
                      fill
                      sizes="(max-width:768px) 50vw, 16vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="font-display text-xs font-bold uppercase tracking-widest2 text-cognac-400/60">Alpha Vibes</span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-between p-3">
                    <span className="font-display text-sm font-semibold uppercase tracking-wide text-white">{c.name}</span>
                    <ArrowRight className="h-4 w-4 text-white transition-transform group-hover:translate-x-0.5" />
                  </div>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>
      )}

      {/* ===== NEW ARRIVALS ===== */}
      {topRow.length > 0 && (
        <section className="container-wide pb-4">
          <SectionHead eyebrow="Fresh drops" title="New arrivals" href="/new" />
          <Reveal>
            <ProductGrid products={topRow} priorityCount={4} />
          </Reveal>
        </section>
      )}

      {/* ===== BEST SELLERS ===== */}
      {bestSellers.length > 0 && (
        <section className="container-wide section-y">
          <SectionHead eyebrow="Crowd favourites" title="Best sellers" href="/search?sort=best_selling" />
          <Reveal>
            <ProductGrid products={bestSellers.slice(0, 8)} />
          </Reveal>
        </section>
      )}

      {/* ===== SALE ===== */}
      {saleProducts.length > 0 && (
        <section className="border-y border-ink/10 bg-paper-warm section-y">
          <div className="container-wide">
            <SectionHead eyebrow="Limited time" title="On sale now" href="/sale" />
            <Reveal>
              <ProductGrid products={saleProducts.slice(0, 8)} />
            </Reveal>
          </div>
        </section>
      )}

      {/* ===== BRAND STATEMENT ===== */}
      <section className="container-wide section-y">
        <Reveal>
          <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
            <BrandMedia
              src={logoSrc}
              alt="Alpha Vibes"
              className="h-20 w-20 rounded-full object-contain"
              fallback={<span className="font-display text-xl font-bold uppercase tracking-tight text-cognac-400">Alpha Vibes</span>}
            />
            <h3 className="mt-6 text-2xl font-semibold tracking-tight sm:text-3xl">More than just clothes</h3>
            <p className="mt-3 max-w-lg text-ink-soft">
              Every piece is chosen to help you show up sharper — confident fits, honest prices, and a wardrobe
              that moves with you.
            </p>
            <Link href="/new" className="btn-primary mt-7 px-8">Explore the collection <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
