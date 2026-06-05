import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Navigation from "@/components/layout/Navigation";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "LetsEat — Calorie & Workout Tracker",
  description: "Personal nutrition and fitness tracker",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#F7F5F1",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="bg-background min-h-screen">
        <div className="flex lg:flex-row flex-col min-h-screen">
          <Navigation />
          <main className="flex-1 lg:ml-56 pb-20 lg:pb-0">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
