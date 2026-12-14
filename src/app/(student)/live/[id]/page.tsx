import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CalendarDays, ExternalLink, PlayCircle, Video } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { getFlagshipCourse } from "@/lib/course";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/guards";
import { hasCourseAccess } from "@/lib/learning";
import { JOIN_OPENS_MINUTES, liveClassPhase, PLATFORM_LABEL } from "@/lib/live-classes";
import { formatDateTimeWat } from "@/lib/time";

export const metadata: Metadata = { title: "Live class", robots: { index: false } };

export default async function LiveClassPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/live/${id}`);
  const course = await getFlagshipCourse();
  if (!course) redirect("/dashboard");
  if (!(await hasCourseAccess(user, course.id))) redirect("/checkout");
  const liveClass = await db.liveClass.findFirst({
    where: { id: id.slice(0, 40), courseId: course.id, status: { in: ["PUBLISHED", "CANCELLED"] } },
    include: { module: { select: { weekNumber: true, title: true } }, resources: { where: { isPublished: true }, orderBy: { position: "asc" } }, suggestions: { where: { isPublic: true }, select: { id: true, title: true } } },
  });
  if (!liveClass) notFound();
  const phase = liveClassPhase(liveClass);
  const platform = PLATFORM_LABEL[liveClass.platform];

  return <div className="mx-auto grid max-w-3xl gap-8">
    <nav aria-label="Breadcrumb" className="text-sm text-muted"><Link href="/live" className="hover:text-ink">Live classes</Link></nav>
    <header className="grid gap-3">
      <div className="flex flex-wrap gap-2">
        {liveClass.module?.weekNumber && <Badge>Week {liveClass.module.weekNumber}: {liveClass.module.title}</Badge>}
        {phase === "cancelled" && <Badge tone="danger">Cancelled</Badge>}
      </div>
      <h1 className="display text-[2rem] sm:text-[2.5rem]">{liveClass.title}</h1>
      <p className="flex flex-wrap items-center gap-2 font-semibold"><CalendarDays aria-hidden className="size-5 text-accent" />{formatDateTimeWat(liveClass.startsAt)} · {liveClass.durationMinutes} minutes on {platform}</p>
    </header>

    {phase === "cancelled" && <Alert tone="warning" title="This class was cancelled">Watch for the next class on the live classes page.</Alert>}
    {phase === "joinable" && <section className="card grid gap-3 p-6" aria-label="Join">
      <p className="font-semibold">The class is starting. Join from your phone or computer.</p>
      <a href={liveClass.meetingUrl} target="_blank" rel="noopener noreferrer" className={buttonClasses({ size: "lg", className: "w-fit" })}><Video aria-hidden className="size-5" />Join on {platform}</a>
    </section>}
    {phase === "upcoming" && <section className="card grid gap-3 p-6" aria-label="Before the class">
      <p className="text-body">The join button appears here {JOIN_OPENS_MINUTES} minutes before the start. Add the class to your calendar so you don&apos;t miss it. The invite contains the {platform} link.</p>
      <a href={`/api/live/${liveClass.id}/ics`} className={buttonClasses({ variant: "secondary", className: "w-fit" })}><CalendarDays aria-hidden className="size-4" />Add to calendar (.ics)</a>
    </section>}
    {phase === "ended" && <section className="card grid gap-3 p-6" aria-label="Recording">
      {liveClass.recordingUrl
        ? <><p className="font-semibold">Recording</p><a href={liveClass.recordingUrl} target="_blank" rel="noopener noreferrer" className={buttonClasses({ size: "lg", className: "w-fit" })}><PlayCircle aria-hidden className="size-5" />Watch the recording</a><p className="text-sm text-muted">Opens where the video is hosted. Please don&apos;t share the link outside the course.</p></>
        : <p className="text-body">This class has ended. The recording will be added here, and you will get an email when it is ready.</p>}
    </section>}

    {liveClass.description && <section className="grid gap-2"><h2 className="font-display text-xl font-semibold">About this class</h2><p className="whitespace-pre-line text-body">{liveClass.description}</p></section>}
    {liveClass.instructions && phase !== "ended" && <section className="grid gap-2"><h2 className="font-display text-xl font-semibold">Before you join</h2><p className="whitespace-pre-line text-body">{liveClass.instructions}</p></section>}
    {liveClass.resources.length > 0 && <section className="grid gap-2"><h2 className="font-display text-xl font-semibold">Resources</h2>
      <ul className="grid gap-2">{liveClass.resources.map((resource) => <li key={resource.id}><a className="link inline-flex items-center gap-2" href={resource.url ?? (resource.fileId ? `/api/files/${resource.fileId}` : "#")} target="_blank" rel="noopener noreferrer">{resource.title}<ExternalLink aria-hidden className="size-4" /></a>{resource.description && <p className="text-sm text-muted">{resource.description}</p>}</li>)}</ul>
    </section>}
    {liveClass.suggestions.length > 0 && <section className="grid gap-2"><h2 className="font-display text-xl font-semibold">Student suggestions covered</h2>
      <ul className="list-disc pl-5 text-body">{liveClass.suggestions.map((item) => <li key={item.id}>{item.title}</li>)}</ul>
    </section>}
  </div>;
}
