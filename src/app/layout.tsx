import type { Metadata } from "next";
import { Alexandria, Figtree } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";

const alexandria = Alexandria({
  subsets: ["arabic", "latin"],
  variable: "--font-alexandria",
});

const figtree = Figtree({
  subsets: ["latin"],
  variable: "--font-figtree",
});

export const metadata: Metadata = {
  title: "JUZOUR Online School",
  description: "Student & Parent Daily Tracking Platform",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <body
        className={`${alexandria.variable} ${figtree.variable} font-[family-name:var(--font-alexandria)] antialiased`}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}