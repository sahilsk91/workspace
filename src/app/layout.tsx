import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Face Detection & Emotion Recovery System",
  description:
    "Full-stack web app that detects faces in uploaded images or a live webcam feed, predicts emotions, and suggests recovery actions. Built with Next.js, Prisma, and the Z.ai vision model.",
  keywords: [
    "face detection",
    "emotion recognition",
    "FER",
    "recovery suggestion",
    "Next.js",
    "Prisma",
    "Z.ai",
  ],
  authors: [{ name: "Ibrahim Shaikh" }],
  icons: {
    icon: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
  },
  openGraph: {
    title: "Face Detection & Emotion Recovery System",
    description:
      "Detect faces, predict emotions, and get personalized recovery suggestions.",
    siteName: "Face Detection System",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Face Detection & Emotion Recovery System",
    description:
      "Detect faces, predict emotions, and get personalized recovery suggestions.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
