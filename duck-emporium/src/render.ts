import type { Duck } from "./catalog.js";

export const EMPTY_STATE_MESSAGE = "The pond is empty — no ducks in stock.";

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

function renderDuck(duck: Duck): string {
  return [
    "      <li>",
    `        <strong>${escapeHtml(duck.name)}</strong>`,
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
