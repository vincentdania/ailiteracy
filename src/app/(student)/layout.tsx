import { AnnouncementBanner } from "@/components/layout/announcement-banner";
import { StudentShell } from "@/components/layout/student-shell";
import { requireUser } from "@/lib/guards";

export const dynamic = "force-dynamic";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return <StudentShell user={user} banner={<AnnouncementBanner className="-mx-5 -mt-6 mb-6 sm:-mx-8 lg:-mx-12 lg:-mt-10 lg:mb-8" />}>{children}</StudentShell>;
}
