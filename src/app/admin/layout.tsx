import type { Metadata } from "next";
import { AdminShell } from "@/components/layout/admin-shell";
import { requirePermission } from "@/lib/guards";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin · Learn Hyrax" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePermission("admin.access");
  return <AdminShell user={user}>{children}</AdminShell>;
}
