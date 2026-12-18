import type { Metadata } from "next";
import Link from "next/link";
import { LessonForm } from "@/components/admin/lesson-form";
import { PageHeader } from "@/components/ui/page-header";
import { getFlagshipCourse } from "@/lib/course";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/guards";

export const metadata: Metadata = { title: "New lesson" };

export default async function NewLessonPage({ searchParams }: { searchParams: Promise<{ week?: string }> }) {
  await requirePermission("content.manage", "/admin/content/lessons/new");
  const { week } = await searchParams;
  const course = await getFlagshipCourse();
  const modules = course ? await db.module.findMany({ where: { courseId: course.id }, orderBy: { position: "asc" }, select: { id: true, weekNumber: true, title: true, _count: { select: { lessons: true } } } }) : [];
  const chosen = modules.find((item) => item.id === week) ?? modules[0];
  return <div className="grid max-w-4xl gap-6">
    <Link href="/admin/content" className="text-sm font-semibold text-muted hover:text-ink">← Course content</Link>
    <PageHeader title="New lesson" description="New lessons start hidden. Tick 'Visible to students' when it is ready." />
    <section className="card p-5 sm:p-6"><LessonForm modules={modules} defaultModuleId={chosen?.id} nextPosition={(chosen?._count.lessons ?? 0) + 1} /></section>
  </div>;
}
