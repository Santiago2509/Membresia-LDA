import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Fraunces } from "next/font/google";
import "./globals.css";
import { CookieBanner } from "@/components/CookieBanner";
import { TrackingScripts } from "@/components/TrackingScripts";
import { SiteAnalytics } from "@/components/SiteAnalytics";
import { HeatmapTracker } from "@/components/HeatmapTracker";
import { SessionRecorder } from "@/components/SessionRecorder";
import { DEFAULT_DESCRIPTION, DEFAULT_SHARE_IMAGE, ORGANIZATION_JSON_LD, SITE_NAME, SITE_URL } from "@/lib/seo";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta-sans",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-fraunces",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Libre de Ansiedad | Centro de Psicología Especializado en Ansiedad",
    template: "%s | Libre de Ansiedad",
  },
  description: DEFAULT_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    type: "website",
    locale: "es_CO",
    siteName: SITE_NAME,
    title: "Libre de Ansiedad | Centro de Psicología Especializado en Ansiedad",
    description: DEFAULT_DESCRIPTION,
    images: [{ url: DEFAULT_SHARE_IMAGE, alt: "Psic. Nelson Arturo, Libre de Ansiedad" }],
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning className={`h-full scroll-smooth ${plusJakartaSans.variable} ${fraunces.variable}`}>
      <head>
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0&display=block" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block" rel="stylesheet" />
        {/* Aplica el tamaño de letra elegido antes de pintar, para que no "salte" */}
        <script
          dangerouslySetInnerHTML={{
            __html: "try{var s=localStorage.getItem('lda-font-scale');if(s){document.documentElement.style.setProperty('--lda-font-scale',s)}}catch(e){}",
          }}
        />
      </head>
      <body className="bg-paper font-body-md text-ink antialiased min-h-screen flex flex-col">
        {/* Datos del centro para Google */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ORGANIZATION_JSON_LD) }}
        />
        {children}
        <CookieBanner />
        <TrackingScripts />
        <SiteAnalytics />
        <HeatmapTracker />
        <SessionRecorder />
      </body>
    </html>
  );
}
