import Link from "next/link";
import { Menu } from "lucide-react";
import { LearnLockup } from "@/components/brand/hyrax-logo";
import { buttonClasses } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/guards";

const links = [
  { href: "/#curriculum", label: "Curriculum" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
];

export async function SiteHeader() {
  const user = await getCurrentUser();
  return <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/95 backdrop-saturate-150">
    <div className="shell flex h-16 items-center justify-between gap-4">
      <Link href="/" aria-label="Learn Hyrax home" className="text-xl"><LearnLockup /></Link>
      <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
        {links.map((link) => <Link key={link.href} href={link.href} className="rounded-lg px-3 py-2 text-sm font-semibold text-muted hover:bg-sand hover:text-ink">{link.label}</Link>)}
      </nav>
      <div className="flex items-center gap-2">
        {user ? <Link href="/dashboard" className={buttonClasses({ size: "sm" })}>My dashboard</Link> : <>
          <Link href="/login" className={buttonClasses({ variant: "ghost", size: "sm", className: "hidden sm:inline-flex" })}>Sign in</Link>
          <Link href="/signup" className={buttonClasses({ size: "sm" })}>Enrol now</Link>
        </>}
        <details className="relative md:hidden">
          <summary aria-label="Open menu" className="grid size-10 cursor-pointer list-none place-items-center rounded-lg hover:bg-sand [&::-webkit-details-marker]:hidden"><Menu aria-hidden className="size-5" /></summary>
          <nav aria-label="Mobile" className="card absolute right-0 mt-2 grid w-56 gap-1 p-2">
            {links.map((link) => <Link key={link.href} href={link.href} className="rounded-lg px-3 py-2.5 font-semibold hover:bg-sand">{link.label}</Link>)}
            {!user && <Link href="/login" className="rounded-lg px-3 py-2.5 font-semibold hover:bg-sand">Sign in</Link>}
          </nav>
        </details>
      </div>
    </div>
  </header>;
}
