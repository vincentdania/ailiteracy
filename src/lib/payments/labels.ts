import type { OrderStatus } from "@prisma/client";

export const ORDER_TONE: Record<OrderStatus, "success" | "warning" | "danger" | "neutral"> = { SUCCESS: "success", PENDING: "warning", FAILED: "danger", ABANDONED: "neutral" };
