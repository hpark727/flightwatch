import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { Plane } from "lucide-react";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Flightwatch",
  description: "Flexible-date flight-price tracker",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <div className="min-h-screen bg-slate-50">
          <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
            <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
              <Link href="/" className="flex items-center gap-2 text-sm font-bold text-slate-950">
                <span className="flex h-9 w-9 items-center justify-center rounded-md bg-teal-700 text-white">
                  <Plane className="h-5 w-5" />
                </span>
                Flightwatch
              </Link>
              <div className="flex items-center gap-1 text-sm font-medium text-slate-600">
                <Link className="rounded-md px-3 py-2 hover:bg-slate-100 hover:text-slate-950" href="/dashboard">Dashboard</Link>
                <Link className="rounded-md px-3 py-2 hover:bg-slate-100 hover:text-slate-950" href="/watches/new">New watch</Link>
                <Link className="rounded-md px-3 py-2 hover:bg-slate-100 hover:text-slate-950" href="/settings">Settings</Link>
              </div>
            </nav>
          </header>
          {children}
        </div>
      </body>
    </html>
  );
}
