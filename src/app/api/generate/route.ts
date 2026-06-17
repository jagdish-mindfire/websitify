import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { scrapeBusiness, isMapsUrl } from "@/lib/scraper";
import { generateWebsite } from "@/lib/llm";
import { getSampleBusiness } from "@/lib/sample";
import type { BusinessData } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 120;

function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  const suffix = Math.random().toString(36).slice(2, 8);
  return `${base || "site"}-${suffix}`;
}

export async function POST(request: Request) {
  let body: { url?: string; useSample?: boolean };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const { url, useSample } = body;

  try {
    let business: BusinessData;

    if (useSample) {
      business = getSampleBusiness();
    } else {
      if (!url || typeof url !== "string") {
        return NextResponse.json(
          { error: "Please provide a Google Maps business URL." },
          { status: 400 },
        );
      }
      if (!isMapsUrl(url)) {
        return NextResponse.json(
          { error: "That doesn't look like a Google Maps link. Paste a maps.google.com or maps.app.goo.gl URL." },
          { status: 400 },
        );
      }
      business = await scrapeBusiness(url);
    }

    const { html, model } = await generateWebsite(business);
    const slug = slugify(business.name);

    const site = await prisma.site.create({
      data: {
        slug,
        sourceUrl: useSample ? "sample" : (url as string),
        businessName: business.name,
        business: JSON.stringify(business),
        html,
        model,
      },
    });

    return NextResponse.json({
      slug: site.slug,
      businessName: site.businessName,
      business,
      model,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Something went wrong generating your website.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
