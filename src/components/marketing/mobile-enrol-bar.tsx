"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** A phone-only enrol button that appears once the hero's own button has scrolled out of view. */
export function MobileEnrolBar({ label, watchId }: { label: string; watchId: string }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const target = document.getElementById(watchId);
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(Boolean(entry && !entry.isIntersecting && entry.boundingClientRect.top < 0)));
    observer.observe(target);
    return () => observer.disconnect();
  }, [watchId]);
  return <div className={cn("mobile-enrol-bar fixed inset-x-0 bottom-0 z-30 border-t border-outline-variant bg-paper px-4 py-3 transition-transform duration-200 sm:hidden", visible ? "translate-y-0" : "translate-y-full")} aria-hidden={!visible}>
    <Link href="/signup" tabIndex={visible ? 0 : -1} className={buttonClasses({ size: "lg", className: "w-full" })}>{label}</Link>
  </div>;
}
