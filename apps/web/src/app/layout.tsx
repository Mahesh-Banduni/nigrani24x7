
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Nigrani24x7 — Know before your customers do",
    template: "%s | Nigrani24x7",
  },
  description:
    "Monitor websites, REST APIs, and scheduled cron jobs from one clean dashboard. Get instant downtime and recovery alerts without enterprise bloat.",
  openGraph: {
    title: "Nigrani24x7 — Know before your customers do",
    description:
      "Website, API, and cron monitoring with instant alerts and beautiful public status pages.",
    type: "website",
    siteName: "Nigrani24x7",
  },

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
    <html lang="en" className="dark" data-scroll-behavior="smooth">
      <body className="min-h-screen bg-zinc-950 text-zinc-50 antialiased">
        {children}
      </body>
    </html>
  );
}
