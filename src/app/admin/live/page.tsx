import type { Metadata } from "next";
import Link from "next/link";
import { CalendarPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/guards";
import { endsAt, PLATFORM_LABEL } from "@/lib/live-classes";
import { formatDateTimeWat } from "@/lib/time";

export const metadata: Metadata = { title: "Live classes" };

export default async function AdminLiveClassesPage() {
  await requirePermission("liveClasses.manage", "/admin/live");
  const now = new Date();
  const classes = await db.liveClass.findMany({ orderBy: { startsAt: "desc" }, take: 200, include: { module: { select: { weekNumber: true } } } });
  const upcoming = classes.filter((item) => endsAt(item) > now).reverse();
  const past = classes.filter((item) => endsAt(item) <= now);
  const row = (item: (typeof classes)[number]) => <li key={item.id}><Link href={`/admin/live/${item.id}`} className="card flex flex-wrap items-center justify-between gap-3 p-4 hover:border-ink">
    <span className="grid gap-1"><span className="font-semibold">{item.title}</span><span className="text-sm text-muted">{formatDateTimeWat(item.startsAt)} · {PLATFORM_LABEL[item.platform]}{item.module?.weekNumber ? ` · Week ${item.module.weekNumber}` : ""}</span></span>
    <span className="flex gap-2">
      {item.status === "DRAFT" && <Badge>Draft</Badge>}
      {item.status === "CANCELLED" && <Badge tone="danger">Cancelled</Badge>}
      {item.status === "PUBLISHED" && endsAt(item) > now && <Badge tone="success">Published{item.reminderSentAt ? " · reminded" : ""}</Badge>}
      {item.status === "PUBLISHED" && endsAt(item) <= now && (item.recordingUrl ? <Badge tone="accent">Recording added</Badge> : <Badge tone="warning">Needs recording</Badge>)}
    </span>
  </Link></li>;
  return <div className="grid max-w-4xl gap-8">
    <PageHeader title="Live classes" description="Schedule weekly classes in WAT, then add the recording afterwards. Students get an email reminder and an email when the recording is ready." actions={<Link href="/admin/live/new" className={buttonClasses()}><CalendarPlus aria-hidden className="size-4" />Schedule a class</Link>} />
    <section className="grid gap-3" aria-labelledby="upcoming"><h2 id="upcoming" className="font-display text-xl font-semibold">Upcoming</h2>
      {upcoming.length ? <ol className="grid gap-2">{upcoming.map(row)}</ol> : <EmptyState icon={CalendarPlus} title="No classes scheduled">Schedule the next class so students can plan for it.</EmptyState>}
    </section>
    <section className="grid gap-3" aria-labelledby="past"><h2 id="past" className="font-display text-xl font-semibold">Past</h2>
      {past.length ? <ol className="grid gap-2">{past.map(row)}</ol> : <p className="text-muted">None yet.</p>}
    </section>
  </div>;
}
