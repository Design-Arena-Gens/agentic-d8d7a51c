import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI News Agent",
  description: "Automated news ingestion, fact-checking, and AI-powered journalism",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
