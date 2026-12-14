import Link from "next/link";
import { Menu } from "lucide-react";
import { LearnLockup } from "@/components/brand/hyrax-logo";
import { buttonClasses } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/guards";

const links = [
  { href: "/#why-agents", label: "Why agents" },
  { href: "/#builds", label: "What you'll build" },
  { href: "/#curriculum", label: "4-week journey" },
  { href: "/#starter-kit", label: "Starter Kit" },
  { href: "/#faq", label: "FAQ" },
];

export async function SiteHeader() {
  const user = await getCurrentUser();
  return <header className="sticky top-0 z-40 border-b border-outline-variant bg-paper">
    <div className="shell flex h-20 items-center justify-between gap-6">
      <Link href="/" aria-label="Hyrax AI Academy home" className="shrink-0 text-xl"><LearnLockup /></Link>
      <nav aria-label="Main" className="hidden items-center gap-7 lg:flex">
        {links.map((link) => <Link key={link.href} href={link.href} className="text-sm font-semibold text-on-surface-variant transition-colors hover:text-primary">{link.label}</Link>)}
      </nav>
      <div className="flex shrink-0 items-center gap-3">
        {user ? <Link href="/dashboard" className={buttonClasses({ size: "sm" })}>My dashboard</Link> : <>
          <Link href="/login" className="hidden px-3 py-2 text-sm font-semibold text-primary transition-colors hover:text-secondary sm:inline-flex">Sign in</Link>
          <Link href="/signup" className={buttonClasses({ size: "sm" })}>Enrol now</Link>
        </>}
        <details className="relative lg:hidden">
          <summary aria-label="Open menu" className="grid size-10 cursor-pointer list-none place-items-center rounded hover:bg-surface-low [&::-webkit-details-marker]:hidden"><Menu aria-hidden className="size-5" /></summary>
          <nav aria-label="Mobile" className="absolute right-0 mt-2 grid w-60 gap-1 rounded border border-primary bg-surface p-2">
            {links.map((link) => <Link key={link.href} href={link.href} className="rounded px-3 py-2.5 font-semibold hover:bg-surface-low">{link.label}</Link>)}
            {!user && <Link href="/login" className="rounded px-3 py-2.5 font-semibold hover:bg-surface-low">Sign in</Link>}
          </nav>
        </details>
      </div>
    </div>
  </header>;
}
