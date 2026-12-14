import Link from "next/link";
import { HyraxWordmark } from "@/components/brand/hyrax-logo";

export function SiteFooter() {
  return <footer className="mt-24 border-t border-line bg-sand">
    <div className="shell grid gap-8 py-12 sm:grid-cols-[1.4fr_1fr_1fr]">
      <div className="grid content-start gap-3">
        <HyraxWordmark className="h-6 w-auto text-ink" title="Hyrax" />
        <p className="max-w-sm text-sm text-muted">Practical AI education from Hyrax. Build, customise and deploy AI agents that work for you.</p>
      </div>
      <nav aria-label="Course" className="grid content-start gap-2 text-sm">
        <p className="font-semibold">Course</p>
        <Link className="text-muted hover:text-ink" href="/#curriculum">Curriculum</Link>
        <Link className="text-muted hover:text-ink" href="/#pricing">Pricing</Link>
        <Link className="text-muted hover:text-ink" href="/#faq">FAQ</Link>
      </nav>
      <nav aria-label="Account" className="grid content-start gap-2 text-sm">
        <p className="font-semibold">Account</p>
        <Link className="text-muted hover:text-ink" href="/login">Sign in</Link>
        <Link className="text-muted hover:text-ink" href="/signup">Create an account</Link>
      </nav>
    </div>
    <div className="shell border-t border-line py-5 text-xs text-subtle">© {new Date().getFullYear()} Hyrax. All rights reserved.</div>
  </footer>;
}
