import { describe, expect, it } from "vitest";
import type { Duck } from "./catalog.js";
import {
  EMPTY_STATE_MESSAGE,
  escapeHtml,
  formatPrice,
  renderCatalogPage,
  renderDuckPage,
  renderNotFoundPage,
  stockLabel,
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

  it("links every duck name to its detail page", () => {
    const page = renderCatalogPage(ducks);
    for (const duck of ducks) {
      expect(page).toContain(`href="/ducks/${duck.id}"`);
    }
  });

  it("URL-encodes and attribute-escapes ids that need it", () => {
    const tricky: Duck = {
      id: "a b'c",
      name: "Tricky",
      category: "Classic",
      priceCents: 100,
      tagline: "t",
      longDescription: "d",
      personalityTraits: ["x"],
      stock: 5,
    };
    const page = renderCatalogPage([tricky]);
    // encodeURIComponent encodes the space (→ %20) but leaves ';
    // escapeHtml then escapes the ' (→ &#39;) so the attribute stays safe.
    expect(page).toContain(`href="/ducks/a%20b&#39;c"`);
    expect(page).not.toContain(`href="/ducks/a b'c"`);
  });
});

describe("stockLabel", () => {
  it.each([
    [0, "Sold out"],
    [1, "Only 1 left"],
    [2, "Only 2 left"],
    [3, "Only 3 left"],
    [4, "In stock"],
    [10, "In stock"],
  ])("maps stock %i to %s", (stock, expected) => {
    expect(stockLabel(stock)).toBe(expected);
  });
});

describe("renderDuckPage", () => {
  const duck: Duck = {
    id: "deep-sea-diva",
    name: "Deep Sea Diva",
    category: "Adventure",
    priceCents: 2199,
    tagline: "Certified for one full bathtub.",
    longDescription: "Descends where lesser ducks dare not float.",
    personalityTraits: ["Fearless", "Theatrical"],
    stock: 2,
  };

  it("shows name, category, formatted price, tagline, description, and traits", () => {
    const page = renderDuckPage(duck);
    expect(page).toContain("Deep Sea Diva");
    expect(page).toContain("Adventure");
    expect(page).toContain("€21,99");
    expect(page).toContain("Certified for one full bathtub.");
    expect(page).toContain("Descends where lesser ducks dare not float.");
    for (const trait of duck.personalityTraits) {
      expect(page).toContain(`<li>${trait}</li>`);
    }
  });

  it("shows the derived stock label", () => {
    expect(renderDuckPage({ ...duck, stock: 0 })).toContain("Sold out");
    expect(renderDuckPage({ ...duck, stock: 2 })).toContain("Only 2 left");
    expect(renderDuckPage({ ...duck, stock: 9 })).toContain("In stock");
  });

  it("links back to the catalog", () => {
    expect(renderDuckPage(duck)).toContain(`href="/"`);
  });

  it("escapes HTML in the long description and traits", () => {
    const evil: Duck = {
      ...duck,
      longDescription: "<script>alert(1)</script>",
      personalityTraits: ["<b>bold</b>"],
    };
    const page = renderDuckPage(evil);
    expect(page).not.toContain("<script>");
    expect(page).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(page).toContain("&lt;b&gt;bold&lt;/b&gt;");
  });

  it("is a complete HTML document", () => {
    const page = renderDuckPage(duck);
    expect(page).toMatch(/^<!doctype html>/);
    expect(page).toContain("</html>");
  });
});

describe("renderNotFoundPage", () => {
  it("shows a friendly message and links back to the catalog", () => {
    const page = renderNotFoundPage();
    expect(page).toContain("Duck not found");
    expect(page).toContain(`href="/"`);
    expect(page).toMatch(/^<!doctype html>/);
  });
});
