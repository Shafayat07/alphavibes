import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, createSession } from "@/lib/auth";

const schema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  phone: z.string().max(20).optional(),
  password: z.string().min(6).max(100),
});

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Invalid details" }, { status: 400 });
  const { name, email, phone, password } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (existing) return NextResponse.json({ ok: false, error: "An account with this email already exists." }, { status: 409 });

  const user = await prisma.user.create({
    data: { name, email: email.toLowerCase(), phone: phone || null, passwordHash: await hashPassword(password), role: "CUSTOMER" },
  });
  await createSession({ id: user.id, email: user.email, name: user.name, role: "CUSTOMER" });
  return NextResponse.json({ ok: true });
}
