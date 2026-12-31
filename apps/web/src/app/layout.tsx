import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/layout/AppShell";
import { LanguageProvider } from "@/components/providers/LanguageProvider";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://stockpilot-seven-ebon.vercel.app";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0F172A",
};

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  applicationName: "StockPilot",
  title: {
    default: "StockPilot — Operating Intelligence for Growing Indian Businesses",
    template: "%s | StockPilot",
  },
  description:
    "Unified contribution margin (CM1/CM2/CM3), fee reconciliation, RTO/COD leakage detection, Excel (.xlsx) uploads, and Hinglish Easy Mode for Indian D2C brands and SMEs.",
  keywords: [
    "StockPilot",
    "Indian D2C analytics",
    "CM1 CM2 CM3 profitability",
    "Amazon Flipkart Myntra reconciliation",
    "RTO COD loss tracker",
    "SME profit dashboard India",
  ],
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: APP_URL,
    siteName: "StockPilot",
    title: "StockPilot — Easy Profit OS for Growing Indian Businesses",
    description: "Know your true CM1/CM2/CM3 profit, spot RTO losses, and claim back overcharged marketplace fees.",
  },
  twitter: {
    card: "summary_large_image",
    title: "StockPilot — Easy Profit OS for Growing Indian Businesses",
    description: "Know your true CM1/CM2/CM3 profit, spot RTO losses, and claim back overcharged marketplace fees.",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrains.variable}`}>
      <body className="font-sans antialiased">
        <LanguageProvider>
          <AppShell>{children}</AppShell>
        </LanguageProvider>
      </body>
    </html>
  );
}
