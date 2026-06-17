import { existsSync } from "node:fs";
import puppeteer, { type Browser } from "puppeteer-core";
import type { BusinessData, Review } from "./types";

/** Candidate Chrome/Chromium executable locations, in priority order. */
const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  "/opt/.devin/chrome/chrome/linux-133.0.6943.126/chrome-linux64/chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium-browser",
  "/usr/bin/chromium",
].filter((p): p is string => Boolean(p));

function resolveChromePath(): string | null {
  for (const candidate of CHROME_CANDIDATES) {
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

export function isMapsUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return /(^|\.)google\.[a-z.]+$/.test(u.hostname) || u.hostname.endsWith("goo.gl") || u.hostname.endsWith("maps.app.goo.gl");
  } catch {
    return false;
  }
}

function parseNumber(text: string | null | undefined): number | undefined {
  if (!text) return undefined;
  const cleaned = text.replace(/,/g, "").match(/[\d.]+/);
  return cleaned ? Number(cleaned[0]) : undefined;
}

/** Pull a review count out of strings like "4.8 stars 363 Reviews". */
function parseReviewCount(text: string | null | undefined): number | undefined {
  if (!text) return undefined;
  const match = text.replace(/,/g, "").match(/(\d+)\s*review/i);
  return match ? Number(match[1]) : undefined;
}

/** Remove Google's private-use icon glyphs and tidy whitespace. */
function cleanText(text: string | undefined): string | undefined {
  if (!text) return undefined;
  const out = text
    .replace(/[\uE000-\uF8FF]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return out || undefined;
}

/** Insert a separator between the weekday and its hours, e.g. "Monday7 AM" -> "Monday: 7 AM". */
function cleanHours(hours: string[] | undefined): string[] | undefined {
  if (!hours) return undefined;
  const cleaned = hours
    .map((h) => cleanText(h))
    .filter((h): h is string => Boolean(h))
    .map((h) =>
      h.replace(
        /^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\s*/i,
        "$1: ",
      ),
    );
  return cleaned.length ? cleaned : undefined;
}

/**
 * Scrape public business information from a Google Maps place URL.
 *
 * Relies on Google Maps' relatively stable `data-item-id` / `aria-label`
 * attributes. Returns whatever could be extracted; throws only when the
 * business name (the minimum useful field) cannot be found.
 */
export async function scrapeBusiness(url: string): Promise<BusinessData> {
  const executablePath = resolveChromePath();
  if (!executablePath) {
    throw new Error(
      "No Chrome/Chromium executable found for scraping. Set the CHROME_PATH environment variable, or use the sample business instead.",
    );
  }

  let browser: Browser | null = null;
  try {
    browser = await puppeteer.launch({
      executablePath,
      headless: true,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--lang=en-US",
      ],
    });

    const page = await browser.newPage();
    await page.setExtraHTTPHeaders({ "Accept-Language": "en-US,en;q=0.9" });
    await page.setUserAgent(
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    );
    // Skip Google's cookie-consent interstitial.
    await page.setCookie({
      name: "CONSENT",
      value: "YES+",
      domain: ".google.com",
    });

    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });

    // The place panel hydrates via XHR after load, so wait for the heading to
    // actually be populated rather than just present-but-empty.
    await page
      .waitForFunction(
        () => {
          const h1 = document.querySelector("h1");
          return Boolean(h1 && (h1.textContent ?? "").trim().length > 0);
        },
        { timeout: 25000 },
      )
      .catch(() => {});

    const data = await page.evaluate(() => {
      const text = (el: Element | null) => el?.textContent?.trim() ?? undefined;
      const attr = (el: Element | null, name: string) =>
        el?.getAttribute(name) ?? undefined;

      const name = text(document.querySelector("h1"));

      // Rating: the visible score is a short numeric span (e.g. "4.5") sitting
      // near the title, often inside the same block as the reviews button.
      const reviewsBtn = document.querySelector(
        'button[aria-label*="review"], button[jsaction*="reviewlegacy"]',
      );
      const ratingSpan = Array.from(
        document.querySelectorAll('span[aria-hidden="true"]'),
      ).find((e) => /^\d(\.\d)?$/.test((e.textContent ?? "").trim()));
      const rating = text(ratingSpan ?? null);

      const reviewEl =
        reviewsBtn ??
        Array.from(document.querySelectorAll("button, span")).find((e) =>
          /\d[\d,]*\s+review/i.test(e.textContent ?? ""),
        );
      const reviewCount = reviewEl?.getAttribute("aria-label") ?? reviewEl?.textContent ?? undefined;

      const category = text(document.querySelector('button[jsaction*="category"]'));

      const address = attr(
        document.querySelector('button[data-item-id="address"]'),
        "aria-label",
      );
      const phone = attr(
        document.querySelector('button[data-item-id^="phone"]'),
        "aria-label",
      );
      const website = attr(
        document.querySelector('a[data-item-id="authority"]'),
        "href",
      );

      // Opening hours table rows.
      const hours = Array.from(
        document.querySelectorAll('table tr, [aria-label*="Hours"] tr'),
      )
        .map((row) => row.textContent?.replace(/\s+/g, " ").trim())
        .filter((t): t is string => Boolean(t && /\d/.test(t)))
        .slice(0, 7);

      // Header background / hero photo(s).
      const photos = Array.from(document.querySelectorAll("img"))
        .map((img) => (img as HTMLImageElement).src)
        .filter((src) => src.startsWith("https://") && src.includes("googleusercontent"))
        .slice(0, 6);

      return { name, rating, reviewCount, category, address, phone, website, hours, photos };
    });

    if (!data.name) {
      throw new Error(
        "Could not read business details from that URL. Make sure it's a public Google Maps place link.",
      );
    }

    const reviews: Review[] = [];

    const business: BusinessData = {
      name: cleanText(data.name) ?? data.name,
      category: cleanText(data.category),
      rating: parseNumber(data.rating),
      reviewCount: parseReviewCount(data.reviewCount),
      address: cleanText(data.address?.replace(/^Address:\s*/i, "")),
      phone: cleanText(data.phone?.replace(/^Phone:\s*/i, "")),
      website: data.website,
      hours: cleanHours(data.hours),
      photos: data.photos,
      reviews,
      isSample: false,
    };

    return business;
  } finally {
    if (browser) await browser.close();
  }
}
