import { Suspense } from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Routely — collaborative trip planning",
  description: "Plan travel itineraries together: days, activities, maps and budgets.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Suspense
          fallback={
            <header className="border-b">
              <div className="mx-auto flex h-14 w-full max-w-5xl items-center px-4 font-semibold">
                Routely
              </div>
            </header>
          }
        >
          <SiteHeader />
        </Suspense>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>
        <footer className="border-t py-4 text-center text-sm text-muted-foreground">
          Routely — by HSAK
        </footer>
      </body>
    </html>
  );
}
