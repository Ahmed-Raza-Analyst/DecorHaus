import type { Metadata } from "next";
import { Figtree, Gloock } from "next/font/google";
import "../globals.css";

const gloock = Gloock({ subsets: ["latin"], weight: "400", variable: "--font-gloock", display: "swap" });
const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree", display: "swap" });

export const metadata: Metadata = {
  title: { default: "DécorHaus Admin", template: "%s — DécorHaus Admin" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr" className={`${gloock.variable} ${figtree.variable}`}>
      <body>{children}</body>
    </html>
  );
}
