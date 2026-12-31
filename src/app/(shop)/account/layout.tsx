import { redirect } from "next/navigation";
import Link from "next/link";
import { User, Package, MapPin, Heart, Clock } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { LogoutButton } from "@/components/store/LogoutButton";

const NAV = [
  { href: "/account", label: "Overview", icon: User },
  { href: "/account/orders", label: "Orders", icon: Package },
  { href: "/account/addresses", label: "Addresses", icon: MapPin },
  { href: "/wishlist", label: "Wishlist", icon: Heart },
];

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?redirect=/account");

  return (
    <div className="container-wide py-10">
      <h1 className="mb-8 font-display text-3xl font-semibold">My account</h1>
      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className="h-fit">
          <div className="card p-4">
            <p className="px-3 text-sm font-medium">{user.name}</p>
            <p className="px-3 text-xs text-ink-muted">{user.email}</p>
            <nav className="mt-4 space-y-1">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-ink-soft hover:bg-paper-warm hover:text-ink">
                  <n.icon className="h-4 w-4" /> {n.label}
                </Link>
              ))}
            </nav>
            <div className="mt-4 border-t border-ink/10 pt-2">
              <LogoutButton className="btn-ghost w-full justify-start px-3 text-sm" />
            </div>
          </div>
        </aside>
        <div>{children}</div>
      </div>
    </div>
  );
}
