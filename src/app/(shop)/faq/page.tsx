import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { ChevronDown } from "lucide-react";

export const metadata: Metadata = { title: "FAQs" };

export default async function FaqPage() {
  const faqs = await prisma.faq.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } });

  return (
    <div className="container-wide max-w-3xl py-14">
      <p className="eyebrow mb-2">Help centre</p>
      <h1 className="font-display text-4xl font-semibold tracking-tight">Frequently asked questions</h1>
      <div className="mt-8 divide-y divide-ink/10">
        {faqs.map((f) => (
          <details key={f.id} className="group py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
              {f.question}
              <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">{f.answer}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
