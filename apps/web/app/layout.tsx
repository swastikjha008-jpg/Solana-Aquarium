import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// One loading mechanism per font: next/font/local with WOFF2 files copied from the installed Fontsource packages.
const anton = localFont({
  src: "./fonts/anton-latin-400-normal.woff2",
  weight: "400",
  variable: "--font-anton",
  display: "swap",
});
const archivo = localFont({
  src: "./fonts/archivo-black-latin-400-normal.woff2",
  weight: "400",
  variable: "--font-archivo",
  display: "swap",
});
const inter = localFont({
  src: "./fonts/inter-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-inter",
  display: "swap",
});
const jetbrains = localFont({
  src: [
    { path: "./fonts/jetbrains-mono-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "./fonts/jetbrains-mono-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  icons: { icon: "/assets/solana-aquarium-logo.png" },
  title: "Solana Aquarium — Watch the blockchain make waves",
  description:
    "An interactive swimming pool powered by Solana activity. Independent open-source project, not affiliated with Solana.",
};

export const viewport: Viewport = {
  themeColor: "#EAF7FB",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${anton.variable} ${archivo.variable} ${inter.variable} ${jetbrains.variable}`}>
      <body className="min-h-svh bg-water-light font-sans text-ink">{children}</body>
    </html>
  );
}
