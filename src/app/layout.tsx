import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AutoLedger",
  description: "Internal table data collection tool",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}