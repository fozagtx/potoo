import { NextResponse, type NextRequest } from "next/server"

// The United States and its territories, which Vercel reports as their own countries.
const BLOCKED = new Set(["US", "PR", "GU", "VI", "AS", "MP", "UM"])

export function proxy(request: NextRequest) {
  if (BLOCKED.has(request.headers.get("x-vercel-ip-country") ?? "")) {
    return NextResponse.rewrite(new URL("/unavailable", request.url))
  }
}

export const config = { matcher: ["/app", "/app/:path*", "/welcome"] }
