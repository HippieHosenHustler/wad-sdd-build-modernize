import type { Duck } from "./catalog.js";

export const EMPTY_STATE_MESSAGE = "The pond is empty — no ducks in stock.";

/** At or below this many in stock, show the exact remaining count (FR5). */
const LOW_STOCK_THRESHOLD = 3;

export function stockLabel(stock: number): string {
  if (stock === 0) {
    return "Sold out";
  }
  if (stock <= LOW_STOCK_THRESHOLD) {
    return `Only ${stock} left`;
  }
  return "In stock";
}

export function formatPrice(priceCents: number): string {
  const euros = Math.floor(priceCents / 100);
  const cents = priceCents % 100;
  const eurosWithSeparators = String(euros).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `€${eurosWithSeparators},${String(cents).padStart(2, "0")}`;
}

export function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** URL of a duck's detail page: URL-encoded for the path, HTML-escaped for the attribute. */
function duckHref(id: string): string {
  return `/ducks/${escapeHtml(encodeURIComponent(id))}`;
}

function renderDuck(duck: Duck): string {
  return [
    "      <li>",
    `        <strong><a href="${duckHref(duck.id)}">${escapeHtml(duck.name)}</a></strong>`,
    `        (${escapeHtml(duck.category)}) —`,
    `        ${escapeHtml(formatPrice(duck.priceCents))} —`,
    `        <em>${escapeHtml(duck.tagline)}</em>`,
    "      </li>",
  ].join("\n");
}

export function renderCatalogPage(ducks: Duck[]): string {
  const body =
    ducks.length === 0
      ? `    <p>${escapeHtml(EMPTY_STATE_MESSAGE)}</p>`
      : `    <ul>\n${ducks.map(renderDuck).join("\n")}\n    </ul>`;

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>The Rubber Duck Emporium</title>
  </head>
  <body>
    <h1>The Rubber Duck Emporium</h1>
${body}
  </body>
</html>
`;
}

function renderTraits(traits: string[]): string {
  return [
    "    <ul>",
    ...traits.map((trait) => `      <li>${escapeHtml(trait)}</li>`),
    "    </ul>",
  ].join("\n");
}

export function renderDuckPage(duck: Duck): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(duck.name)} — The Rubber Duck Emporium</title>
  </head>
  <body>
    <h1>${escapeHtml(duck.name)}</h1>
    <p><strong>Category:</strong> ${escapeHtml(duck.category)}</p>
    <p><strong>Price:</strong> ${escapeHtml(formatPrice(duck.priceCents))}</p>
    <p><strong>Availability:</strong> ${escapeHtml(stockLabel(duck.stock))}</p>
    <p><em>${escapeHtml(duck.tagline)}</em></p>
    <p>${escapeHtml(duck.longDescription)}</p>
    <h2>Personality traits</h2>
${renderTraits(duck.personalityTraits)}
    <p><a href="/">← Back to the catalog</a></p>
  </body>
</html>
`;
}

export function renderNotFoundPage(): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Duck not found — The Rubber Duck Emporium</title>
  </head>
  <body>
    <h1>Duck not found</h1>
    <p>We couldn't find that duck. It may have paddled off, or the link may be wrong.</p>
    <p><a href="/">← Back to the catalog</a></p>
  </body>
</html>
`;
}
