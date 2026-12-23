import { NextResponse } from "next/server";
import { getPublicSite } from "@/lib/public-site";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ domain: string }> }
) {
  const { domain } = await params;
  const site = getPublicSite(decodeURIComponent(domain));

  return NextResponse.json(site, {
    headers: {
      "Cache-Control": "public, max-age=60, stale-while-revalidate=300",
    },
  });
}
