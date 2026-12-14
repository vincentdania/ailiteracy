import { AnnouncementBanner } from "@/components/layout/announcement-banner";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <>
    <a href="#main" className="skip-link">Skip to content</a>
    <AnnouncementBanner />
    <SiteHeader />
    <main id="main">{children}</main>
    <SiteFooter />
  </>;
}
