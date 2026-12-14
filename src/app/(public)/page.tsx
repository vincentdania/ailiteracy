import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { getFlagshipCourse } from "@/lib/course";
import { formatNaira } from "@/lib/money";

export const dynamic = "force-dynamic";

const WEEKS = [
  ["Week 1", "Deploy your personal AI agent"],
  ["Week 2", "Personalise your AI agent"],
  ["Week 3", "Discover and build AI skills"],
  ["Week 4", "Put your agent to work"],
];

// The full marketing homepage arrives in Phase 3. This page already uses the real course price.
export default async function HomePage() {
  const course = await getFlagshipCourse();
  return <>
    <section className="shell grid gap-8 pt-14 pb-16 sm:pt-20 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
      <div className="grid gap-6">
        <p className="eyebrow">Personal AI Agents Masterclass</p>
        <h1 className="display text-[2.4rem] sm:text-[3.4rem]">Build Your Personal AI Agent. Put It to Work.</h1>
        <p className="max-w-xl text-lg text-body">Learn how to deploy, customise and operate Hermes Agent as your personal AI assistant. Discover powerful AI skills, create your own and automate tasks that matter to you.</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/signup" className={buttonClasses({ size: "lg" })}>Enrol Now</Link>
          <Link href="#curriculum" className={buttonClasses({ size: "lg", variant: "secondary" })}>Explore the Curriculum</Link>
        </div>
        {course && <p className="text-sm text-muted">{formatNaira(course.priceKobo)} one-time payment · Immediate access · Learn at your own pace</p>}
      </div>
      <ol id="curriculum" className="card grid gap-0 divide-y divide-line p-2">
        {WEEKS.map(([week, title]) => <li key={week} className="flex items-baseline gap-4 px-4 py-4"><span className="eyebrow w-16 shrink-0">{week}</span><span className="font-semibold">{title}</span></li>)}
      </ol>
    </section>
  </>;
}
