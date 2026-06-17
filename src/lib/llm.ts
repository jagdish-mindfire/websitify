import OpenAI from "openai";
import type { BusinessData } from "./types";
import { renderTemplate } from "./template";

export const DEFAULT_MODEL = process.env.OPENAI_MODEL ?? "gpt-5-nano";

const SYSTEM_PROMPT = `You are an expert web designer and front-end developer.
Given structured data about a local business, produce a single, complete,
production-ready marketing website as ONE self-contained HTML document.

Hard requirements:
- Return ONLY the HTML document. No markdown, no code fences, no commentary.
- Start with <!DOCTYPE html> and include <html>, <head>, and <body>.
- All CSS must be inline in a single <style> tag in the head. No external CSS files.
- Do NOT use external JavaScript libraries. Minimal vanilla JS only if needed.
- Fully responsive (mobile-first) and accessible (semantic tags, alt text, good contrast).
- Modern, polished aesthetic: a hero section, about, services/offerings, hours,
  reviews/testimonials, a contact section, and a footer.
- Use only the data provided. Do not invent fake contact details. If a field is
  missing, omit that part gracefully rather than fabricating it.
- You MAY write tasteful marketing copy that elaborates on the business category
  and description, but keep facts (name, address, phone, hours) exactly as given.
- Use a Google Fonts <link> for typography if you like (that is allowed).`;

function buildUserPrompt(business: BusinessData): string {
  return [
    "Create the website for this business. Business data (JSON):",
    "```json",
    JSON.stringify(business, null, 2),
    "```",
  ].join("\n");
}

/** Strip accidental markdown code fences from an LLM response. */
function cleanHtml(raw: string): string {
  let html = raw.trim();
  const fence = html.match(/^```(?:html)?\s*([\s\S]*?)\s*```$/i);
  if (fence) html = fence[1].trim();
  return html;
}

export interface GenerationOutput {
  html: string;
  model: string;
}

/**
 * Generate a website for the given business. Uses OpenAI (gpt-5-nano by
 * default) when OPENAI_API_KEY is configured, otherwise falls back to a
 * built-in deterministic template so the app stays fully functional offline.
 */
export async function generateWebsite(
  business: BusinessData,
): Promise<GenerationOutput> {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return { html: renderTemplate(business), model: "builtin-template" };
  }

  try {
    const client = new OpenAI({ apiKey });
    const response = await client.responses.create({
      model: DEFAULT_MODEL,
      reasoning: { effort: "low" },
      max_output_tokens: 16000,
      instructions: SYSTEM_PROMPT,
      input: buildUserPrompt(business),
    });

    const html = cleanHtml(response.output_text ?? "");
    if (!html.toLowerCase().includes("<html")) {
      // Model returned something unusable; fall back to the template.
      return { html: renderTemplate(business), model: "builtin-template" };
    }
    return { html, model: DEFAULT_MODEL };
  } catch (err) {
    console.error("LLM generation failed, using template fallback:", err);
    return { html: renderTemplate(business), model: "builtin-template" };
  }
}
