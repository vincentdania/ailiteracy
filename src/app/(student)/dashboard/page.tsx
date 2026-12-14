import type { Metadata } from "next";
import { BookOpen } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { requireUser } from "@/lib/guards";
import { getActiveEnrollment, getFlagshipCourse } from "@/lib/course";
import { formatNaira } from "@/lib/money";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };

export default async function DashboardPage() {
  const user = await requireUser("/dashboard");
  const course = await getFlagshipCourse();
  const enrollment = course ? await getActiveEnrollment(user.id, course.id) : null;
  const firstName = user.name.split(" ")[0];
  return <div className="mx-auto grid max-w-5xl gap-8">
    <PageHeader eyebrow="Dashboard" title={`Welcome, ${firstName}`} description={course ? course.tagline : undefined} />
    {course ? <section className="card grid gap-3 p-6">
      <div className="flex flex-wrap items-center gap-3"><h2 className="font-display text-xl font-semibold">{course.title}</h2>{enrollment ? <Badge tone="success">Enrolled</Badge> : <Badge tone="warning">Not enrolled yet</Badge>}</div>
      <p className="text-muted">{enrollment ? "You have full access to every lesson." : `Enrolment is a one-time payment of ${formatNaira(course.priceKobo)}.`}</p>
    </section> : <EmptyState icon={BookOpen} title="The course is being prepared">Check back soon.</EmptyState>}
  </div>;
}
