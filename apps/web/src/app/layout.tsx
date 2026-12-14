import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Providers } from "@/components/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "grove — Grow together. Quietly.",
  description: "A calm, intentional space for focused work and quiet accountability.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#121110] text-[#E8E0D6]">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
