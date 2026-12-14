import Link from "next/link";
import type { LiveClass, Module } from "@prisma/client";
import { CalendarDays, PlayCircle, Video } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { liveClassPhase, PLATFORM_LABEL } from "@/lib/live-classes";
import { formatDateTimeWat } from "@/lib/time";

type CardClass = Pick<LiveClass, "id" | "title" | "description" | "startsAt" | "durationMinutes" | "status" | "platform" | "meetingUrl" | "recordingUrl"> & { module: Pick<Module, "weekNumber" | "title"> | null };

/** One live class in a list. The join button only appears from shortly before the start. */
export function LiveClassCard({ liveClass, now = new Date() }: { liveClass: CardClass; now?: Date }) {
  const phase = liveClassPhase(liveClass, now);
  return <li className="card grid gap-3 p-5 sm:p-6">
    <div className="flex flex-wrap items-center gap-2">
      {phase === "joinable" && <Badge tone="success">Starting now</Badge>}
      {phase === "cancelled" && <Badge tone="danger">Cancelled</Badge>}
      {phase === "ended" && (liveClass.recordingUrl ? <Badge tone="accent">Recording available</Badge> : <Badge>Recording coming</Badge>)}
      {liveClass.module?.weekNumber && <Badge>Week {liveClass.module.weekNumber}</Badge>}
      <span className="text-sm text-muted">{PLATFORM_LABEL[liveClass.platform]} · {liveClass.durationMinutes} min</span>
    </div>
    <h3 className="font-display text-xl font-semibold"><Link href={`/live/${liveClass.id}`} className="hover:underline">{liveClass.title}</Link></h3>
    <p className="flex items-center gap-2 text-sm font-semibold"><CalendarDays aria-hidden className="size-4 text-accent" />{formatDateTimeWat(liveClass.startsAt)}</p>
    {liveClass.description && <p className="line-clamp-3 text-body">{liveClass.description}</p>}
    <div className="flex flex-wrap gap-2">
      {phase === "joinable" && <a href={liveClass.meetingUrl} target="_blank" rel="noopener noreferrer" className={buttonClasses()}><Video aria-hidden className="size-4" />Join on {PLATFORM_LABEL[liveClass.platform]}</a>}
      {phase === "upcoming" && <a href={`/api/live/${liveClass.id}/ics`} className={buttonClasses({ variant: "secondary" })}><CalendarDays aria-hidden className="size-4" />Add to calendar</a>}
      {phase === "ended" && liveClass.recordingUrl && <Link href={`/live/${liveClass.id}`} className={buttonClasses({ variant: "secondary" })}><PlayCircle aria-hidden className="size-4" />Watch the recording</Link>}
      <Link href={`/live/${liveClass.id}`} className="link self-center text-sm">Details</Link>
    </div>
  </li>;
}
