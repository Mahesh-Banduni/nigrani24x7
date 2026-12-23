import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getPublicSite } from "@/lib/public-site";
import { StatusHeader, StatusFooter } from "@/components/status/status-header";
import { IncidentTimeline } from "@/components/status/incident-timeline";

type PageParams = { params: Promise<{ domain: string }> };

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { domain } = await params;
  const site = getPublicSite(decodeURIComponent(domain));
  return {
    title: `${site.organization} Incident History`,
    description: `Past incidents and resolution updates for ${site.domain}.`,
  };
}

export default async function PublicSiteIncidentsPage({ params }: PageParams) {
  const { domain: rawDomain } = await params;
  const domain = decodeURIComponent(rawDomain);
  const site = getPublicSite(domain);

  return (
    <>
      <StatusHeader
        domain={domain}
        organization={site.organization}
        active="incidents"
      />

      <main className="marketing-container flex-1 py-16 sm:py-20">
        <Link
          href={`/sites/${domain}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 transition hover:text-emerald-300"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to overview
        </Link>

        <h1 className="mt-6 text-3xl font-semibold tracking-[-0.035em] text-white sm:text-4xl">
          Incident history
        </h1>
        <p className="mt-3 max-w-2xl text-base text-zinc-400">
          A transparent log of incidents affecting {site.organization} services,
          including what happened and how each issue was resolved.
        </p>

        <div className="mt-10">
          <IncidentTimeline incidents={site.incidents} />
        </div>
      </main>

      <StatusFooter organization={site.organization} />
    </>
  );
}
