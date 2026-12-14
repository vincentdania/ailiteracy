import { NextResponse } from "next/server";
import { siteUrl } from "@/lib/utils";

/**
 * Kept for compatibility with the previous callback URL. Shows the payment status page.
 * Redirects use NEXTAUTH_URL: behind the proxy request.url is the container's own address.
 */
export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const reference = params.get("reference") ?? params.get("trxref") ?? "";
  return NextResponse.redirect(siteUrl(`/checkout/complete?reference=${encodeURIComponent(reference)}`));
}
