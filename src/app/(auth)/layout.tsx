import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { LearnLockup } from "@/components/brand/hyrax-logo";

const points = [
  "Deploy Hermes Agent as your own AI assistant",
  "Personalise it with your instructions and memory",
  "Install and write SKILL.md skills",
  "Put it to work on real tasks, with you in control",
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <div className="grid min-h-screen lg:grid-cols-[1fr_minmax(0,0.9fr)]">
    <main className="flex flex-col px-5 py-8 sm:px-10">
      <Link href="/" aria-label="Hyrax AI Academy home" className="text-xl"><LearnLockup /></Link>
      <div className="flex flex-1 items-center justify-center py-10"><div className="w-full max-w-[26rem] animate-fade-up">{children}</div></div>
    </main>
    <aside className="hidden border-l border-line bg-sand p-12 lg:flex lg:items-center">
      <div className="mx-auto grid max-w-md gap-6">
        <p className="eyebrow">Personal AI Agents Masterclass</p>
        <p className="display text-[2.6rem]">Build, customise and deploy AI agents that work for you.</p>
        <ul className="grid gap-3 text-base text-body">
          {points.map((point) => <li key={point} className="flex gap-3"><CheckCircle2 aria-hidden className="mt-1 size-5 shrink-0 text-accent" />{point}</li>)}
        </ul>
      </div>
    </aside>
  </div>;
}
