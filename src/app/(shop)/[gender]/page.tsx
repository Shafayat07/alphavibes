import { notFound } from "next/navigation";
import { ProductListingView } from "@/components/product/ProductListingView";
import { GENDERS } from "@/lib/constants";

const TITLES: Record<string, { title: string; eyebrow: string; desc: string }> = {
  men: { title: "Men", eyebrow: "Collection", desc: "Sneakers, formal shoes, boots and more — built for everyday." },
  women: { title: "Women", eyebrow: "Collection", desc: "Elevated everyday styles, from sneakers to heels." },
  kids: { title: "Kids", eyebrow: "Collection", desc: "Playful, durable footwear for growing feet." },
  accessories: { title: "Accessories", eyebrow: "Collection", desc: "Bags, belts and care essentials to complete the look." },
};

export default async function GenderPage({
  params,
  searchParams,
}: {
  params: Promise<{ gender: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { gender } = await params;
  const sp = await searchParams;
  const genderKey = gender === "accessories" ? "unisex" : gender;
  if (!GENDERS.includes(genderKey as (typeof GENDERS)[number]) && gender !== "accessories") notFound();
  const meta = TITLES[gender] || { title: gender, eyebrow: "Collection", desc: "" };

  return (
    <ProductListingView
      title={meta.title}
      eyebrow={meta.eyebrow}
      description={meta.desc}
      baseFilters={{ gender: genderKey }}
      searchParams={sp}
    />
  );
}
