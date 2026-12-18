import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2, MessagesSquare } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { getActiveEnrollment, getFlagshipCourse } from "@/lib/course";
import { requireUser } from "@/lib/guards";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Welcome to the course", robots: { index: false } };

export default async function WelcomePage() {
  const user = await requireUser("/welcome");
  const course = await getFlagshipCourse();
  if (!course || !(await getActiveEnrollment(user.id, course.id))) redirect("/checkout");
  const settings = await getSettings(["community.telegramUrl", "community.message"] as const);
  const telegramUrl = settings["community.telegramUrl"];
  return <div className="mx-auto grid max-w-2xl gap-6">
    <div className="grid gap-3">
      <CheckCircle2 aria-hidden className="size-10 text-success" />
      <p className="eyebrow">Payment confirmed</p>
      <h1 className="display text-[2.2rem]">You&apos;re in, {user.name.split(" ")[0]}.</h1>
      <p className="text-lg text-body">Every lesson in the {course.title} is open now. We&apos;ve emailed your receipt.</p>
    </div>
    {telegramUrl ? <section className="card grid gap-4 border-ink p-6" aria-labelledby="community">
      <div className="flex items-center gap-3"><MessagesSquare aria-hidden className="size-6 text-accent" /><h2 id="community" className="font-display text-xl font-semibold">One more step: join the community</h2></div>
      <p className="text-body">{settings["community.message"]}</p>
      <div className="flex flex-wrap gap-3">
        <a href={telegramUrl} target="_blank" rel="noopener noreferrer" className={buttonClasses({ size: "lg" })}>Join on Telegram</a>
        <Link href="/dashboard" className={buttonClasses({ size: "lg", variant: "secondary" })}>Go to my dashboard</Link>
      </div>
    </section> : <Link href="/dashboard" className={buttonClasses({ size: "lg" })}>Start learning</Link>}
  </div>;
}
