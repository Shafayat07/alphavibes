import { NextResponse } from "next/server";
import { getCartDetail } from "@/lib/cart";

export const dynamic = "force-dynamic";

export async function GET() {
  const { lines, subtotal, itemCount } = await getCartDetail();
  return NextResponse.json({ lines, subtotal, itemCount });
}
