import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { Providers } from "@/lib/providers";
import { Navbar } from "@/components/layout/Navbar";
import { CommunityNotificationsProvider } from "@/components/community/CommunityNotificationsProvider";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "SolidarianID",
  description: "Red social solidaria de comunidades y causas",
  manifest: "/manifest.json",
  themeColor: "#30b7e4",
  viewport: { width: "device-width", initialScale: 1 },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={`${geist.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body className="min-h-full bg-background text-foreground" suppressHydrationWarning>
        <Providers>
          <Navbar />
          <CommunityNotificationsProvider />
          <main className="pt-0 md:pt-16 pb-16 md:pb-0 min-h-screen">
            {children}
          </main>
        </Providers>
      </body>
    </html>
  );
}
