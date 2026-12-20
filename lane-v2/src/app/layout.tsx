import type { Metadata, Viewport } from "next";
import "@fontsource-variable/manrope";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { COMPANY } from "@/lib/config";

export const metadata: Metadata = {
  title: `${COMPANY.name} — Open & Enclosed Car Hauling Across the Lower 48`,
  description:
    "Open and enclosed auto transport across the United States. Car carriers for everyday, classic, luxury and non-running vehicles. Request a quote.",
  icons: { icon: "/favicon.svg" },
  openGraph: {
    title: `${COMPANY.name} — Engineered to move. Built to deliver.`,
    description: "Open and enclosed car hauling across the lower 48 states.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#02050c",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="js" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
