import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

/**
 * A first, cheap gate: signed-out visitors are sent to sign in. Every page and
 * action still checks the user and their permissions on the server.
 */
export default auth((request) => {
  if (request.auth?.user) return NextResponse.next();
  const { pathname, search } = request.nextUrl;
  return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(pathname + search)}`, request.url));
});

export const config = { matcher: ["/dashboard/:path*", "/learn/:path*", "/account/:path*", "/checkout/:path*", "/admin/:path*", "/certificate/:path*", "/live/:path*", "/community/:path*"], runtime: "nodejs" };
