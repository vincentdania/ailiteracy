"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/** `icon` is a rendered element (not a component) so server layouts can pass it to this client component. */
export type NavItem = { href: string; label: string; icon: React.ReactNode; exact?: boolean; external?: boolean };

function isActive(pathname: string, item: NavItem) {
  return item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function SideNavLink({ item }: { item: NavItem }) {
  const pathname = usePathname();
  const active = !item.external && isActive(pathname, item);
  const icon = <span aria-hidden className="grid size-5 place-items-center [&>svg]:size-5">{item.icon}</span>;
  const className = cn("flex min-h-11 items-center gap-3 rounded-xl px-3 text-[0.95rem] font-semibold transition-colors", active ? "bg-ink text-white" : "text-muted hover:bg-sand hover:text-ink");
  if (item.external) return <a href={item.href} target="_blank" rel="noopener noreferrer" className={className}>{icon}{item.label}</a>;
  return <Link href={item.href} aria-current={active ? "page" : undefined} className={className}>{icon}{item.label}</Link>;
}

export function BottomNavLink({ item }: { item: NavItem }) {
  const pathname = usePathname();
  const active = !item.external && isActive(pathname, item);
  const className = cn("grid min-h-14 flex-1 place-items-center content-center gap-0.5 text-[0.7rem] font-semibold", active ? "text-ink" : "text-subtle");
  const inner = <><span aria-hidden className={cn("grid size-5 place-items-center [&>svg]:size-5", active && "text-accent")}>{item.icon}</span>{item.label}</>;
  if (item.external) return <a href={item.href} target="_blank" rel="noopener noreferrer" className={className}>{inner}</a>;
  return <Link href={item.href} aria-current={active ? "page" : undefined} className={className}>{inner}</Link>;
}
