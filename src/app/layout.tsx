import { Suspense } from "react";
import { RevealOnce } from "@/components/reveal-once";
import { SmoothScroll } from "@/components/smooth-scroll";
import type { Metadata } from "next";
import {
  Libre_Franklin,
  Tajawal,
  Noto_Nastaliq_Urdu,
  Noto_Sans_Devanagari,
  Noto_Sans_Tamil,
} from "next/font/google";
import { AnalyticsConsent } from "@/components/analytics-consent";
import { RouteProgress, RouteProgressBar } from "@/components/route-progress";
import { SITE_URL } from "@/lib/site-url";
import { site } from "@/content/site";
import "./globals.css";

const libreFranklin = Libre_Franklin({
  variable: "--font-libre-franklin",
  subsets: ["latin"],
  display: "swap",
});

const arabic = Tajawal({
  variable: "--font-arabic",
  subsets: ["arabic"],
  weight: ["400", "500", "700"],
  display: "swap",
});
const urdu = Noto_Nastaliq_Urdu({
  variable: "--font-urdu",
  subsets: ["arabic"],
  display: "swap",
});
const devanagari = Noto_Sans_Devanagari({
  variable: "--font-devanagari",
  subsets: ["devanagari"],
  // Only needed for one rotating greeting, so it is not loaded up front.
  preload: false,
  display: "swap",
});
const tamil = Noto_Sans_Tamil({ variable: "--font-tamil", subsets: ["tamil"], preload: false, display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: site.name, template: `%s | ${site.name}` },
  description: site.tagline,
  applicationName: site.name,
  // "./" gives every page its own canonical address (its own path on the site).
  alternates: { canonical: "./" },
  openGraph: { type: "website", siteName: site.name, locale: "en_AU", title: site.name, description: site.tagline },
  twitter: { card: "summary_large_image", title: site.name, description: site.tagline },
};

export const viewport = { themeColor: "#0b0d0b" };

// The public site's header, footer and banner live in app/(site)/layout.tsx so that /admin does not get them.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${libreFranklin.variable} ${arabic.variable} ${urdu.variable} ${devanagari.variable} ${tamil.variable} h-full antialiased`}
    >
      <body id="top" className="min-h-full flex flex-col">
        {/* Runs before the first paint. The home page has a taller, see-through header, so these two marks (home, at the top) must be right from the very first frame. */}
        <script dangerouslySetInnerHTML={{ __html: 'var d=document.documentElement;d.dataset.home=location.pathname==="/"?"1":"0";d.dataset.top=(window.pageYOffset||0)>40?"0":"1";d.dataset.loading="1";var c="";try{c=localStorage.getItem("wis_analytics")||""}catch(e){c="no"}d.dataset.cookie=c==="yes"||c==="no"?"set":"unset";d.dataset.admin=location.pathname.indexOf("/admin")===0?"1":"0"' }} />
        <RouteProgressBar />
        <Suspense fallback={null}>
          <RouteProgress />
        </Suspense>
        <SmoothScroll />
        <Suspense fallback={null}>
          <RevealOnce />
        </Suspense>
        {children}
        <AnalyticsConsent gaId={process.env.NEXT_PUBLIC_GA_ID} />
      </body>
    </html>
  );
}
