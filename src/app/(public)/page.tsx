import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, Check, CircleCheck, Database, FileText, History, MessagesSquare, Network, Puzzle, Radio, Rocket, Sun, Table2, SlidersHorizontal } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { getFlagshipCourse } from "@/lib/course";
import { getCourseOutline } from "@/lib/learning";
import { formatNaira } from "@/lib/money";
import { quoteCourse } from "@/lib/pricing";
import { getSettings } from "@/lib/settings";
import { cn, siteUrl } from "@/lib/utils";
import starterKitPhoto from "../../../public/images/starter-kit-at-work.webp";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "Personal AI Agents Masterclass · Build Your Personal AI Agent · Learn Hyrax" },
  description: "A practical course for non-programmers. Deploy Hermes Agent, personalise it, install and write SKILL.md skills, and put your own AI agent to work. One-time payment, self-paced, with weekly live classes.",
  alternates: { canonical: "/" },
};

/* Every claim on this page must match the course content in content/course and content/starter-kit. */

const BUILDS = [
  { icon: Sun, tone: "bg-yellow text-primary", title: "Morning briefing", stack: "Hermes + scheduled job + Telegram", body: "Collects what matters for your day and sends you a short priority digest at the time you choose." },
  { icon: MessagesSquare, tone: "bg-secondary text-white", title: "Customer reply assistant", stack: "Hermes + your FAQ and pricing", body: "Drafts answers to common customer questions from the facts you give it, and holds every reply for your approval." },
  { icon: FileText, tone: "bg-coral text-black", title: "Meeting follow-up drafter", stack: "Hermes + SKILL.md", body: "Turns rough meeting notes into a summary, a list of actions with owners and dates, and a follow-up email for you to send." },
  { icon: Table2, tone: "bg-green text-white", title: "Weekly report", stack: "Hermes + scheduled job", body: "Pulls your week's notes and numbers into a clean Friday report, so you stop compiling updates by hand." },
];

const WEEK_TAGS: Record<number, { label: string; tone: string }> = {
  1: { label: "Deploy", tone: "bg-yellow text-primary" },
  2: { label: "Personalise", tone: "bg-secondary text-white" },
  3: { label: "Skills", tone: "bg-coral text-black" },
  4: { label: "Automate", tone: "bg-green text-white" },
};

const PRACTICAL = [
  { icon: Rocket, title: "Deploying Hermes", body: "Install and run your own agent on your computer, a small server or Hermes Cloud." },
  { icon: SlidersHorizontal, title: "Personalising it", body: "Give it an identity, instructions and memory with SOUL.md, USER.md and MEMORY.md." },
  { icon: Puzzle, title: "Working with SKILL.md files", body: "Find, check and install skills, then write your own in plain language." },
  { icon: Network, title: "Connecting tools and workflows", body: "Link channels and tools, schedule jobs and keep approvals on anything important." },
];

const HOW = [
  { icon: BookOpen, tone: "text-secondary", title: "Structured written lessons", body: "Clear step-by-step guides with screenshots, diagrams and commands you can copy. Scan them, bookmark them and go at your own pace." },
  { icon: Radio, tone: "text-coral", title: "Weekly live practicals", body: "One live class every week on Zoom or Google Meet. Watch real setups, ask questions and troubleshoot together. Times are in West Africa Time." },
  { icon: History, tone: "text-green", title: "Recordings afterwards", body: "Missed a class? Each recording is added to your dashboard, so you can catch up and follow along with the written exercises." },
];

const KIT = [
  { title: "Agent file templates", body: "SOUL.md, AGENTS.md and a memory starter to shape your agent." },
  { title: "8 tested starter skills", body: "Briefings, reports, replies, research, summaries and more." },
  { title: "Security checklist", body: "Keep approvals, permissions and keys under your control." },
  { title: "Deployment guides", body: "Install, always-on server, Hermes Cloud, backups and updates." },
];

