import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PageViewTracker } from "@/components/PageViewTracker";

export const metadata: Metadata = {
  title: "WushuPath — Singapore Wushu Results, Athlete Profiles & Logbooks",
  description:
    "A clearer view of your Wushu journey. NSG, Pesta Sukan, and National Wushu Championships results, A/B/C Taolu score breakdowns, and athlete progression in Singapore.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Montserrat:wght@600;700;800&family=Noto+Sans+SC:wght@400;500;700&display=swap"
        />
      </head>
      <body className="flex min-h-screen flex-col">
        <PageViewTracker />
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
