import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const schema = z.object({
  productId: z.string(),
  variantId: z.string().optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });
  const user = await getCurrentUser();
  await prisma.notifyRequest.create({
    data: {
      productId: parsed.data.productId,
      variantId: parsed.data.variantId || null,
      userId: user?.id || null,
      email: parsed.data.email || user?.email || null,
      phone: parsed.data.phone || null,
    },
  });
  return NextResponse.json({ ok: true });
}
