import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { ImpersonationProvider } from "@/contexts/ImpersonationProvider";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "ScholarFlow — Multitenant School Management System",
    template: "%s | ScholarFlow",
  },
  description:
    "Editorial multitenant school administration, student management, attendance, and academic analytics platform.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={plusJakartaSans.variable}>
      <body className="min-h-screen bg-surface text-on-surface antialiased">
        <ImpersonationProvider>{children}</ImpersonationProvider>
      </body>
    </html>
  );
}
