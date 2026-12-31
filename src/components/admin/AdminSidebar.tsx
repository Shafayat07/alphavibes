"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard, Package, Boxes, ShoppingCart, Users, CreditCard,
  Tag, Truck, Settings, FileText, ScrollText, Menu, X, Store,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV: { section: string; items: { href: string; label: string; icon: typeof Package }[] }[] = [
  { section: "", items: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard }] },
  {
    section: "Catalog",
    items: [
      { href: "/admin/products", label: "Products", icon: Package },
      { href: "/admin/taxonomy", label: "Categories & Brands", icon: Boxes },
      { href: "/admin/inventory", label: "Inventory", icon: Boxes },
    ],
  },
  {
    section: "Sales",
    items: [
      { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
      { href: "/admin/customers", label: "Customers", icon: Users },
    ],
  },
  {
    section: "Configuration",
    items: [
      { href: "/admin/order-control", label: "Order Control", icon: Store },
      { href: "/admin/payments", label: "Payment Methods", icon: CreditCard },
      { href: "/admin/shipping", label: "Shipping", icon: Truck },
      { href: "/admin/promotions", label: "Promotions", icon: Tag },
      { href: "/admin/settings", label: "Store Settings", icon: Settings },
    ],
  },
  {
    section: "Content",
    items: [
      { href: "/admin/content", label: "Banners & Pages", icon: FileText },
      { href: "/admin/audit", label: "Audit Log", icon: ScrollText },
    ],
  },
];

export function AdminSidebar({ userName }: { userName: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  const nav = (
    <nav className="space-y-6">
      {NAV.map((group) => (
        <div key={group.section || "top"}>
          {group.section && (
            <p className="mb-2 px-3 text-2xs font-semibold uppercase tracking-widest2 text-ink-muted">{group.section}</p>
          )}
          <div className="space-y-0.5">
            {group.items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-colors",
                  isActive(item.href) ? "bg-ink text-paper" : "text-ink-soft hover:bg-ink/5"
                )}
              >
                <item.icon className="h-4 w-4" /> {item.label}
              </Link>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <>
      {/* mobile top bar */}
      <div className="flex items-center justify-between border-b border-ink/10 bg-paper-card px-4 py-3 lg:hidden">
        <Link href="/admin" className="font-display text-lg font-bold uppercase tracking-tight">Alpha <span className="text-cognac-400">Vibes</span></Link>
        <button onClick={() => setOpen(true)} aria-label="Menu"><Menu className="h-5 w-5" /></button>
      </div>

      {/* desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-ink/10 bg-paper-card lg:block">
        <div className="sticky top-0 flex h-screen flex-col">
          <div className="border-b border-ink/10 px-5 py-5">
            <Link href="/admin" className="font-display text-xl font-bold uppercase tracking-tight">Alpha <span className="text-cognac-400">Vibes</span></Link>
            <p className="text-2xs uppercase tracking-widest2 text-ink-muted">Admin console</p>
          </div>
          <div className="thin-scroll flex-1 overflow-y-auto p-3">{nav}</div>
          <div className="border-t border-ink/10 px-5 py-4 text-xs">
            <p className="font-medium text-ink">{userName}</p>
            <Link href="/" className="text-cognac-600 hover:underline">← Back to store</Link>
          </div>
        </div>
      </aside>

      {/* mobile drawer */}
      <div className={cn("fixed inset-0 z-50 bg-ink/40 lg:hidden", open ? "" : "hidden")} onClick={() => setOpen(false)} />
      <aside className={cn("fixed left-0 top-0 z-50 h-full w-72 bg-paper-card p-4 shadow-lift transition-transform lg:hidden", open ? "translate-x-0" : "-translate-x-full")}>
        <div className="mb-4 flex items-center justify-between">
          <span className="font-display text-lg font-semibold">KADAM Admin</span>
          <button onClick={() => setOpen(false)} aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        <div className="thin-scroll max-h-[85vh] overflow-y-auto">{nav}</div>
      </aside>
    </>
  );
}
