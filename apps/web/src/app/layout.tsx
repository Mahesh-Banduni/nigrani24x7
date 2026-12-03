
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nigrani24x7 — Know before your customers do",
  description:
    "Monitor websites, APIs, and cron jobs from one simple dashboard. Get alerted when something goes wrong.",

  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/icon.png", type: "image/png" },
    ],
    apple: "/apple-icon.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-zinc-950 text-zinc-50 antialiased">
        {children}
      </body>
    </html>
  );
}
