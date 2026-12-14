import { NextResponse } from "next/server";

/** Kept for compatibility with the previous callback URL. Shows the payment status page. */
export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const reference = params.get("reference") ?? params.get("trxref") ?? "";
  return NextResponse.redirect(new URL(`/checkout/complete?reference=${encodeURIComponent(reference)}`, request.url));
}
