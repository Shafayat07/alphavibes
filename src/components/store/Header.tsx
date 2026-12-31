"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, Search, User, Heart, ShoppingBag, X, ChevronRight } from "lucide-react";
import { useCart } from "./CartProvider";
import { SearchOverlay } from "./SearchOverlay";
import { useScrollLock } from "@/lib/use-scroll-lock";
import { cn } from "@/lib/utils";

type NavCat = { name: string; slug: string; gender: string | null; children: { name: string; slug: string }[] };

const STATIC_LINKS = [
  { name: "New Arrivals", href: "/new" },
  { name: "Sale", href: "/sale", accent: true },
];

export function Header({
  categories,
  user,
}: {
  categories: NavCat[];
  user: { name: string; role: string } | null;
}) {
  const { itemCount, setOpen } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [expandedCat, setExpandedCat] = useState<string | null>(null);
  useScrollLock(mobileOpen);

  return (
    <>
      {/* announcement strip */}
      <div className="border-b border-ink/10 bg-paper-warm text-ink-soft">
        <div className="container-wide flex items-center justify-center gap-2 py-2 text-2xs uppercase tracking-widest2">
          <span className="hidden sm:inline">Wear your vibe</span>
          <span className="hidden text-ink-muted sm:inline">·</span>
          Free delivery over ৳3,000
          <span className="text-ink-muted">·</span>
          Cash on delivery
        </div>
      </div>

      <header className="sticky top-0 z-40 border-b border-ink/10 bg-paper/85 backdrop-blur-md">
        <div className="container-wide flex h-16 items-center justify-between gap-4">
          {/* left: mobile menu + logo */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-full p-2 hover:bg-ink/10 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link href="/" className="flex shrink-0 items-center gap-1.5">
              <span className="font-display text-2xl font-bold uppercase leading-none tracking-tight text-ink">Alpha</span>
              <span className="font-display text-2xl font-bold uppercase leading-none tracking-tight text-cognac-400">Vibes</span>
            </Link>
          </div>

          {/* desktop nav */}
          <nav className="hidden items-center gap-6 lg:flex lg:ml-8 lg:mr-auto">
            {categories.map((cat) => (
              <div key={cat.slug} className="group relative">
                <Link
                  href={`/category/${cat.slug}`}
                  className="flex items-center py-5 text-sm font-medium text-ink transition-colors hover:text-cognac-600"
                >
                  {cat.name}
                </Link>
                {cat.children.length > 0 && (
                  <div className="invisible absolute left-0 top-full w-56 rounded-2xl border border-ink/10 bg-paper-card p-2 opacity-0 shadow-lift transition-all group-hover:visible group-hover:opacity-100">
                    {cat.children.map((child) => (
                      <Link
                        key={child.slug}
                        href={`/category/${child.slug}`}
                        className="block rounded-xl px-3 py-2 text-sm text-ink-soft hover:bg-paper-warm hover:text-ink"
                      >
                        {child.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {STATIC_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "py-5 text-sm font-medium transition-colors hover:text-cognac-600",
                  l.accent ? "text-sale" : "text-ink"
                )}
              >
                {l.name}
              </Link>
            ))}
          </nav>

          {/* right icons */}
          <div className="flex items-center gap-1">
            <button onClick={() => setSearchOpen(true)} className="rounded-full p-2 hover:bg-ink/5" aria-label="Search">
              <Search className="h-5 w-5" />
            </button>
            <Link
              href={user ? "/account" : "/login"}
              className="hidden rounded-full p-2 hover:bg-ink/5 sm:block"
              aria-label="Account"
            >
              <User className="h-5 w-5" />
            </Link>
            <Link href="/wishlist" className="hidden rounded-full p-2 hover:bg-ink/5 sm:block" aria-label="Wishlist">
              <Heart className="h-5 w-5" />
            </Link>
            <button onClick={() => setOpen(true)} className="relative rounded-full p-2 hover:bg-ink/5" aria-label="Cart">
              <ShoppingBag className="h-5 w-5" />
              {itemCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-cognac-500 px-1 text-[10px] font-semibold text-paper">
                  {itemCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />

      {/* mobile drawer */}
      <div
        className={cn(
          "fixed inset-0 z-50 bg-ink/40 backdrop-blur-sm transition-opacity lg:hidden",
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
        )}
        onClick={() => setMobileOpen(false)}
      />
      <aside
        className={cn(
          "fixed left-0 top-0 z-50 flex h-full w-[85%] max-w-sm flex-col bg-paper shadow-lift transition-transform duration-300 lg:hidden",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex items-center justify-between border-b border-ink/10 px-5 py-4">
          <span className="font-display text-xl font-bold uppercase tracking-tight">Alpha <span className="text-cognac-400">Vibes</span></span>
          <button onClick={() => setMobileOpen(false)} aria-label="Close" className="rounded-full p-1 hover:bg-ink/5">
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="thin-scroll flex-1 overflow-y-auto p-3">
          {categories.map((cat) => (
            <div key={cat.slug} className="border-b border-ink/5">
              <div className="flex items-center">
                <Link
                  href={`/category/${cat.slug}`}
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 py-3 pl-3 text-base font-medium"
                >
                  {cat.name}
                </Link>
                {cat.children.length > 0 && (
                  <button
                    onClick={() => setExpandedCat(expandedCat === cat.slug ? null : cat.slug)}
                    className="p-3"
                    aria-label="Expand"
                  >
                    <ChevronRight className={cn("h-4 w-4 transition-transform", expandedCat === cat.slug && "rotate-90")} />
                  </button>
                )}
              </div>
              {expandedCat === cat.slug && (
                <div className="pb-2 pl-6">
                  {cat.children.map((child) => (
                    <Link
                      key={child.slug}
                      href={`/category/${child.slug}`}
                      onClick={() => setMobileOpen(false)}
                      className="block py-2 text-sm text-ink-soft"
                    >
                      {child.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
          {STATIC_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setMobileOpen(false)}
              className={cn("block border-b border-ink/5 py-3 pl-3 text-base font-medium", l.accent && "text-sale")}
            >
              {l.name}
            </Link>
          ))}
        </nav>
        <div className="border-t border-ink/10 p-4">
          <Link href={user ? "/account" : "/login"} onClick={() => setMobileOpen(false)} className="btn-outline w-full">
            <User className="h-4 w-4" /> {user ? "My account" : "Sign in"}
          </Link>
        </div>
      </aside>
    </>
  );
}
