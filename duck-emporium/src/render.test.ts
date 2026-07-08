import { describe, expect, it } from "vitest";
import type { Duck } from "./catalog.js";
import {
  EMPTY_STATE_MESSAGE,
  escapeHtml,
  formatPrice,
  renderCatalogPage,
} from "./render.js";

const ducks: Duck[] = [
  {
    id: "classic-yellow",
    name: "Classic Yellow",
    category: "Classic",
    priceCents: 999,
    tagline: "The timeless original.",
    longDescription: "The duck that started it all.",
    personalityTraits: ["Dependable", "Unbothered"],
    stock: 42,
  },
  {
    id: "pirate-pete",
    name: "Pirate Pete",
    category: "Adventure",
    priceCents: 1899,
    tagline: "Sails the seven bathtubs.",
    longDescription: "Lost his leg to a loofah.",
    personalityTraits: ["Swashbuckling"],
    stock: 0,
  },
  {
    id: "debug-duck",
    name: "Debug Duck",
    category: "Professions",
    priceCents: 1337,
    tagline: "Listens to your code problems.",
    longDescription: "Judges your code silently.",
    personalityTraits: ["Patient"],
    stock: 15,
  },
];

describe("formatPrice", () => {
  it.each([
    [0, "€0,00"],
    [5, "€0,05"],
    [99, "€0,99"],
    [100, "€1,00"],
    [1299, "€12,99"],
    [129900, "€1.299,00"],
    [123456789, "€1.234.567,89"],
  ])("formats %i cents as %s", (cents, expected) => {
    expect(formatPrice(cents)).toBe(expected);
  });
});

describe("escapeHtml", () => {
  it("escapes all five special characters", () => {
    expect(escapeHtml(`Duck & <the> "quack" 'gang'`)).toBe(
      "Duck &amp; &lt;the&gt; &quot;quack&quot; &#39;gang&#39;",
    );
  });

  it("leaves plain text untouched", () => {
    expect(escapeHtml("Classic Yellow")).toBe("Classic Yellow");
  });
});

describe("renderCatalogPage", () => {
  it("shows name, category, formatted price, and tagline for every duck", () => {
    const page = renderCatalogPage(ducks);
    for (const duck of ducks) {
      expect(page).toContain(duck.name);
      expect(page).toContain(duck.category);
      expect(page).toContain(duck.tagline);
    }
    expect(page).toContain("€9,99");
    expect(page).toContain("€18,99");
    expect(page).toContain("€13,37");
  });

  it("renders ducks in input order", () => {
    const page = renderCatalogPage(ducks);
    const positions = ducks.map((d) => page.indexOf(d.name));
    expect(positions.every((p) => p >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });

  it("renders one list item per duck", () => {
    const page = renderCatalogPage(ducks);
    expect(page.match(/<li>/g)).toHaveLength(3);
  });

  it("renders the empty-state message and no list items for an empty catalog", () => {
    const page = renderCatalogPage([]);
    expect(page).toContain(EMPTY_STATE_MESSAGE);
    expect(page).not.toContain("<li>");
  });

  it("escapes HTML in duck fields", () => {
    const evil: Duck = {
      id: "evil",
      name: "<script>alert(1)</script>",
      category: "Cl&ssic",
      priceCents: 100,
      tagline: `"quoted" & <b>bold</b>`,
      longDescription: "harmless",
      personalityTraits: ["Sneaky"],
      stock: 1,
    };
    const page = renderCatalogPage([evil]);
    expect(page).not.toContain("<script>");
    expect(page).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(page).toContain("Cl&amp;ssic");
    expect(page).toContain("&quot;quoted&quot; &amp; &lt;b&gt;bold&lt;/b&gt;");
  });

  it("is a complete HTML document", () => {
    const page = renderCatalogPage(ducks);
    expect(page).toMatch(/^<!doctype html>/);
    expect(page).toContain("</html>");
  });
});
