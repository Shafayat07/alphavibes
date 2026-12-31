import { NextRequest, NextResponse } from "next/server";
import { seedDatabase } from "@/lib/seed-core";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// One-time DB seed, run from the browser after deploy:
//   https://yourdomain/api/setup?key=YOUR_AUTH_SECRET
// Guarded by AUTH_SECRET. Wipes + loads the Alpha Vibes catalogue.
export async function GET(req: NextRequest) {
  const key = req.nextUrl.searchParams.get("key");
  if (!process.env.AUTH_SECRET || key !== process.env.AUTH_SECRET) {
    return NextResponse.json({ ok: false, error: "Unauthorized (wrong or missing key)" }, { status: 401 });
  }
  try {
    await seedDatabase();
    return NextResponse.json({ ok: true, message: "Database seeded. Admin: admin@alphavibes.com / admin123" });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
