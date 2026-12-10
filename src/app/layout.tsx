import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";

const jakartaSans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Routely — collaborative trip planning",
  description: "Plan travel itineraries together: days, activities, maps and budgets.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#059669",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${jakartaSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Suspense
          fallback={
            <header className="border-b print:hidden">
              <div className="mx-auto flex h-14 w-full max-w-5xl items-center px-4 font-semibold">
                Routely
              </div>
            </header>
          }
        >
          <SiteHeader />
        </Suspense>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 print:p-0">{children}</main>
        <footer className="border-t py-4 text-center text-sm text-muted-foreground print:hidden">
          Routely
        </footer>
      </body>
    </html>
  );
}
