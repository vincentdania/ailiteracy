import type { Metadata } from "next";
import Link from "next/link";
import { LiveClassForm } from "@/components/admin/live-class-form";
import { PageHeader } from "@/components/ui/page-header";
import { getFlagshipCourse } from "@/lib/course";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/guards";
import { getSetting } from "@/lib/settings";

export const metadata: Metadata = { title: "Schedule a live class" };

export default async function NewLiveClassPage() {
  await requirePermission("liveClasses.manage", "/admin/live/new");
  const course = await getFlagshipCourse();
  const [modules, defaults] = await Promise.all([
    course ? db.module.findMany({ where: { courseId: course.id }, orderBy: { position: "asc" }, select: { id: true, weekNumber: true, title: true } }) : [],
    getSetting("liveClass.defaults"),
  ]);
  return <div className="grid max-w-3xl gap-6">
    <Link href="/admin/live" className="text-sm font-semibold text-muted hover:text-ink">← Live classes</Link>
    <PageHeader title="Schedule a live class" description="All times are West Africa Time (WAT)." />
    <section className="card p-5 sm:p-6"><LiveClassForm modules={modules} defaults={defaults} /></section>
  </div>;
}
