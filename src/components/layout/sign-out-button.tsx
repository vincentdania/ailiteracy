import { LogOut } from "lucide-react";
import { signOutAction } from "@/app/actions/auth";
import { cn } from "@/lib/utils";

export function SignOutButton({ className }: { className?: string }) {
  return <form action={signOutAction}>
    <button type="submit" className={cn("flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-[0.95rem] font-semibold text-muted hover:bg-sand hover:text-ink", className)}>
      <LogOut aria-hidden className="size-5" />Sign out
    </button>
  </form>;
}
