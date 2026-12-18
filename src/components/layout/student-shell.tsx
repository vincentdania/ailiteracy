import Link from "next/link";
import { BookOpen, LayoutDashboard, MessagesSquare, Shield, UserRound, Video } from "lucide-react";
import { LearnLockup } from "@/components/brand/hyrax-logo";
import { BottomNavLink, SideNavLink, type NavItem } from "@/components/layout/nav-link";
import { SignOutButton } from "@/components/layout/sign-out-button";
import type { CurrentUser } from "@/lib/guards";
import { can } from "@/lib/permissions";

/** The signed-in student layout: side navigation on desktop, bottom navigation on phones. */
export function StudentShell({ user, banner, children }: { user: CurrentUser; banner?: React.ReactNode; children: React.ReactNode }) {
  const items: NavItem[] = [
    { href: "/dashboard", label: "Dashboard", icon: <LayoutDashboard />, exact: true },
    { href: "/learn", label: "Course", icon: <BookOpen /> },
    { href: "/live", label: "Live", icon: <Video /> },
    { href: "/community", label: "Community", icon: <MessagesSquare /> },
    { href: "/account", label: "Account", icon: <UserRound /> },
  ];
  const isStaff = can(user.role, "admin.access");
  return <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
    <a href="#main" className="skip-link">Skip to content</a>
    <aside className="sticky top-0 hidden h-screen flex-col border-r border-line bg-surface px-4 py-6 lg:flex">
      <Link href="/" aria-label="Hyrax AI Academy home" className="px-2 text-xl"><LearnLockup /></Link>
      <nav aria-label="Student" className="mt-8 grid gap-1">{items.map((item) => <SideNavLink key={item.href} item={item} />)}</nav>
      <div className="mt-auto grid gap-1 border-t border-line pt-4">
        {isStaff && <SideNavLink item={{ href: "/admin", label: "Admin", icon: <Shield /> }} />}
        <p className="truncate px-3 pt-2 text-sm font-semibold">{user.name}</p>
        <p className="truncate px-3 text-xs text-subtle">{user.email}</p>
        <SignOutButton className="mt-2 justify-start" />
      </div>
    </aside>
    <div className="flex min-w-0 flex-col">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-paper/95 px-5 lg:hidden">
        <Link href="/dashboard" aria-label="Hyrax AI Academy dashboard" className="text-lg"><LearnLockup /></Link>
        {isStaff && <Link href="/admin" className="text-sm font-semibold text-muted">Admin</Link>}
      </header>
      <main id="main" className="flex-1 px-5 pt-6 pb-28 sm:px-8 lg:px-12 lg:pt-10 lg:pb-16">{banner}{children}</main>
      <nav aria-label="Student" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
        {items.map((item) => <BottomNavLink key={item.href} item={item} />)}
      </nav>
    </div>
  </div>;
}
