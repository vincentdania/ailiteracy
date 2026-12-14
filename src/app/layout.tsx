import type { Metadata, Viewport } from "next";
import { Fraunces, Public_Sans } from "next/font/google";
import "./globals.css";
import { siteUrl } from "@/lib/utils";

const fraunces = Fraunces({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-fraunces", display: "swap" });
const publicSans = Public_Sans({ subsets: ["latin"], weight: ["400", "600"], variable: "--font-public-sans", display: "swap" });

const description = "Learn how to deploy, customise and operate Hermes Agent as your personal AI assistant. A practical, self-paced course from Hyrax with weekly live classes.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Personal AI Agents Masterclass · Learn Hyrax", template: "%s · Learn Hyrax" },
  description,
  applicationName: "Learn Hyrax",
  manifest: "/manifest.json",
  category: "education",
  formatDetection: { telephone: false },
  icons: { icon: [{ url: "/icons/icon-source.svg", type: "image/svg+xml" }, { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }], apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }] },
  openGraph: { siteName: "Learn Hyrax", type: "website", locale: "en_NG", title: "Personal AI Agents Masterclass", description, images: [{ url: "/og.png", width: 1200, height: 630, alt: "Learn Hyrax" }] },
  twitter: { card: "summary_large_image", title: "Personal AI Agents Masterclass", description, images: ["/og.png"] },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { themeColor: "#10294f", colorScheme: "light", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en-NG" className={`${fraunces.variable} ${publicSans.variable}`}><body>{children}</body></html>;
}
