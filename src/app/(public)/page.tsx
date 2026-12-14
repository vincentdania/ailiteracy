import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpenCheck, CalendarClock, Check, FileCode2, MessagesSquare, Puzzle, ShieldCheck, Video, Workflow } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { getFlagshipCourse } from "@/lib/course";
import { getCourseOutline } from "@/lib/learning";
import { formatNaira } from "@/lib/money";
import { quoteCourse } from "@/lib/pricing";
import { getSettings } from "@/lib/settings";
import { siteUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "Personal AI Agents Masterclass · Build Your Personal AI Agent · Learn Hyrax" },
  description: "A practical course for non-programmers. Deploy Hermes Agent, personalise it, install and write SKILL.md skills, and put your own AI agent to work. One-time payment, self-paced, with weekly live classes.",
  alternates: { canonical: "/" },
};

const WHY = [
  { title: "Chat assistants wait to be asked", body: "A personal AI agent can remember your context, use tools you allow and carry out multi-step tasks, so you spend less time copying and pasting between apps." },
  { title: "It works the way you work", body: "You decide its instructions, its memory and what it can reach. It becomes an assistant shaped around your job or business, not a generic chatbot." },
  { title: "You stay in control", body: "You set permissions and approvals, so anything important waits for your yes. The course treats safety as a skill, not an afterthought." },
];

const LEARN = [
  "Deploy Hermes Agent and connect it to an AI model",
  "Give your agent an identity, instructions and memory",
  "Find, evaluate and install existing AI skills",
  "Understand how SKILL.md files are structured",
  "Write and test your own custom skills",
  "Connect your agent to tools and supported services",
  "Build multi-step workflows with human approval",
  "Use your agent every day to get real work done",
];

const BUILD = [
  { icon: BookOpenCheck, title: "Your own running agent", body: "A deployed, tested Hermes Agent configured with your model, your instructions and your preferences." },
  { icon: Puzzle, title: "A personal skills library", body: "Installed skills you have vetted, plus SKILL.md skills you wrote yourself for tasks you repeat." },
  { icon: Workflow, title: "Practical workflows", body: "Multi-step routines for research, drafting, planning and follow-ups, with approvals where they matter." },
  { icon: ShieldCheck, title: "A personal AI operating system", body: "One assistant that knows your context and works across your tools, with clear limits you set." },
];

const STEPS = [
  { title: "Create your account", body: "Sign up with your email or Google." },
  { title: "Pay once", body: "Pay securely with Paystack by card, transfer or USSD." },
  { title: "Get instant access", body: "Every lesson opens immediately. Join the Telegram community." },
  { title: "Learn and build", body: "Follow the four-week pathway at your own pace and join the weekly live class." },
  { title: "Show your agent", body: "Submit your final project and earn a certificate that anyone can verify." },
];

const AUDIENCE = [
  { title: "Professionals", body: "Hand off research, drafting, summaries and follow-ups." },
  { title: "Entrepreneurs and business owners", body: "Build an assistant that handles routine work around your business." },
  { title: "Students", body: "Learn a practical, in-demand skill by building something real." },
  { title: "Anyone curious about AI agents", body: "No programming background needed. If you can follow steps and copy a command, you can do this." },
];

const FAQ = [
  { q: "Do I need to know how to code?", a: "No. The course is about practical setup and use, not programming. You will copy a few commands and edit plain-text files, and every step is explained." },
  { q: "What is Hermes Agent?", a: "Hermes Agent is an open-source AI agent by Nous Research that you run for yourself. You choose the AI model it uses, give it instructions and memory, and extend it with skills." },
  { q: "What do I need to take part?", a: "A laptop or desktop computer, a reliable internet connection and an account with an AI model provider. Some providers charge for usage; the course shows you the options so you can choose." },
  { q: "Is the course self-paced?", a: "Yes. All lessons open immediately after payment. The four weeks are a recommended pace, and you can move faster or slower." },
  { q: "Are the lessons videos?", a: "No. Lessons are clear written guides with screenshots, diagrams, code you can copy and practical exercises. Weekly live classes are recorded, and recordings stay available to students." },
  { q: "How do the live classes work?", a: "There is one practical demonstration each week on Zoom or Google Meet. Times are shown in West Africa Time, and you can suggest topics for upcoming classes from your dashboard." },
  { q: "Do I get a certificate?", a: "Yes, once you complete the required lessons, pass the quizzes and have your final project approved. Each certificate has an ID that anyone can verify on this site." },
  { q: "How long do I have access?", a: "Your enrolment does not expire. You keep access to the lessons, resources and recordings." },
];

