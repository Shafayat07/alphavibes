import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = await prisma.page.findUnique({ where: { slug } });
  return { title: page?.title || "Page" };
}

export default async function ContentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await prisma.page.findUnique({ where: { slug } });
  if (!page || !page.isPublished) notFound();

  return (
    <div className="container-wide max-w-3xl py-14">
      <h1 className="font-display text-4xl font-semibold tracking-tight">{page.title}</h1>
      <div className="prose mt-6 max-w-none whitespace-pre-line leading-relaxed text-ink-soft">{page.content}</div>
    </div>
  );
}
