import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AURACLE — Find the right people",
  description: "One conversation to find the people, products, services and opportunities you need.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}