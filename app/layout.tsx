import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AURACLE — Build your presence",
  description: "Build a profile, portfolio or website. Showcase vendor products. Get discovered and connected by AI agents.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}