const FAQ = [
  { q: "Do I need to know how to code?", a: "No. The course is about practical setup and use, not programming. You will copy a few commands and edit plain-text files, and every step is explained." },
  { q: "What is Hermes Agent?", a: "Hermes Agent is an open-source AI agent by Nous Research that you run for yourself. You choose the AI model it uses, give it instructions and memory, and extend it with skills." },
  { q: "Are there pre-recorded video lessons?", a: "No. Lessons are clear written guides with screenshots, diagrams, code you can copy and practical exercises. The weekly live classes are recorded, and recordings stay available to students." },
  { q: "What do I need to take part?", a: "A laptop or desktop computer, a reliable internet connection and an account with an AI model provider. Some providers charge for usage; the course shows you the options so you can choose." },
  { q: "Is the course self-paced?", a: "Yes. All lessons open immediately after payment. The four weeks are a recommended pace, and you can move faster or slower." },
  { q: "What happens if I miss a weekly live class?", a: "Every class is recorded and added to your dashboard, so you can watch it any time and follow along with the written exercises. You can also suggest topics for upcoming classes." },
  { q: "Do I get a certificate?", a: "Yes, once you complete the required lessons, pass the quizzes and have your final project approved. Each certificate has an ID that anyone can verify on this site." },
  { q: "How long do I have access?", a: "Your enrolment does not expire. You keep access to the lessons, resources and recordings." },
];

const INCLUDED = ["4-week practical curriculum", "Weekly live classes and recordings", "Personal AI Agent Starter Kit", "Telegram student community", "Final project review", "Verifiable certificate"];

const sectionHead = "font-display text-headline-lg-mobile font-bold text-primary text-balance md:text-headline-lg";

