import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MedRead — Plain-language lab report & prescription decoder",
  description:
    "Understand your lab reports and prescriptions in seconds. A privacy-first, client-side tool that explains medical values in plain language (English, Hinglish, Bengali). Your data never leaves your device.",
  keywords: ["lab report", "medical report decoder", "prescription", "plain language", "health literacy", "privacy"],
  openGraph: {
    title: "MedRead — Plain-language lab report & prescription decoder",
    description: "Understand your lab reports & prescriptions in seconds. 100% client-side. Your data never leaves your device.",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-clinical">
        {children}
      </body>
    </html>
  );
}
