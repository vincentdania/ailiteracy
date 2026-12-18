import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, CircleCheck, Database, FileText, MessagesSquare, Puzzle, Sun, Table2 } from "lucide-react";
import { MobileEnrolBar } from "@/components/marketing/mobile-enrol-bar";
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

/* Every claim on this page must match the course content in content/course and content/starter-kit. Keep copy short. */

const BUILDS = [
  { icon: Sun, tone: "bg-yellow text-primary", title: "Morning briefing", body: "Your priorities, sent to you each morning." },
  { icon: MessagesSquare, tone: "bg-secondary text-white", title: "Customer replies", body: "Answers drafted from your FAQ and prices, for your approval." },
  { icon: FileText, tone: "bg-coral text-black", title: "Meeting follow-ups", body: "Notes in. Summary, actions and email draft out." },
  { icon: Table2, tone: "bg-green text-white", title: "Weekly report", body: "A clean Friday update without the copy and paste." },
];

const WEEK_TONES: Record<number, string> = { 1: "bg-yellow text-primary", 2: "bg-secondary text-white", 3: "bg-coral text-black", 4: "bg-green text-white" };

const FAQ = [
  { q: "Do I need to know how to code?", a: "No. You'll copy a few commands and edit plain-text files. Every step is explained." },
  { q: "Are the lessons videos?", a: "No. Lessons are written step-by-step guides with screenshots. The weekly live classes are recorded." },
  { q: "What do I need?", a: "A laptop or desktop, a stable internet connection and an account with an AI model provider. The course shows you the options and what they cost." },
  { q: "Is it self-paced?", a: "Yes. Everything opens as soon as you pay. Four weeks is the recommended pace." },
  { q: "How long do I keep access?", a: "For good. The lessons, Starter Kit and recordings stay available." },
];

const heading = "font-display text-headline-lg-mobile font-bold text-primary text-balance md:text-headline-lg";

