import { CartProvider } from "@/components/store/CartProvider";
import { CartDrawer } from "@/components/store/CartDrawer";
import { Header } from "@/components/store/Header";
import { Footer } from "@/components/store/Footer";
import { getNavCategories } from "@/lib/catalog";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [categories, user, footerPages] = await Promise.all([
    getNavCategories(),
    getCurrentUser(),
    prisma.page.findMany({
      where: { isPublished: true, showInFooter: true },
      orderBy: { sortOrder: "asc" },
      select: { slug: true, title: true },
    }),
  ]);

  const navCats = categories.map((c) => ({
    name: c.name,
    slug: c.slug,
    gender: c.gender,
    children: c.children.map((ch) => ({ name: ch.name, slug: ch.slug })),
  }));

  return (
    <CartProvider>
      <div className="flex min-h-screen flex-col">
        <Header categories={navCats} user={user ? { name: user.name, role: user.role } : null} />
        <main className="flex-1">{children}</main>
        <Footer footerPages={footerPages} />
      </div>
      <CartDrawer />
    </CartProvider>
  );
}
