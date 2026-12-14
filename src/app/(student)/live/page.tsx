import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarClock } from "lucide-react";
import { LiveClassCard } from "@/components/live/live-class-card";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { getFlagshipCourse } from "@/lib/course";
import { requireUser } from "@/lib/guards";
import { hasCourseAccess } from "@/lib/learning";
import { JOIN_OPENS_MINUTES, studentLiveClasses } from "@/lib/live-classes";

export const metadata: Metadata = { title: "Live classes", robots: { index: false } };

export default async function LiveClassesPage() {
  const user = await requireUser("/live");
  const course = await getFlagshipCourse();
  if (!course) redirect("/dashboard");
  if (!(await hasCourseAccess(user, course.id))) redirect("/checkout");
  const now = new Date();
  const { upcoming, past } = await studentLiveClasses(course.id, now);
  return <div className="mx-auto grid max-w-4xl gap-10">
    <PageHeader eyebrow="Live classes" title="Weekly live classes" description={<>Live sessions on Zoom or Google Meet, all times in West Africa Time (WAT). The join button appears {JOIN_OPENS_MINUTES} minutes before each class. Recordings are added here afterwards.</>} actions={<Link href="/community" className={buttonClasses({ variant: "secondary" })}>Suggest a topic</Link>} />
    <section aria-labelledby="upcoming" className="grid gap-4">
      <h2 id="upcoming" className="font-display text-2xl font-semibold">Upcoming</h2>
      {upcoming.length ? <ol className="grid gap-4">{upcoming.map((item) => <LiveClassCard key={item.id} liveClass={item} now={now} />)}</ol>
        : <EmptyState icon={CalendarClock} title="No class scheduled yet">The next class will appear here, and you will get an email reminder before it starts.</EmptyState>}
    </section>
    <section aria-labelledby="past" className="grid gap-4">
      <h2 id="past" className="font-display text-2xl font-semibold">Past classes and recordings</h2>
      {past.length ? <ol className="grid gap-4">{past.map((item) => <LiveClassCard key={item.id} liveClass={item} now={now} />)}</ol>
        : <p className="text-muted">Recordings of past classes will be listed here.</p>}
    </section>
  </div>;
}
