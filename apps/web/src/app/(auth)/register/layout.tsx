import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create free account",
  description:
    "Create a free Nigrani24x7 account to monitor up to 5 websites, APIs, or cron jobs.",
  robots: {
    index: false,
    follow: true,
  },
};

export default function RegisterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
