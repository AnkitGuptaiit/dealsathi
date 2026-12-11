import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import "./globals.css";

const font = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font" });

export const metadata: Metadata = {
  title: "DealSathi: your AI shopping friend",
  description: "Tell DealSathi what you want to buy. It checks Indian stores and tells you what to buy and where.",
};

export const viewport: Viewport = { themeColor: "#1F2A6B" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={font.variable}>
      <body>{children}</body>
    </html>
  );
}
