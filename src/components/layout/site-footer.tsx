import Link from "next/link";
import { LearnLockup } from "@/components/brand/hyrax-logo";

const links = [
  { href: "/#why-agents", label: "Why agents" },
  { href: "/#curriculum", label: "4-week journey" },
  { href: "/#starter-kit", label: "Starter Kit" },
  { href: "/#faq", label: "FAQ" },
  { href: "/verify", label: "Verify a certificate" },
  { href: "/login", label: "Sign in" },
];

export function SiteFooter() {
  return <footer className="border-t border-outline-variant bg-surface">
    <div className="shell flex flex-col gap-8 py-10 md:flex-row md:items-center md:justify-between">
      <div className="flex flex-col gap-2">
        <LearnLockup className="text-lg" />
        <p className="text-sm text-muted">Hyrax · The AI Enablement Company · learn.hyrax.ng</p>
      </div>
      <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        {links.map((link) => <Link key={link.href} href={link.href} className="text-muted transition-colors hover:text-primary">{link.label}</Link>)}
        <Link href="/signup" className="font-semibold text-secondary hover:text-primary">Enrol now</Link>
      </nav>
    </div>
    <div className="shell border-t border-outline-variant py-5 text-xs text-subtle">© {new Date().getFullYear()} Hyrax. All rights reserved.</div>
  </footer>;
}
