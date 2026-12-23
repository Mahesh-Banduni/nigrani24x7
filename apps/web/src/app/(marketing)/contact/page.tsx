import type { Metadata } from "next";
import { Clock, Mail, MessageSquare, ShieldCheck } from "lucide-react";
import { ContactForm } from "@/components/marketing/contact-form";
import { FeatureIllustration } from "@/components/marketing/feature-illustration";

export const metadata: Metadata = {
  title: "Contact — Sales, Support & Custom Status Pages",
  description:
    "Questions about website, API, or cron monitoring, INR plans, or custom status page domains? Get in touch with the Nigrani24x7 team.",
  alternates: {
    canonical: "/contact",
  },
};

const CHANNELS = [
  {
    icon: Mail,
    title: "Email us",
    detail: "hello@nigrani24x7.com",
    description: "Product questions, plan inquiries, and partnerships.",
  },
  {
    icon: Clock,
    title: "Response time",
    detail: "Usually within 1 business day",
    description: "We read every message and reply with a real answer.",
  },
  {
    icon: ShieldCheck,
    title: "Existing customers",
    detail: "Use your workspace dashboard",
    description: "Billing, monitors, and incidents are managed in-app.",
  },
];

export default function ContactPage() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-white/[0.06]">
        <div className="pointer-events-none absolute inset-0 soft-grid opacity-50" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] emerald-radial" />
        <div className="marketing-container relative py-20 sm:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <span className="marketing-eyebrow">
              <MessageSquare className="h-3.5 w-3.5" /> Get in touch
            </span>
            <h1 className="marketing-h1 mt-6">
              Let&apos;s talk about{" "}
              <span className="gradient-text">keeping you online.</span>
            </h1>
            <p className="marketing-muted mx-auto mt-5 max-w-2xl">
              Whether you&apos;re evaluating Nigrani24x7, migrating monitors,
              or setting up a branded status page, we&apos;re happy to help.
            </p>
          </div>
        </div>
      </section>

      <section className="marketing-container grid gap-10 py-16 lg:grid-cols-[1.2fr_0.8fr] lg:gap-14 lg:py-24">
        <div>
          <h2 className="text-xl font-semibold text-white">Send us a message</h2>
          <p className="mt-2 text-sm text-zinc-400">
            Fill in the details below and your email app will open with the
            message ready to send.
          </p>
          <div className="mt-7">
            <ContactForm />
          </div>
        </div>

        <div className="space-y-5">
          {CHANNELS.map((channel) => {
            const Icon = channel.icon;
            return (
              <div key={channel.title} className="surface-card p-6">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-sm font-semibold text-white">
                  {channel.title}
                </h3>
                <p className="mt-1 text-sm font-medium text-emerald-300">
                  {channel.detail}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-zinc-500">
                  {channel.description}
                </p>
              </div>
            );
          })}
          <FeatureIllustration
            src="/images/global-network.svg"
            scene="support-regions"
            alt="Interactive 3D engineering support desk and global coverage status panel"
            aspect="aspect-[1200/720]"
            className="mt-6"
          />
        </div>
      </section>
    </>
  );
}
