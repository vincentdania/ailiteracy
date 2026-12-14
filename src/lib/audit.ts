import type { Prisma } from "@prisma/client";
import { headers } from "next/headers";
import { db } from "@/lib/db";

type AuditInput = {
  actorId: string | null;
  action: string;
  targetType?: string;
  targetId?: string;
  details?: Prisma.InputJsonValue;
};

async function requestIp() {
  try {
    const list = await headers();
    return list.get("x-forwarded-for")?.split(",")[0]?.trim() || list.get("x-real-ip") || null;
  } catch {
    return null;
  }
}

/** Records a sensitive action. Never throws: a logging failure must not break the action itself. */
export async function audit(input: AuditInput) {
  try {
    await db.auditLog.create({ data: { ...input, ip: await requestIp() } });
  } catch (error) {
    console.error("Audit log write failed", input.action, error instanceof Error ? error.message : error);
  }
}
