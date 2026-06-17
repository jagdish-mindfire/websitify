import type { BusinessData } from "./types";

function esc(value: string | undefined | null): string {
  if (!value) return "";
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function stars(rating?: number): string {
  if (!rating) return "";
  const full = Math.round(rating);
  return "★".repeat(full) + "☆".repeat(Math.max(0, 5 - full));
}

/**
 * Deterministic, dependency-free website generator used as a fallback when no
 * LLM API key is configured. Produces a clean, responsive single-page site.
 */
export function renderTemplate(b: BusinessData): string {
  const name = esc(b.name);
  const category = esc(b.category) || "Local Business";
  const description =
    esc(b.description) ||
    `Welcome to ${name}. We're proud to serve our community with quality and care.`;

  const hoursRows = (b.hours ?? [])
    .map((h) => {
      const [day, ...rest] = h.split(/:(.+)/);
      return `<tr><th scope="row">${esc(day)}</th><td>${esc(rest.join("").trim())}</td></tr>`;
    })
    .join("");

  const reviewCards = (b.reviews ?? [])
    .map(
      (r) => `
        <figure class="review">
          <div class="review-stars" aria-label="${r.rating ?? ""} out of 5 stars">${stars(r.rating)}</div>
          <blockquote>${esc(r.text)}</blockquote>
          <figcaption>— ${esc(r.author) || "Customer"}</figcaption>
        </figure>`,
    )
    .join("");

  const hero = b.photos && b.photos.length > 0 ? b.photos[0] : "";

  const ratingBadge = b.rating
    ? `<div class="rating"><span class="rating-stars">${stars(b.rating)}</span>
         <span>${b.rating.toFixed(1)}${b.reviewCount ? ` (${b.reviewCount.toLocaleString()} reviews)` : ""}</span></div>`
    : "";

  const contactItems = [
    b.address ? `<li><strong>Address</strong><span>${esc(b.address)}</span></li>` : "",
    b.phone ? `<li><strong>Phone</strong><a href="tel:${esc(b.phone)}">${esc(b.phone)}</a></li>` : "",
    b.website
      ? `<li><strong>Website</strong><a href="${esc(b.website)}" target="_blank" rel="noopener">${esc(b.website)}</a></li>`
      : "",
  ]
    .filter(Boolean)
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${name} — ${category}</title>
<meta name="description" content="${esc(b.description) || `${name} - ${category}`}" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet" />
<style>
  :root {
    --bg: #0f1115; --surface: #171a21; --text: #e9ecf1; --muted: #a4adba;
    --accent: #f4a259; --accent-2: #5b8e7d; --border: #262b35;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Inter', system-ui, sans-serif; background: var(--bg); color: var(--text); line-height: 1.6; }
  h1, h2, h3 { font-family: 'Fraunces', Georgia, serif; line-height: 1.15; font-weight: 700; }
  a { color: var(--accent); }
  .wrap { max-width: 1080px; margin: 0 auto; padding: 0 24px; }
  section { padding: 72px 0; border-top: 1px solid var(--border); }
  .hero {
    min-height: 70vh; display: flex; align-items: center; border-top: 0;
    background: ${hero ? `linear-gradient(rgba(10,12,16,.72), rgba(10,12,16,.86)), url('${esc(hero)}') center/cover` : "radial-gradient(1200px 600px at 70% -10%, #23303a, #0f1115)"};
  }
  .hero h1 { font-size: clamp(2.4rem, 6vw, 4.2rem); margin-bottom: 16px; }
  .eyebrow { color: var(--accent); text-transform: uppercase; letter-spacing: .18em; font-size: .8rem; font-weight: 600; margin-bottom: 16px; }
  .lead { color: var(--muted); font-size: 1.2rem; max-width: 56ch; }
  .rating { display: inline-flex; gap: 10px; align-items: center; margin-top: 24px; color: var(--muted); }
  .rating-stars, .review-stars { color: var(--accent); letter-spacing: 2px; }
  .btn { display: inline-block; margin-top: 32px; background: var(--accent); color: #1b1205; padding: 14px 28px; border-radius: 999px; font-weight: 600; text-decoration: none; }
  h2 { font-size: clamp(1.8rem, 4vw, 2.6rem); margin-bottom: 28px; }
  .grid { display: grid; gap: 20px; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); }
  .card { background: var(--surface); border: 1px solid var(--border); border-radius: 16px; padding: 24px; }
  table { width: 100%; border-collapse: collapse; max-width: 520px; }
  th, td { text-align: left; padding: 12px 0; border-bottom: 1px solid var(--border); }
  th { color: var(--muted); font-weight: 500; }
  .reviews { display: grid; gap: 20px; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); }
  .review { background: var(--surface); border: 1px solid var(--border); border-radius: 16px; padding: 24px; }
  .review blockquote { margin: 12px 0; color: var(--text); }
  .review figcaption { color: var(--muted); font-size: .9rem; }
  .contact ul { list-style: none; display: grid; gap: 16px; }
  .contact li { display: flex; flex-direction: column; }
  .contact strong { color: var(--muted); font-weight: 500; font-size: .85rem; text-transform: uppercase; letter-spacing: .08em; }
  footer { padding: 40px 0; color: var(--muted); border-top: 1px solid var(--border); text-align: center; }
</style>
</head>
<body>
  <header class="hero">
    <div class="wrap">
      <p class="eyebrow">${category}</p>
      <h1>${name}</h1>
      <p class="lead">${description}</p>
      ${ratingBadge}
      ${b.phone ? `<a class="btn" href="tel:${esc(b.phone)}">Call us</a>` : b.website ? `<a class="btn" href="${esc(b.website)}" target="_blank" rel="noopener">Visit website</a>` : ""}
    </div>
  </header>

  <section id="about">
    <div class="wrap">
      <h2>About us</h2>
      <p class="lead">${description}</p>
    </div>
  </section>

  ${
    hoursRows
      ? `<section id="hours">
    <div class="wrap">
      <h2>Opening hours</h2>
      <table>${hoursRows}</table>
    </div>
  </section>`
      : ""
  }

  ${
    reviewCards
      ? `<section id="reviews">
    <div class="wrap">
      <h2>What people say</h2>
      <div class="reviews">${reviewCards}</div>
    </div>
  </section>`
      : ""
  }

  ${
    contactItems
      ? `<section id="contact" class="contact">
    <div class="wrap">
      <h2>Visit us</h2>
      <ul>${contactItems}</ul>
    </div>
  </section>`
      : ""
  }

  <footer>
    <div class="wrap">
      <p>© ${new Date().getFullYear()} ${name}. All rights reserved.</p>
      <p style="margin-top:8px;font-size:.85rem;">Built with Websitify</p>
    </div>
  </footer>
</body>
</html>`;
}
