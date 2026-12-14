import { StudentShell } from "@/components/layout/student-shell";
import { requireUser } from "@/lib/guards";
import { getSetting } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const telegramUrl = await getSetting("community.telegramUrl");
  return <StudentShell user={user} telegramUrl={telegramUrl}>{children}</StudentShell>;
}