export default async function HomePage() {
  const course = await getFlagshipCourse();
  const [quote, outline, settings] = await Promise.all([
    course ? quoteCourse(course) : null,
    course ? getCourseOutline(course.id) : [],
    getSettings(["instructor.profile", "community.telegramUrl", "refund.policy"] as const),
  ]);
  const price = quote ? formatNaira(quote.amountKobo) : null;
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

    {/* 1. Hero */}
    <section className="shell grid gap-10 pt-12 pb-16 sm:pt-20 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:pb-24">
      <div className="grid gap-6">
        <p className="eyebrow">Personal AI Agents Masterclass</p>
        <h1 className="display text-[2.5rem] sm:text-[3.5rem]">Build Your Personal AI Agent. Put It to Work.</h1>
        <p className="max-w-xl text-lg text-body">Learn how to deploy, customise and operate Hermes Agent as your personal AI assistant. Discover powerful AI skills, create your own and automate tasks that matter to you.</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/signup" className={buttonClasses({ size: "lg" })}>Enrol Now</Link>
          <Link href="#curriculum" className={buttonClasses({ size: "lg", variant: "secondary" })}>Explore the Curriculum</Link>
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
          {price && <li className="flex items-center gap-1.5"><Check aria-hidden className="size-4 text-accent" />{price} one-time</li>}
          <li className="flex items-center gap-1.5"><Check aria-hidden className="size-4 text-accent" />No coding required</li>
          <li className="flex items-center gap-1.5"><Check aria-hidden className="size-4 text-accent" />Weekly live classes</li>
        </ul>
      </div>
      <div className="card grid gap-4 p-6 sm:p-8" aria-label="Course at a glance">
        <p className="eyebrow">At a glance</p>
        <dl className="grid gap-4">
          {[["Format", "Written lessons, exercises and quizzes"], ["Pace", "Recommended four weeks, self-paced"], ["Live learning", "One practical demonstration every week"], ["Community", "Official Telegram group"], ["Outcome", "A working personal AI agent and a verifiable certificate"]].map(([term, detail]) => <div key={term} className="grid grid-cols-[7.5rem_1fr] gap-3 border-b border-line pb-3 last:border-0 last:pb-0"><dt className="text-sm text-muted">{term}</dt><dd className="font-semibold">{detail}</dd></div>)}
        </dl>
      </div>
    </section>

    {/* 2. Why personal AI agents matter */}
    <section className="border-y border-line bg-surface py-16 sm:py-20" aria-labelledby="why">
      <div className="shell grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="grid content-start gap-3"><p className="eyebrow">Why it matters</p><h2 id="why" className="display text-3xl sm:text-[2.5rem]">From answering questions to getting work done</h2></div>
        <div className="grid gap-8">{WHY.map((item, index) => <div key={item.title} className="grid grid-cols-[2.5rem_1fr] gap-4"><span className="font-display text-2xl font-bold text-accent">0{index + 1}</span><div><h3 className="text-lg font-semibold">{item.title}</h3><p className="mt-1 text-body">{item.body}</p></div></div>)}</div>
      </div>
    </section>

    {/* 3. What students will learn */}
    <section className="shell py-16 sm:py-20" aria-labelledby="learn">
      <div className="grid max-w-2xl gap-3"><p className="eyebrow">What you&apos;ll learn</p><h2 id="learn" className="display text-3xl sm:text-[2.5rem]">Practical skills, not programming theory</h2></div>
      <ul className="mt-10 grid gap-x-10 gap-y-4 sm:grid-cols-2">{LEARN.map((item) => <li key={item} className="flex gap-3 border-b border-line pb-4 text-lg"><Check aria-hidden className="mt-1 size-5 shrink-0 text-accent" />{item}</li>)}</ul>
    </section>

    {/* 4. What students will build */}
    <section className="bg-ink py-16 text-white sm:py-20" aria-labelledby="build">
      <div className="shell">
        <div className="grid max-w-2xl gap-3"><p className="eyebrow text-accent-soft">What you&apos;ll build</p><h2 id="build" className="display text-3xl sm:text-[2.5rem]">Leave with an assistant that works for you</h2></div>
        <div className="mt-10 grid gap-px overflow-hidden rounded-card bg-white/15 sm:grid-cols-2">{BUILD.map(({ icon: Icon, title, body }) => <div key={title} className="grid gap-3 bg-ink p-6 sm:p-8"><Icon aria-hidden className="size-6 text-accent" /><h3 className="text-lg font-semibold">{title}</h3><p className="text-white/80">{body}</p></div>)}</div>
      </div>
    </section>

    {/* 5. Four-week pathway */}
    <section id="curriculum" className="shell scroll-mt-20 py-16 sm:py-20" aria-labelledby="pathway">
      <div className="grid max-w-2xl gap-3"><p className="eyebrow">The four-week pathway</p><h2 id="pathway" className="display text-3xl sm:text-[2.5rem]">A clear path from setup to real work</h2><p className="text-body">All lessons open on day one. The weeks are a recommended rhythm that matches the live classes, so you always know what to do next.</p></div>
      <ol className="mt-10 grid gap-4 lg:grid-cols-4">
        {outline.map((module) => <li key={module.id} className="card grid content-start gap-3 p-6">
          <p className="eyebrow">Week {module.weekNumber}</p>
          <h3 className="font-display text-xl font-semibold">{module.title}</h3>
          <p className="text-sm text-body">{module.summary}</p>
          <p className="mt-auto border-t border-line pt-3 text-sm"><span className="font-semibold">Outcome: </span>{module.outcome}</p>
        </li>)}
      </ol>
    </section>

    {/* 6. How the programme works */}
    <section id="how-it-works" className="scroll-mt-20 border-y border-line bg-sand py-16 sm:py-20" aria-labelledby="how">
      <div className="shell">
        <div className="grid max-w-2xl gap-3"><p className="eyebrow">How it works</p><h2 id="how" className="display text-3xl sm:text-[2.5rem]">Simple from the first click</h2></div>
        <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">{STEPS.map((step, index) => <li key={step.title} className="grid content-start gap-2"><span className="grid size-10 place-items-center rounded-full bg-ink font-semibold text-white">{index + 1}</span><h3 className="mt-2 font-semibold">{step.title}</h3><p className="text-sm text-body">{step.body}</p></li>)}</ol>
      </div>
    </section>

    {/* 7. Who should enrol */}
    <section className="shell grid gap-10 py-16 sm:py-20 lg:grid-cols-[0.8fr_1.2fr]" aria-labelledby="who">
      <div className="grid content-start gap-3"><p className="eyebrow">Who it&apos;s for</p><h2 id="who" className="display text-3xl sm:text-[2.5rem]">Built for people who want results</h2><p className="text-body">This is not an advanced AI programming course. It is for people who want a capable assistant working for them.</p></div>
      <dl className="grid gap-6 sm:grid-cols-2">{AUDIENCE.map((item) => <div key={item.title} className="border-t-2 border-accent pt-4"><dt className="text-lg font-semibold">{item.title}</dt><dd className="mt-1 text-body">{item.body}</dd></div>)}</dl>
    </section>

    {/* 8. Live classes */}
    <section className="border-y border-line bg-surface py-16 sm:py-20" aria-labelledby="live">
      <div className="shell grid gap-10 lg:grid-cols-2 lg:items-center">
        <div className="grid gap-3"><p className="eyebrow">Live classes</p><h2 id="live" className="display text-3xl sm:text-[2.5rem]">See it done, live, every week</h2><p className="text-lg text-body">Each week includes a practical demonstration on Zoom or Google Meet. Bring your questions, watch real setups and troubleshooting, and suggest what the next class should cover.</p></div>
        <ul className="grid gap-4">
          {[{ icon: CalendarClock, text: "One scheduled session each week, shown in West Africa Time" }, { icon: Video, text: "Recordings of every class, kept separately from the lessons" }, { icon: MessagesSquare, text: "Topics shaped by student suggestions and upvotes" }].map(({ icon: Icon, text }) => <li key={text} className="flex items-start gap-4 rounded-xl border border-line p-5"><Icon aria-hidden className="mt-0.5 size-6 shrink-0 text-accent" /><span className="text-lg">{text}</span></li>)}
        </ul>
      </div>
    </section>

    {/* 9. Skills library */}
    <section className="shell py-16 sm:py-20" aria-labelledby="skills">
      <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <div className="grid gap-3">
          <p className="eyebrow">Skills library</p>
          <h2 id="skills" className="display text-3xl sm:text-[2.5rem]">Teach your agent new abilities</h2>
          <p className="text-lg text-body">Skills are packaged instructions your agent can use. Each lives in a <code className="rounded bg-sand px-1.5 py-0.5 font-mono text-base">SKILL.md</code> file written in plain language. You&apos;ll learn to find good ones, check them for safety and write your own.</p>
          <p className="text-body">Every student gets the <strong>Personal AI Agent Starter Kit</strong>: tested SKILL.md templates, deployment instructions and useful starter skills to download.</p>
        </div>
        <div className="overflow-hidden rounded-card border border-line bg-[#0b1a30] text-[#e6edf6]" aria-label="Example SKILL.md file">
          <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2.5 text-xs text-white/60"><FileCode2 aria-hidden className="size-4" />skills/meeting-follow-up/SKILL.md</div>
          <pre className="overflow-x-auto p-5 font-mono text-sm leading-relaxed"><code>{`---
name: meeting-follow-up
description: Turn meeting notes into a
  summary and a follow-up email draft.
---

# Meeting follow-up

1. Read the notes the user shares.
2. List decisions, owners and dates.
3. Draft a short follow-up email.
4. Ask before sending anything.`}</code></pre>
        </div>
      </div>
    </section>

    {/* Instructor: shown only once an admin has entered verified details. */}
    {instructor.show && instructor.name && <section className="border-y border-line bg-sand py-16 sm:py-20" aria-labelledby="instructor">
      <div className="shell grid gap-8 sm:grid-cols-[auto_1fr] sm:items-center">
        {/* eslint-disable-next-line @next/next/no-img-element -- admin-provided URL */}
        {instructor.photoUrl && <img src={instructor.photoUrl} alt={instructor.name} className="size-36 rounded-card object-cover" />}
        <div className="grid max-w-2xl gap-2"><p className="eyebrow">Your instructor</p><h2 id="instructor" className="display text-3xl">{instructor.name}</h2>{instructor.title && <p className="font-semibold text-muted">{instructor.title}</p>}<p className="whitespace-pre-line text-body">{instructor.bio}</p></div>
      </div>
    </section>}

    {/* 10. FAQ */}
    <section id="faq" className="shell-narrow scroll-mt-20 py-16 sm:py-20" aria-labelledby="faq-title">
      <p className="eyebrow">FAQ</p>
      <h2 id="faq-title" className="display mt-3 text-3xl sm:text-[2.5rem]">Questions, answered</h2>
      <div className="mt-8 divide-y divide-line border-y border-line">
        {FAQ.map((item) => <details key={item.q} className="group py-1">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">{item.q}<span aria-hidden className="text-2xl font-normal text-accent transition-transform group-open:rotate-45">+</span></summary>
          <p className="pb-5 text-body">{item.a}</p>
        </details>)}
        <details className="group py-1">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">What is the refund policy?<span aria-hidden className="text-2xl font-normal text-accent transition-transform group-open:rotate-45">+</span></summary>
          <p className="pb-5 text-body">{settings["refund.policy"]}</p>
        </details>
      </div>
    </section>

    {/* 11. Pricing */}
    {quote && course && <section id="pricing" className="shell scroll-mt-20 pb-16 sm:pb-20" aria-labelledby="price">
      <div className="card mx-auto grid max-w-4xl gap-8 p-6 sm:p-10 md:grid-cols-[1fr_auto] md:items-center">
        <div className="grid gap-3">
          <p className="eyebrow">Pricing</p>
          <h2 id="price" className="display text-3xl">{course.title}</h2>
          <ul className="grid gap-2 text-body">{["Every lesson, exercise and quiz", "Weekly live classes and all recordings", "Personal AI Agent Starter Kit", "Telegram student community", "Final project review and verifiable certificate"].map((item) => <li key={item} className="flex gap-2"><Check aria-hidden className="mt-1 size-4 shrink-0 text-accent" />{item}</li>)}</ul>
        </div>
        <div className="grid justify-items-start gap-3 rounded-xl bg-sand p-6 md:min-w-64">
          <p className="text-sm text-muted">One-time payment</p>
          <p className="font-display text-5xl font-bold">{formatNaira(quote.amountKobo)}</p>
          {quote.discountKobo > 0 && <p className="text-sm text-muted"><span className="line-through">{formatNaira(quote.listPriceKobo)}</span> · {quote.discount?.name}</p>}
          <p className="text-sm text-muted">No subscription. Pay once, keep access.</p>
          <Link href="/signup" className={buttonClasses({ size: "lg", className: "w-full" })}>Enrol Now</Link>
        </div>
      </div>
    </section>}

    {/* 12. Final call to action */}
    <section className="bg-ink py-16 text-white sm:py-20">
      <div className="shell flex flex-wrap items-center justify-between gap-8">
        <div className="grid max-w-2xl gap-3"><h2 className="display text-3xl sm:text-[2.5rem]">Your personal AI agent is four weeks away.</h2><p className="text-lg text-white/80">Start today and learn at your own pace, with live support every week.</p></div>
        <Link href="/signup" className={buttonClasses({ size: "lg", variant: "accent" })}>Enrol Now<ArrowRight aria-hidden className="size-4" /></Link>
      </div>
    </section>
  </>;
}
