import type { Metadata } from "next";
import { ShieldCheck, Sparkles } from "lucide-react";
import { PLANS } from "@nigrani24x7/shared";
import { PricingGrid } from "@/components/marketing/pricing-grid";
import { SectionHeading } from "@/components/marketing/section-heading";
import { Faq, FAQS } from "@/components/marketing/faq";
import { CtaBanner } from "@/components/marketing/cta-banner";
import { JsonLd } from "@/components/seo/json-ld";
import { SITE_NAME, SITE_URL } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Pricing — Free to ₹3,999/mo Uptime Monitoring Plans",
  description:
    "Simple monthly uptime monitoring pricing in INR. Start free with 5 monitors, or upgrade for 1-minute checks, webhooks, API assertions, and custom status pages.",
  alternates: {
    canonical: "/pricing",
  },
};

const PRICING_SCHEMA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      name: SITE_NAME,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Web",
      url: `${SITE_URL}/pricing`,
      offers: Object.values(PLANS).map((plan) => ({
        "@type": "Offer",
        name: plan.name,
        price: String(Math.round(plan.priceInrPaise / 100)),
        priceCurrency: "INR",
        url: `${SITE_URL}/pricing`,
      })),
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQS.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.a,
        },
      })),
    },
  ],
};

export default function PricingPage() {
  return (
    <>
      <JsonLd data={PRICING_SCHEMA} />
      <section className="relative overflow-hidden border-b border-white/[0.06]">
        <div className="pointer-events-none absolute inset-0 soft-grid opacity-50" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] emerald-radial" />
        <div className="marketing-container relative py-20 text-center sm:py-24">
          <span className="marketing-eyebrow">
            <Sparkles className="h-3.5 w-3.5" /> Transparent pricing
          </span>
          <h1 className="marketing-h1 mx-auto mt-6 max-w-3xl">
            Start free. Scale when{" "}
            <span className="gradient-text">you need to.</span>
          </h1>
          <p className="marketing-muted mx-auto mt-5 max-w-2xl">
            No per-check surprises, no long-term contracts. Every plan includes
            website, API, and cron monitoring with clean incident history.
          </p>
        </div>
      </section>

      <section className="marketing-container py-16 sm:py-20">
        <PricingGrid />
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs text-zinc-500">
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            Protected credentials on every plan
          </span>
          <span>All prices in INR, billed monthly</span>
        </div>
      </section>

      <section className="border-y border-white/[0.06] bg-[#090C10] py-20">
        <div className="marketing-container">
          <SectionHeading
            eyebrow="FAQ"
            title="Questions, answered"
            description="Everything you need to know before adding your first monitor."
          />
          <div className="mt-12">
            <Faq />
          </div>
        </div>
      </section>

      <CtaBanner />
    </>
  );
}
