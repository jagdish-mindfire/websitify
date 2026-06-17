"use client";

import { useState } from "react";
import type { GenerateResult } from "@/lib/types";

type Status = "idle" | "loading" | "done" | "error";

const STEPS = [
  "Reading your business listing…",
  "Extracting details, hours & reviews…",
  "Designing your website with AI…",
  "Putting on the finishing touches…",
];

export default function Home() {
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GenerateResult | null>(null);
  const [step, setStep] = useState(0);

  async function generate(payload: { url?: string; useSample?: boolean }) {
    setStatus("loading");
    setError(null);
    setResult(null);
    setStep(0);
    const ticker = setInterval(
      () => setStep((s) => (s + 1) % STEPS.length),
      2500,
    );

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Generation failed.");
      setResult(data as GenerateResult);
      setStatus("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setStatus("error");
    } finally {
      clearInterval(ticker);
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;
    generate({ url: url.trim() });
  }

  const siteUrl = result
    ? `${typeof window !== "undefined" ? window.location.origin : ""}/sites/${result.slug}`
    : "";

  return (
    <main className="flex flex-col items-center px-6 py-16 sm:py-24">
      <div className="w-full max-w-3xl">
        <div className="flex items-center gap-2 text-sm font-medium text-amber-400/90">
          <span className="inline-block h-2 w-2 rounded-full bg-amber-400" />
          Websitify
        </div>

        <h1 className="mt-6 font-serif text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
          Your business website,
          <br />
          <span className="text-amber-400">from a single link.</span>
        </h1>

        <p className="mt-5 max-w-xl text-lg text-zinc-400">
          Paste your Google Maps business link. We read your details, hours and
          reviews, then build you a polished, shareable website in seconds.
        </p>

        <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-3 sm:flex-row">
          <input
            type="url"
            inputMode="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://maps.app.goo.gl/…"
            className="flex-1 rounded-xl border border-zinc-700 bg-zinc-900/70 px-4 py-3.5 text-base text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-amber-400/70 focus:ring-2 focus:ring-amber-400/20"
            disabled={status === "loading"}
          />
          <button
            type="submit"
            disabled={status === "loading" || !url.trim()}
            className="rounded-xl bg-amber-400 px-6 py-3.5 font-semibold text-zinc-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {status === "loading" ? "Generating…" : "Generate my website"}
          </button>
        </form>

        <div className="mt-3 text-sm text-zinc-500">
          No link handy?{" "}
          <button
            onClick={() => generate({ useSample: true })}
            disabled={status === "loading"}
            className="font-medium text-amber-400/90 underline-offset-4 hover:underline disabled:opacity-50"
          >
            Try it with a sample business
          </button>
          .
        </div>

        {status === "loading" && (
          <div className="mt-8 flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900/50 px-5 py-4 text-zinc-300">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-600 border-t-amber-400" />
            {STEPS[step]}
          </div>
        )}

        {status === "error" && error && (
          <div className="mt-8 rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-red-200">
            {error}
          </div>
        )}

        {status === "done" && result && (
          <section className="mt-12">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-2xl font-bold">
                  {result.businessName}
                </h2>
                <p className="text-sm text-zinc-500">
                  Generated with{" "}
                  <span className="text-zinc-400">{result.model}</span>
                  {result.business.isSample ? " · sample data" : ""}
                </p>
              </div>
              <div className="flex gap-2">
                <a
                  href={`/sites/${result.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-200 transition hover:border-zinc-500"
                >
                  Open in new tab ↗
                </a>
                <button
                  onClick={() => navigator.clipboard?.writeText(siteUrl)}
                  className="rounded-lg bg-zinc-100 px-4 py-2 text-sm font-semibold text-zinc-900 transition hover:bg-white"
                >
                  Copy link
                </button>
              </div>
            </div>

            <div className="mt-5 overflow-hidden rounded-2xl border border-zinc-800 bg-white shadow-2xl">
              <div className="flex items-center gap-1.5 border-b border-zinc-200 bg-zinc-100 px-4 py-2.5">
                <span className="h-3 w-3 rounded-full bg-red-400" />
                <span className="h-3 w-3 rounded-full bg-amber-400" />
                <span className="h-3 w-3 rounded-full bg-green-400" />
                <span className="ml-3 truncate text-xs text-zinc-500">
                  {siteUrl}
                </span>
              </div>
              <iframe
                title={`${result.businessName} website preview`}
                src={`/sites/${result.slug}`}
                className="h-[640px] w-full bg-white"
              />
            </div>
          </section>
        )}

        <footer className="mt-20 border-t border-zinc-900 pt-8 text-sm text-zinc-600">
          Websitify · Paste a link, get a website. Chat-based customization
          coming in v2.
        </footer>
      </div>
    </main>
  );
}
