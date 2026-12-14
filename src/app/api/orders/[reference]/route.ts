import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/guards";
import { verifyAndApply } from "@/lib/payments/orders";
import { enforceRateLimit } from "@/lib/redis";

export const dynamic = "force-dynamic";

/**
 * Status of one of the signed-in student's orders. While it is pending, the
 * server asks Paystack directly (rate limited), so access never depends on the
 * browser's word.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ reference: string }> }) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Sign in required" }, { status: 401 });
  const { reference } = await params;
  let order = await db.order.findUnique({ where: { reference } });
  if (!order || order.userId !== user.id) return Response.json({ error: "Not found" }, { status: 404 });
  if (order.status === "PENDING") {
    const limit = await enforceRateLimit(`order-verify:${reference}`, 30, 10 * 60);
    if (limit.allowed) {
      try { await verifyAndApply(reference); }
      catch (error) { console.warn("Order status check failed", reference, error instanceof Error ? error.message : error); }
      order = await db.order.findUniqueOrThrow({ where: { reference } });
    }
  }
  return Response.json({ status: order.status }, { headers: { "cache-control": "no-store" } });
}
