import Link from "next/link";
import { Award, ArrowLeft, BookOpen, ClipboardCheck, CreditCard, Gauge, Mail, MessageSquareText, ScrollText, Settings, Tag, Users, Video } from "lucide-react";
import { LearnLockup } from "@/components/brand/hyrax-logo";
import { SideNavLink, type NavItem } from "@/components/layout/nav-link";
import { SignOutButton } from "@/components/layout/sign-out-button";
import { Badge } from "@/components/ui/badge";
import type { CurrentUser } from "@/lib/guards";
import { can, type Permission } from "@/lib/permissions";

const ITEMS: (NavItem & { permission: Permission })[] = [
  { href: "/admin", label: "Overview", icon: <Gauge />, exact: true, permission: "admin.access" },
  { href: "/admin/users", label: "People", icon: <Users />, permission: "students.view" },
  { href: "/admin/content", label: "Content", icon: <BookOpen />, permission: "content.manage" },
  { href: "/admin/submissions", label: "Submissions", icon: <ClipboardCheck />, permission: "submissions.review" },
  { href: "/admin/live", label: "Live classes", icon: <Video />, permission: "liveClasses.manage" },
  { href: "/admin/suggestions", label: "Suggestions", icon: <MessageSquareText />, permission: "suggestions.manage" },
  { href: "/admin/payments", label: "Payments", icon: <CreditCard />, permission: "payments.view" },
  { href: "/admin/pricing", label: "Pricing", icon: <Tag />, permission: "pricing.manage" },
  { href: "/admin/certificates", label: "Certificates", icon: <Award />, permission: "certificates.manage" },
  { href: "/admin/emails", label: "Emails", icon: <Mail />, permission: "settings.manage" },
  { href: "/admin/settings", label: "Settings", icon: <Settings />, permission: "settings.manage" },
  { href: "/admin/audit", label: "Audit log", icon: <ScrollText />, permission: "audit.view" },
];

/** The admin layout. Items a role cannot use are hidden; every page also checks permission on the server. */
export function AdminShell({ user, children }: { user: CurrentUser; children: React.ReactNode }) {
  const items = ITEMS.filter((item) => can(user.role, item.permission));
  return <div className="min-h-screen bg-[#f7f4ee] lg:grid lg:grid-cols-[248px_1fr]">
    <a href="#main" className="skip-link">Skip to content</a>
    <aside className="border-b border-line bg-surface px-4 py-4 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:border-r lg:border-b-0 lg:py-6">
      <div className="flex items-center justify-between gap-3 px-2">
        <Link href="/admin" aria-label="Hyrax AI Academy admin overview" className="text-lg"><LearnLockup /></Link>
        <Badge tone="accent">{user.role === "ADMIN" ? "Admin" : "Instructor"}</Badge>
      </div>
      <nav aria-label="Admin" className="mt-4 flex gap-1 overflow-x-auto lg:mt-8 lg:grid lg:overflow-visible">
        {items.map((item) => <div key={item.href} className="shrink-0"><SideNavLink item={item} /></div>)}
      </nav>
      <div className="mt-auto hidden gap-1 border-t border-line pt-4 lg:grid">
        <SideNavLink item={{ href: "/dashboard", label: "Student view", icon: <ArrowLeft />, exact: true }} />
        <p className="truncate px-3 pt-2 text-sm font-semibold">{user.name}</p>
        <SignOutButton />
      </div>
    </aside>
    <main id="main" className="min-w-0 px-5 py-6 sm:px-8 lg:px-10 lg:py-10">{children}</main>
  </div>;
}
