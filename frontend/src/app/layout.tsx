import type { Metadata } from "next";
import { Inter, Red_Hat_Mono } from "next/font/google";
import { AppSettingsProvider } from "@/components/AppSettingsProvider";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "vietnamese"], variable: "--font-inter" });
const mono = Red_Hat_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "AI Fitness Companion",
  description: "Nền tảng đồng hành tập luyện và dinh dưỡng cá nhân hóa",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={`${inter.variable} ${mono.variable}`} suppressHydrationWarning>
      <body className="min-h-screen bg-[var(--surface)]">
        <AppSettingsProvider>
          <div className="w-full min-h-screen bg-[var(--surface)] relative flex flex-col">
            {children}
          </div>
        </AppSettingsProvider>
      </body>
    </html>
  );
}
