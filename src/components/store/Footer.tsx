import Link from "next/link";
import { Instagram, Facebook } from "lucide-react";
import { NewsletterForm } from "./NewsletterForm";

const FB_URL = "https://www.facebook.com/profile.php?id=61579312448726";

const SHOP_LINKS = [
  { label: "T-Shirts", href: "/category/t-shirts" },
  { label: "Hoodies", href: "/category/hoodies" },
  { label: "Shirts", href: "/category/shirts" },
  { label: "Jackets", href: "/category/jackets" },
  { label: "Pants", href: "/category/pants" },
  { label: "Accessories", href: "/category/accessories" },
];

export function Footer({
  footerPages,
}: {
  footerPages: { slug: string; title: string }[];
}) {
  return (
    <footer className="mt-24 border-t border-ink/10 bg-paper-warm">
      <div className="container-wide grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <span className="font-display text-2xl font-bold uppercase tracking-tight">
            Alpha <span className="text-cognac-400">Vibes</span>
          </span>
          <p className="mt-3 max-w-xs text-sm text-ink-muted">
            Premium men’s fashion from Dhaka. Good clothes, good mood — wear your vibe.
          </p>
          <div className="mt-5 flex gap-3">
            <a
              href={FB_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              className="grid h-9 w-9 place-items-center rounded-full border border-ink/15 hover:border-cognac-500 hover:text-cognac-400"
            >
              <Facebook className="h-4 w-4" />
            </a>
            <a
              href="#"
              aria-label="Instagram"
              className="grid h-9 w-9 place-items-center rounded-full border border-ink/15 hover:border-cognac-500 hover:text-cognac-400"
            >
              <Instagram className="h-4 w-4" />
            </a>
          </div>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-widest2 text-cognac-400">Shop</h4>
          <ul className="mt-4 space-y-2 text-sm text-ink-muted">
            {SHOP_LINKS.map((l) => (
              <li key={l.href}><Link href={l.href} className="hover:text-ink">{l.label}</Link></li>
            ))}
            <li><Link href="/sale" className="hover:text-ink">Sale</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-widest2 text-cognac-400">Help</h4>
          <ul className="mt-4 space-y-2 text-sm text-ink-muted">
            {footerPages.map((p) => (
              <li key={p.slug}>
                <Link href={`/pages/${p.slug}`} className="hover:text-ink">{p.title}</Link>
              </li>
            ))}
            <li><Link href="/faq" className="hover:text-ink">FAQs</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-widest2 text-cognac-400">Join the club</h4>
          <p className="mt-4 text-sm text-ink-muted">New drops & offers, straight to your inbox.</p>
          <NewsletterForm />
        </div>
      </div>

      <div className="border-t border-ink/10">
        <div className="container-wide flex flex-col items-center justify-between gap-3 py-5 text-xs text-ink-muted sm:flex-row">
          <p>© {new Date().getFullYear()} ALPHA VIBES. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <span>Cash on Delivery</span>
            <span>·</span>
            <span>bKash</span>
            <span>·</span>
            <span>Nagad</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
