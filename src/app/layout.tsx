import type { Metadata, Viewport } from "next";
import { Google_Sans } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { SITE, siteUrl } from "@/lib/site";
import TimeZoneCookie from "@/components/TimeZoneCookie";

const googleSans = Google_Sans({
  variable: "--font-google-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: SITE.title, template: "%s" },
  description: SITE.description,
  applicationName: SITE.name,
  keywords: ["meal planner", "calorie calculator", "macro tracker", "recipe nutrition", "high protein recipes", "grocery list"],
  openGraph: { type: "website", siteName: SITE.name, title: SITE.title, description: SITE.description, url: "/" },
  twitter: { card: "summary_large_image", title: SITE.title, description: SITE.description },
  appleWebApp: { capable: true, title: SITE.name, statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#000000",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${googleSans.variable} font-sans antialiased`}>
        {children}
        <Toaster position="top-center" theme="dark" />
        <TimeZoneCookie />
        <Analytics />
      </body>
    </html>
  );
}
