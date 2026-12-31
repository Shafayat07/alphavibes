import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const secret = new TextEncoder().encode(
  process.env.AUTH_SECRET || "insecure-dev-secret-change-me"
);
const ADMIN_ROLES = ["ADMIN", "MANAGER", "STAFF"];

export async function middleware(req: NextRequest) {
  const token = req.cookies.get("kdm_session")?.value;
  const url = req.nextUrl.clone();

  let role: string | null = null;
  if (token) {
    try {
      const { payload } = await jwtVerify(token, secret);
      role = (payload.role as string) || null;
    } catch {
      role = null;
    }
  }

  if (!role || !ADMIN_ROLES.includes(role)) {
    url.pathname = "/login";
    url.searchParams.set("redirect", req.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