export default async function HomePage() {
  const course = await getFlagshipCourse();
  const [quote, outline, settings] = await Promise.all([
    course ? quoteCourse(course) : null,
    course ? getCourseOutline(course.id) : [],
    getSettings(["instructor.profile", "community.telegramUrl", "refund.policy"] as const),
  ]);
  const price = quote ? formatNaira(quote.amountKobo) : null;
  const enrolLabel = price ? `Enrol now · ${price}` : "Enrol now";
  const instructor = settings["instructor.profile"];

  const structuredData = [
    course && {
      "@context": "https://schema.org",
      "@type": "Course",
      name: course.title,
      description: course.description,
      url: siteUrl("/"),
      inLanguage: "en",
      provider: { "@type": "Organization", name: "Hyrax", url: "https://hyrax.ng" },
      offers: { "@type": "Offer", price: (course.priceKobo / 100).toFixed(2), priceCurrency: "NGN", category: "Paid", availability: "https://schema.org/InStock", url: siteUrl("/signup") },
      hasCourseInstance: { "@type": "CourseInstance", courseMode: "Online", courseWorkload: "P4W" },
    },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } })) },
  ].filter(Boolean);

  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />

    {/* Hero */}
    <section className="border-b border-outline-variant">
      <div className="shell grid grid-cols-1 items-center gap-12 py-16 lg:grid-cols-12 lg:py-24">
        <div className="flex flex-col items-start gap-6 lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2.5">
            {price && <span className="inline-flex items-center rounded border border-primary bg-yellow px-3 py-1 font-mono text-mono-sm text-primary tabular-nums uppercase">{price} one-time</span>}
            <span className="inline-flex items-center rounded-full bg-secondary-container px-3 py-1 text-xs font-semibold text-on-secondary-container">Beginner-friendly · No coding</span>
          </div>
          <div className="flex flex-col gap-4">
            <p className="eyebrow">Personal AI Agents Masterclass</p>
            <h1 className="font-display text-display-lg-mobile font-bold text-primary text-balance md:text-display-lg">Build, customise and deploy AI agents that work for you.</h1>
            <p className="max-w-prose text-lg text-muted text-pretty">Stop repeating the same instructions in chat windows every day. Learn to set up Hermes Agent with memory, your own <code className="rounded-sm bg-surface-mid px-1.5 py-0.5 font-mono text-[0.85em] text-primary">SKILL.md</code> skills and connected tools, in four practical weeks.</p>
          </div>
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link href="/signup" className={buttonClasses({ size: "lg" })}>{enrolLabel}<ArrowRight aria-hidden className="size-4" /></Link>
            <Link href="#curriculum" className={buttonClasses({ size: "lg", variant: "secondary" })}>View the 4-week journey</Link>
          </div>
          <p className="flex items-start gap-3 pt-2 text-sm text-muted"><CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-green" />Written lessons, practical exercises and weekly live classes with recordings. No pre-recorded video lectures.</p>
        </div>

        {/* An illustration of a working agent, not a screenshot of a real account. */}
        <figure className="relative py-4 lg:col-span-6 lg:pl-6">
          <div aria-hidden className="absolute -top-2 right-2 hidden size-28 rounded-full bg-yellow sm:block" />
          <div aria-hidden className="absolute -bottom-2 left-2 hidden size-24 bg-secondary sm:block" />
          <div className="relative z-10 overflow-hidden rounded border-2 border-primary bg-surface" aria-hidden>
            <div className="flex items-center justify-between gap-4 border-b border-outline-variant bg-surface-low px-5 py-3.5">
              <div className="flex items-center gap-2.5"><span className="size-2.5 rounded-full bg-green" /><span className="font-mono text-mono-sm text-primary">hermes / my-assistant</span></div>
              <span className="font-mono text-mono-sm text-muted">MEMORY ON</span>
            </div>
            <div className="flex flex-col gap-5 p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5 rounded border border-outline-variant bg-surface-low p-3.5">
                  <div className="flex items-center justify-between"><span className="font-mono text-mono-sm text-secondary">MEMORY.md</span><Database className="size-4 text-primary" /></div>
                  <p className="text-sm text-body">Tone, prices, key contacts and this week&apos;s priorities.</p>
                </div>
                <div className="flex flex-col gap-1.5 rounded border border-outline-variant bg-surface-low p-3.5">
                  <div className="flex items-center justify-between"><span className="font-mono text-mono-sm text-green">3 SKILLS READY</span><Puzzle className="size-4 text-primary" /></div>
                  <p className="text-sm text-body">morning-briefing, customer-reply-draft, meeting-follow-up</p>
                </div>
              </div>
              <div className="flex flex-col gap-3 rounded border border-primary bg-paper p-4">
                <div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold tracking-wider text-primary uppercase">Waiting for your approval</span><span className="font-mono text-mono-sm text-muted">08:05 WAT</span></div>
                <p className="text-body">Drafted replies to 3 customer questions and a follow-up email from yesterday&apos;s meeting notes.</p>
                <div className="flex items-center gap-3 pt-1">
                  <span className="inline-flex items-center gap-1.5 rounded bg-primary px-4 py-2 text-xs font-semibold text-white"><Check className="size-4" />Approve</span>
                  <span className="inline-flex items-center rounded border border-outline-variant bg-surface px-4 py-2 text-xs font-semibold text-primary">Review drafts</span>
                </div>
              </div>
            </div>
          </div>
          <figcaption className="relative z-10 mt-3 text-right text-xs text-subtle">Illustration of what you&apos;ll set up</figcaption>
        </figure>
      </div>
    </section>

    {/* Why a personal agent */}
    <section id="why-agents" className="scroll-mt-20 border-b border-outline-variant bg-surface" aria-labelledby="why-title">
      <div className="shell grid grid-cols-1 items-start gap-12 py-20 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-8">
          <div className="flex flex-col gap-3">
            <p className="eyebrow">01 / Why a personal AI agent</p>
            <h2 id="why-title" className={sectionHead}>Chatting with AI is manual work. An agent does the prep for you.</h2>
          </div>
          <div className="grid grid-cols-1 gap-6 pt-2 md:grid-cols-2">
            <div className="flex flex-col gap-3 rounded border border-outline-variant bg-paper p-6">
              <p className="font-mono text-mono-sm text-muted uppercase">Without an agent</p>
              <h3 className="text-xl font-semibold text-primary">Starting from zero every time</h3>
              <p className="text-muted">You copy and paste messages, explain your context again and move results between WhatsApp, email and spreadsheets by hand, every day.</p>
            </div>
            <div className="flex flex-col gap-3 rounded border-2 border-primary bg-surface p-6">
              <p className="font-mono text-mono-sm text-green uppercase">With Hermes Agent</p>
              <h3 className="text-xl font-semibold text-primary">Memory and repeatable skills</h3>
              <p className="text-muted">Your agent remembers your preferences, follows your <code className="font-mono text-[0.85em] text-primary">SKILL.md</code> instructions, uses the tools you allow and waits for your yes before anything important.</p>
            </div>
          </div>
        </div>
        <ul className="flex flex-col gap-4 lg:col-span-4" aria-label="Course at a glance">
          {[
            { value: "4 weeks", label: "Recommended pathway, fully self-paced", bar: "bg-yellow" },
            ...(price ? [{ value: price, label: "One-time payment, no subscription", bar: "bg-secondary" }] : []),
            { value: "No code", label: "Built for professionals, founders and beginners", bar: "bg-green" },
          ].map((item) => <li key={item.value} className="flex items-center justify-between gap-4 rounded border border-outline-variant bg-surface-low p-5">
            <div className="flex flex-col gap-1"><span className="font-display text-headline-md font-bold text-primary tabular-nums">{item.value}</span><span className="text-sm text-muted">{item.label}</span></div>
            <span aria-hidden className={cn("h-10 w-3 rounded-sm", item.bar)} />
          </li>)}
        </ul>
      </div>
    </section>

    {/* What you'll build */}
    <section id="builds" className="scroll-mt-20 border-b border-outline-variant" aria-labelledby="builds-title">
      <div className="shell flex flex-col gap-10 py-20">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="flex max-w-2xl flex-col gap-3">
            <p className="eyebrow">02 / What you&apos;ll build</p>
            <h2 id="builds-title" className={sectionHead}>Practical Hermes Agent workflows you can use straight away.</h2>
          </div>
          <Link href="/signup" className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-primary hover:text-secondary">Start building yours<ArrowRight aria-hidden className="size-4" /></Link>
        </div>
        <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2">
          {BUILDS.map(({ icon: Icon, tone, title, stack, body }) => <article key={title} className="flex h-full flex-col gap-4 rounded border border-outline-variant bg-surface p-6">
            <header className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-1"><h3 className="text-xl font-semibold text-primary">{title}</h3><p className="text-sm text-muted">{stack}</p></div>
              <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full", tone)}><Icon aria-hidden className="size-5" /></span>
            </header>
            <p className="text-muted">{body}</p>
          </article>)}
        </div>
        <p className="text-sm text-muted">Each one starts from a tested skill in the Starter Kit, which you then adapt to your own work.</p>
      </div>
    </section>

    {/* Four-week journey */}
    <section id="curriculum" className="scroll-mt-20 border-b border-outline-variant bg-surface" aria-labelledby="pathway-title">
      <div className="shell flex flex-col gap-10 py-20">
        <div className="flex max-w-2xl flex-col gap-3">
          <p className="eyebrow">03 / The 4-week journey</p>
          <h2 id="pathway-title" className={sectionHead}>From first setup to a working personal agent in four weeks.</h2>
          <p className="text-muted">Every lesson opens on day one. The weeks are a recommended rhythm that matches the live classes.</p>
        </div>
        <ol className="divide-y divide-outline-variant border-y border-primary">
          {outline.map((week) => {
            const tag = week.weekNumber ? WEEK_TAGS[week.weekNumber] : undefined;
            return <li key={week.id} className="grid grid-cols-1 items-start gap-4 py-7 md:grid-cols-12 md:gap-6">
              <div className="flex items-center gap-3 md:col-span-3">
                <span className={cn("rounded-sm border border-primary px-3 py-1 font-mono text-mono-sm", tag?.tone ?? "bg-surface text-primary")}>WEEK {String(week.weekNumber ?? "").padStart(2, "0")}</span>
                {tag && <span className="font-mono text-mono-sm text-muted">{tag.label}</span>}
              </div>
              <div className="flex flex-col gap-1.5 md:col-span-5"><h3 className="text-xl font-semibold text-primary">{week.title}</h3><p className="text-muted">{week.summary}</p></div>
              <div className="flex flex-col gap-1 md:col-span-4"><span className="text-xs font-semibold text-primary">Outcome</span><span className="text-sm text-muted">{week.outcome}</span></div>
            </li>;
          })}
        </ol>
      </div>
    </section>

    {/* Practical skills, dark band */}
    <section className="border-b border-primary bg-primary text-inverse-on-surface" aria-labelledby="skills-title">
      <div className="shell grid grid-cols-1 items-center gap-12 py-20 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-6">
          <div className="flex flex-col gap-3">
            <p className="font-mono text-mono-sm tracking-wider text-yellow uppercase">04 / Practical skills</p>
            <h2 id="skills-title" className="font-display text-headline-lg-mobile font-bold text-balance text-inverse-on-surface md:text-headline-lg">No programming required. Just clear, structured instructions.</h2>
            <p className="text-inverse-primary">Everything you learn is built for everyday professionals and business owners, using plain-text files you can read and edit yourself.</p>
          </div>
          <ul className="flex flex-col gap-3.5">
            {PRACTICAL.map(({ icon: Icon, title, body }) => <li key={title} className="flex items-start gap-3"><Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-yellow" /><span><strong className="font-semibold">{title}:</strong> {body}</span></li>)}
          </ul>
        </div>
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded border border-inverse-primary bg-primary-container" aria-label="Shortened example of a SKILL.md file from the Starter Kit">
            <div className="flex items-center justify-between border-b border-primary px-5 py-3"><span className="font-mono text-mono-sm text-yellow">skills/meeting-follow-up/SKILL.md</span><span className="font-mono text-mono-sm text-inverse-primary">SHORTENED EXAMPLE</span></div>
            <pre tabIndex={0} className="overflow-x-auto p-6 font-mono text-sm leading-relaxed text-inverse-on-surface"><code>{`---
name: meeting-follow-up
description: "Turn meeting notes into a
  summary and follow-up email."
---

# Meeting follow-up

1. Read the notes the user shares.
2. List decisions, owners and dates.
   Never invent a date: write "Not set".
3. Draft a short follow-up email.
4. Show the draft and wait. Never send
   anything without the user's yes.`}</code></pre>
          </div>
        </div>
      </div>
    </section>

    {/* How you learn */}
    <section id="how-it-works" className="scroll-mt-20 border-b border-outline-variant" aria-labelledby="how-title">
      <div className="shell flex flex-col gap-12 py-20">
        <div className="grid grid-cols-1 items-end gap-8 lg:grid-cols-12">
          <div className="flex flex-col gap-3 lg:col-span-8">
            <p className="eyebrow">05 / How you learn</p>
            <h2 id="how-title" className={sectionHead}>No pre-recorded video lectures. Learn by reading, building and watching live.</h2>
          </div>
          <div className="lg:col-span-4 lg:flex lg:justify-end"><Link href="/signup" className={buttonClasses()}>{enrolLabel}</Link></div>
        </div>
        <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-3">
          {HOW.map(({ icon: Icon, tone, title, body }) => <div key={title} className="flex h-full flex-col gap-3 rounded border border-outline-variant bg-surface p-6">
            <Icon aria-hidden className={cn("size-7", tone)} />
            <h3 className="text-xl font-semibold text-primary">{title}</h3>
            <p className="text-muted">{body}</p>
          </div>)}
        </div>
      </div>
    </section>

    {/* Starter Kit */}
    <section id="starter-kit" className="scroll-mt-20 border-b border-outline-variant bg-surface" aria-labelledby="kit-title">
      <div className="shell grid grid-cols-1 items-center gap-12 py-20 lg:grid-cols-12">
        <div className="relative p-4 lg:col-span-5">
          <div aria-hidden className="absolute top-0 left-0 hidden h-3/4 w-3/4 rounded-sm bg-green sm:block" />
          <div className="relative z-10 overflow-hidden rounded-sm border-2 border-primary bg-surface">
            <Image src={starterKitPhoto} alt="A professional setting up an AI agent on a laptop" className="aspect-[4/3] w-full object-cover" sizes="(min-width: 1024px) 460px, 100vw" placeholder="blur" />
          </div>
        </div>
        <div className="flex flex-col gap-6 lg:col-span-7">
          <div className="flex flex-col gap-3">
            <p className="eyebrow">06 / Included with enrolment</p>
            <h2 id="kit-title" className={sectionHead}>The Personal AI Agent Starter Kit</h2>
            <p className="text-muted">You don&apos;t start from a blank screen. Every student can download a tested kit of templates, skills and guides to get their agent running faster.</p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {KIT.map((item) => <div key={item.title} className="flex flex-col gap-1 rounded border border-outline-variant bg-paper p-4"><span className="font-semibold text-primary">{item.title}</span><span className="text-sm text-muted">{item.body}</span></div>)}
          </div>
        </div>
      </div>
    </section>

    {/* Instructor: shown only once an admin has entered verified details. */}
    {instructor.show && instructor.name && <section className="border-b border-outline-variant" aria-labelledby="instructor-title">
      <div className="shell grid grid-cols-1 items-center gap-12 py-20 lg:grid-cols-12">
        <div className="order-2 flex flex-col gap-5 lg:order-1 lg:col-span-7">
          <p className="eyebrow">07 / Your instructor</p>
          <h2 id="instructor-title" className={sectionHead}>{instructor.name}</h2>
          {instructor.title && <p className="font-semibold text-primary">{instructor.title}</p>}
          <p className="text-lg whitespace-pre-line text-muted">{instructor.bio}</p>
        </div>
        {instructor.photoUrl && <div className="order-1 flex justify-center py-4 lg:order-2 lg:col-span-5">
          <div className="relative w-72 sm:w-80">
            <div aria-hidden className="absolute -right-4 -bottom-4 size-48 rounded-full bg-yellow" />
            <div className="relative z-10 overflow-hidden rounded-sm border-2 border-primary bg-surface">
              {/* eslint-disable-next-line @next/next/no-img-element -- admin-provided URL */}
              <img src={instructor.photoUrl} alt={instructor.name} className="aspect-[3/4] w-full object-cover grayscale" />
            </div>
          </div>
        </div>}
      </div>
    </section>}

    {/* FAQ */}
    <section id="faq" className="scroll-mt-20 border-b border-outline-variant bg-surface" aria-labelledby="faq-title">
      <div className="shell grid grid-cols-1 items-start gap-12 py-20 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-5">
          <p className="eyebrow">{instructor.show && instructor.name ? "08" : "07"} / Questions</p>
          <h2 id="faq-title" className={sectionHead}>Everything you should know before enrolling.</h2>
          <p className="text-muted">Straight answers on format, requirements, pricing and what you get.</p>
        </div>
        <div className="divide-y divide-outline-variant border-y border-outline-variant lg:col-span-7">
          {[...FAQ, { q: "What is the refund policy?", a: settings["refund.policy"] }].filter((item) => item.a).map((item, index) => <details key={item.q} name="faq" open={index === 0} className="group">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-2 py-4 font-semibold text-primary hover:bg-surface-low [&::-webkit-details-marker]:hidden">{item.q}<span aria-hidden className="text-2xl leading-none font-normal transition-transform group-open:rotate-45">+</span></summary>
            <p className="px-2 pt-1 pb-5 whitespace-pre-line text-muted">{item.a}</p>
          </details>)}
        </div>
      </div>
    </section>

    {/* Enrol */}
    {quote && course && <section id="pricing" className="scroll-mt-20 py-20" aria-labelledby="price-title">
      <div className="mx-auto w-[min(960px,100%-2.5rem)]">
        <article className="grid grid-cols-1 gap-8 rounded border-2 border-primary bg-surface p-8 md:p-12 lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="flex flex-col gap-4">
            <p className="eyebrow">Enrol today, start straight away</p>
            <h2 id="price-title" className="font-display text-display-lg-mobile font-bold text-primary text-balance md:text-[2.75rem] md:leading-[3.125rem]">{course.title}</h2>
            <p className="text-muted">Build, customise and deploy your own Hermes Agent with written lessons, weekly live classes, recordings and the Starter Kit.</p>
            <ul className="grid grid-cols-1 gap-x-6 gap-y-2.5 pt-2 sm:grid-cols-2">{INCLUDED.map((item) => <li key={item} className="flex items-center gap-2 text-sm text-body"><CircleCheck aria-hidden className="size-4 shrink-0 text-green" />{item}</li>)}</ul>
          </div>
          <div className="flex flex-col gap-4 rounded border border-outline-variant bg-surface-low p-6 lg:min-w-72">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-semibold tracking-wider text-muted uppercase">One-time payment</span>
              <span className="font-display text-[2.75rem] leading-none font-bold text-primary tabular-nums">{formatNaira(quote.amountKobo)}</span>
              {quote.discountKobo > 0 && <span className="text-sm text-muted"><span className="line-through">{formatNaira(quote.listPriceKobo)}</span> · {quote.discount?.name}</span>}
              <span className="pt-1 text-sm text-muted">Instant access to every lesson and the Starter Kit</span>
            </div>
            <Link href="/signup" className={buttonClasses({ size: "lg", className: "w-full" })}>Enrol now<ArrowRight aria-hidden className="size-4" /></Link>
            <p className="text-center text-xs text-muted">Pay securely with Paystack: card, bank transfer or USSD.</p>
          </div>
        </article>
      </div>
    </section>}
  </>;
}