export default async function HomePage() {
  const course = await getFlagshipCourse();
  const [quote, outline, settings] = await Promise.all([
    course ? quoteCourse(course) : null,
    course ? getCourseOutline(course.id) : [],
    getSettings(["instructor.profile", "refund.policy"] as const),
  ]);
  const price = quote ? formatNaira(quote.amountKobo) : null;
  const enrolLabel = price ? `Enrol now · ${price}` : "Enrol now";
  const instructor = settings["instructor.profile"];
  const lessonCount = outline.reduce((total, week) => total + week.lessons.length, 0);
  const faq = [...FAQ, ...(settings["refund.policy"] ? [{ q: "What is the refund policy?", a: settings["refund.policy"] }] : [])];
  const included = [
    lessonCount > 0 ? `${lessonCount} written lessons with exercises` : "Written lessons with exercises",
    "Weekly live class, recorded",
    "Personal AI Agent Starter Kit",
    "Telegram student community",
    "Final project review",
    "Verifiable certificate",
  ];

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
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } })) },
  ].filter(Boolean);

  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />

    {/* Hero */}
    <section className="border-b border-outline-variant">
      <div className="shell grid grid-cols-1 items-center gap-12 py-14 lg:grid-cols-2 lg:gap-16 lg:py-20">
        <div className="flex flex-col items-start gap-6">
          <p className="eyebrow">Personal AI Agents Masterclass</p>
          <h1 className="font-display text-display-lg-mobile font-bold text-primary text-balance md:text-display-lg">Build an AI agent that works for you.</h1>
          <p className="max-w-md text-lg text-muted">Set up Hermes Agent, teach it how you work and hand it your repetitive tasks. No coding needed.</p>
          <div id="hero-cta" className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Link href="/signup" className={buttonClasses({ size: "lg" })}>{enrolLabel}<ArrowRight aria-hidden className="size-4" /></Link>
            <Link href="#curriculum" className={buttonClasses({ size: "lg", variant: "secondary" })}>See the 4 weeks</Link>
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
            {["One-time payment", "Instant access", "Weekly live class"].map((item) => <li key={item} className="flex items-center gap-1.5"><CircleCheck aria-hidden className="size-4 text-green" />{item}</li>)}
          </ul>
        </div>

        {/* An illustration of a working agent, not a screenshot of a real account. */}
        <figure className="relative">
          <div aria-hidden className="absolute -top-5 -right-3 hidden size-24 rounded-full bg-yellow sm:block" />
          <div aria-hidden className="absolute -bottom-5 -left-3 hidden size-20 bg-secondary sm:block" />
          <div className="relative z-10 overflow-hidden rounded border-2 border-primary bg-surface" aria-hidden>
            <div className="flex items-center justify-between border-b border-outline-variant bg-surface-low px-5 py-3">
              <span className="flex items-center gap-2.5 font-mono text-mono-sm text-primary"><span className="size-2.5 rounded-full bg-green" />hermes / my-assistant</span>
              <span className="font-mono text-mono-sm text-muted">08:05 WAT</span>
            </div>
            <div className="grid gap-4 p-5 sm:p-6">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded border border-outline-variant bg-surface-low p-3"><p className="flex items-center gap-1.5 font-mono text-mono-sm text-secondary"><Database className="size-3.5" />MEMORY.md</p><p className="mt-1 text-sm text-body">Your tone, prices and priorities</p></div>
                <div className="rounded border border-outline-variant bg-surface-low p-3"><p className="flex items-center gap-1.5 font-mono text-mono-sm text-green"><Puzzle className="size-3.5" />3 skills</p><p className="mt-1 text-sm text-body">Briefing, replies, follow-ups</p></div>
              </div>
              <div className="grid gap-3 rounded border border-primary p-4">
                <p className="text-xs font-semibold tracking-wider text-primary uppercase">Waiting for your approval</p>
                <p className="text-body">3 customer replies and 1 follow-up email drafted.</p>
                <div className="flex gap-2.5">
                  <span className="inline-flex items-center gap-1.5 rounded bg-primary px-3.5 py-2 text-xs font-semibold text-white"><Check className="size-4" />Approve</span>
                  <span className="inline-flex items-center rounded border border-outline-variant px-3.5 py-2 text-xs font-semibold text-primary">Review</span>
                </div>
              </div>
            </div>
          </div>
          <figcaption className="relative z-10 mt-3 text-right text-xs text-subtle">Illustration</figcaption>
        </figure>
      </div>
    </section>

    {/* What you'll build */}
    <section id="builds" className="scroll-mt-20 border-b border-outline-variant bg-surface" aria-labelledby="builds-title">
      <div className="shell py-16 lg:py-20">
        <p className="eyebrow">What you&apos;ll build</p>
        <h2 id="builds-title" className={cn("mt-3 max-w-xl", heading)}>Real work, handed to your agent.</h2>
        <ul className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BUILDS.map(({ icon: Icon, tone, title, body }) => <li key={title} className="flex items-start gap-4 rounded border border-outline-variant bg-paper p-5 sm:flex-col sm:gap-3">
            <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full", tone)}><Icon aria-hidden className="size-5" /></span>
            <div className="grid gap-1 sm:gap-3"><h3 className="text-lg font-semibold text-primary">{title}</h3><p className="text-sm text-muted">{body}</p></div>
          </li>)}
        </ul>
      </div>
    </section>

    {/* Four-week journey */}
    <section id="curriculum" className="scroll-mt-20 border-b border-outline-variant" aria-labelledby="pathway-title">
      <div className="shell py-16 lg:py-20">
        <p className="eyebrow">The 4-week journey</p>
        <h2 id="pathway-title" className={cn("mt-3 max-w-xl", heading)}>From setup to a working agent.</h2>
        <ol className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {outline.map((week) => <li key={week.id} className="flex flex-col gap-3 rounded border border-outline-variant bg-surface p-5">
            <span className={cn("self-start rounded-sm border border-primary px-2.5 py-0.5 font-mono text-mono-sm", (week.weekNumber && WEEK_TONES[week.weekNumber]) || "bg-surface text-primary")}>WEEK {String(week.weekNumber ?? "").padStart(2, "0")}</span>
            <h3 className="text-lg font-semibold text-primary">{week.title}</h3>
            <p className="text-sm text-muted">{week.outcome}</p>
            <p className="mt-auto border-t border-outline-variant pt-3 font-mono text-mono-sm text-muted">{week.lessons.length} lessons{week.quizzes.length > 0 && " · quiz"}{week.assignments.length > 0 && " · project"}</p>
          </li>)}
        </ol>
      </div>
    </section>

    {/* Starter Kit and how you learn */}
    <section id="starter-kit" className="scroll-mt-20 bg-primary text-inverse-on-surface" aria-labelledby="kit-title">
      <div className="shell grid grid-cols-1 items-center gap-12 py-16 lg:grid-cols-2 lg:py-20">
        <div className="flex flex-col gap-6">
          <p className="font-mono text-mono-sm tracking-wider text-yellow uppercase">Included</p>
          <h2 id="kit-title" className="font-display text-headline-lg-mobile font-bold text-balance md:text-headline-lg">You don&apos;t start from a blank screen.</h2>
          <p className="max-w-md text-inverse-primary">The Starter Kit gives you 8 tested skills, agent templates, deployment guides and a security checklist.</p>
          <ul className="grid gap-3">
            {["Written lessons you follow at your own pace", "One live class a week on Zoom or Meet, recorded", "Plain-English SKILL.md files, no programming"].map((item) => <li key={item} className="flex items-start gap-3"><CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-yellow" />{item}</li>)}
          </ul>
        </div>
        <div className="relative mx-auto w-full max-w-md lg:max-w-none">
          <div aria-hidden className="absolute -top-4 -left-4 hidden h-3/4 w-3/4 rounded-sm bg-green sm:block" />
          <div className="relative z-10 overflow-hidden rounded-sm border-2 border-inverse-primary">
            <Image src={starterKitPhoto} alt="A professional setting up an AI agent on a laptop" className="aspect-[4/3] w-full object-cover" sizes="(min-width: 1024px) 560px, 100vw" placeholder="blur" />
          </div>
        </div>
      </div>
    </section>

    {/* Instructor: shown only once an admin has entered verified details. */}
    {instructor.show && instructor.name && <section className="border-b border-outline-variant" aria-labelledby="instructor-title">
      <div className="shell flex flex-col gap-6 py-16 sm:flex-row sm:items-center">
        {/* eslint-disable-next-line @next/next/no-img-element -- admin-provided URL */}
        {instructor.photoUrl && <img src={instructor.photoUrl} alt={instructor.name} className="size-28 shrink-0 rounded-sm border-2 border-primary object-cover grayscale" />}
        <div className="grid max-w-2xl gap-2">
          <p className="eyebrow">Your instructor</p>
          <h2 id="instructor-title" className="font-display text-headline-md font-bold text-primary">{instructor.name}</h2>
          {instructor.title && <p className="font-semibold text-muted">{instructor.title}</p>}
          <p className="whitespace-pre-line text-muted">{instructor.bio}</p>
        </div>
      </div>
    </section>}

    {/* Offer */}
    {quote && course && <section id="pricing" className="scroll-mt-20 border-b border-outline-variant bg-surface" aria-labelledby="price-title">
      <div className="shell py-16 lg:py-20">
        <article className="mx-auto grid max-w-4xl grid-cols-1 overflow-hidden rounded border-2 border-primary md:grid-cols-[1fr_20rem]">
          <div className="flex flex-col gap-5 p-8 md:p-10">
            <p className="eyebrow">Everything included</p>
            <h2 id="price-title" className={heading}>{course.title}</h2>
            <ul className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">{included.map((item) => <li key={item} className="flex items-center gap-2 text-sm text-body"><CircleCheck aria-hidden className="size-4 shrink-0 text-green" />{item}</li>)}</ul>
          </div>
          <div className="flex flex-col justify-center gap-4 border-t-2 border-primary bg-surface-low p-8 md:border-t-0 md:border-l-2">
            <p className="text-xs font-semibold tracking-wider text-muted uppercase">One-time payment</p>
            <p className="font-display text-[2.75rem] leading-none font-bold text-primary tabular-nums">{formatNaira(quote.amountKobo)}</p>
            {quote.discountKobo > 0 && <p className="text-sm text-muted"><span className="line-through">{formatNaira(quote.listPriceKobo)}</span> · {quote.discount?.name}</p>}
            <Link href="/signup" className={buttonClasses({ size: "lg", className: "w-full" })}>Enrol now<ArrowRight aria-hidden className="size-4" /></Link>
            <p className="text-xs text-muted">Secure payment by Paystack: card, transfer or USSD. Instant access.</p>
          </div>
        </article>
      </div>
    </section>}

    {/* FAQ */}
    <section id="faq" className="scroll-mt-20" aria-labelledby="faq-title">
      <div className="shell grid grid-cols-1 gap-10 py-16 lg:grid-cols-[1fr_1.6fr] lg:py-20">
        <div className="flex flex-col gap-3">
          <p className="eyebrow">FAQ</p>
          <h2 id="faq-title" className={heading}>Quick answers.</h2>
        </div>
        <div className="divide-y divide-outline-variant border-y border-outline-variant">
          {faq.map((item) => <details key={item.q} name="faq" className="group">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold text-primary [&::-webkit-details-marker]:hidden">{item.q}<span aria-hidden className="text-2xl leading-none font-normal transition-transform group-open:rotate-45">+</span></summary>
            <p className="pb-5 whitespace-pre-line text-muted">{item.a}</p>
          </details>)}
        </div>
      </div>
    </section>

    {/* Final call to action */}
    <section className="border-t border-outline-variant bg-surface">
      <div className="shell flex flex-col items-start justify-between gap-6 py-14 sm:flex-row sm:items-center">
        <h2 className="font-display text-headline-lg-mobile font-bold text-primary text-balance md:text-headline-md">Your AI agent is four weeks away.</h2>
        <Link href="/signup" className={buttonClasses({ size: "lg" })}>{enrolLabel}<ArrowRight aria-hidden className="size-4" /></Link>
      </div>
    </section>

    {/* Phones: keep the enrol button in reach once the hero's has scrolled away. */}
    <MobileEnrolBar label={enrolLabel} watchId="hero-cta" />
  </>;
}
