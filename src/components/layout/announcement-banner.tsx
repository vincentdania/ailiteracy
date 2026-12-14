import { getSetting } from "@/lib/settings";
import { cn } from "@/lib/utils";

/** The optional one-line announcement admins set in Settings. Renders nothing when empty. */
export async function AnnouncementBanner({ className }: { className?: string }) {
  const text = await getSetting("site.announcement");
  if (!text) return null;
  return <div role="status" className={cn("bg-ink px-5 py-2.5 text-center text-sm font-semibold text-white", className)}>{text}</div>;
}
