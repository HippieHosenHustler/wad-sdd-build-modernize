import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { CatalogError, loadCatalog } from "./catalog.js";

const validDuck = {
  id: "classic-yellow",
  name: "Classic Yellow",
  category: "Classic",
  priceCents: 1299,
  tagline: "The timeless original.",
  longDescription: "The duck that started it all.",
  personalityTraits: ["Dependable", "Unbothered"],
  stock: 42,
};

const secondDuck = {
  id: "pirate-pete",
  name: "Pirate Pete",
  category: "Adventure",
  priceCents: 1899,
  tagline: "Sails the seven bathtubs.",
  longDescription: "Lost his leg to a loofah.",
  personalityTraits: ["Swashbuckling"],
  stock: 0,
};

describe("loadCatalog", () => {
  let dir: string;
  let seedPath: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "duck-catalog-"));
    seedPath = join(dir, "ducks.json");
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  function writeSeed(value: unknown): void {
    writeFileSync(seedPath, JSON.stringify(value), "utf8");
  }

  function expectCatalogError(problem: RegExp): void {
    let caught: unknown;
    try {
      loadCatalog(seedPath);
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(CatalogError);
    const message = (caught as CatalogError).message;
    expect(message).toContain(seedPath);
    expect(message).toMatch(problem);
  }

  it("loads a valid catalog with correct count and field values", () => {
    writeSeed([validDuck, secondDuck]);
    const ducks = loadCatalog(seedPath);
    expect(ducks).toHaveLength(2);
    expect(ducks[0]).toEqual(validDuck);
    expect(ducks[1]).toEqual(secondDuck);
  });

  it("preserves seed-file order", () => {
    writeSeed([secondDuck, validDuck]);
    const ducks = loadCatalog(seedPath);
    expect(ducks.map((d) => d.id)).toEqual(["pirate-pete", "classic-yellow"]);
  });

  it("returns [] for a valid empty array without throwing", () => {
    writeSeed([]);
    expect(loadCatalog(seedPath)).toEqual([]);
  });

  it("ignores unknown extra fields", () => {
    writeSeed([{ ...validDuck, color: "yellow" }]);
    expect(loadCatalog(seedPath)).toEqual([validDuck]);
  });

  it("throws CatalogError for a missing file", () => {
    expectCatalogError(/cannot read seed file/);
  });

  it("throws CatalogError for invalid JSON", () => {
    writeFileSync(seedPath, "{ not json", "utf8");
    expectCatalogError(/invalid JSON/);
  });

  it("throws CatalogError for a non-array root", () => {
    writeSeed({ ducks: [validDuck] });
    expectCatalogError(/expected a top-level JSON array/);
  });

  it("throws CatalogError for a non-object entry", () => {
    writeSeed([validDuck, "quack"]);
    expectCatalogError(/duck at index 1 is not an object/);
  });

  it.each(["id", "name", "category", "tagline", "longDescription"])(
    "throws CatalogError when %s is missing",
    (field) => {
      const broken: Record<string, unknown> = { ...validDuck };
      delete broken[field];
      writeSeed([broken]);
      expectCatalogError(new RegExp(`missing required string field "${field}"`));
    },
  );

  it.each(["name", "longDescription"])(
    "throws CatalogError for an empty %s",
    (field) => {
      writeSeed([{ ...validDuck, [field]: "   " }]);
      expectCatalogError(new RegExp(`duck at index 0 has an empty "${field}"`));
    },
  );

  it("throws CatalogError when priceCents is missing", () => {
    const { priceCents, ...rest } = validDuck;
    writeSeed([rest]);
    expectCatalogError(/missing required integer field "priceCents"/);
  });

  it("throws CatalogError for a non-integer priceCents", () => {
    writeSeed([{ ...validDuck, priceCents: 12.99 }]);
    expectCatalogError(/missing required integer field "priceCents"/);
  });

  it("throws CatalogError for a non-numeric priceCents", () => {
    writeSeed([{ ...validDuck, priceCents: "1299" }]);
    expectCatalogError(/missing required integer field "priceCents"/);
  });

  it("throws CatalogError for a negative priceCents", () => {
    writeSeed([{ ...validDuck, priceCents: -1 }]);
    expectCatalogError(/has a negative "priceCents"/);
  });

  it("throws CatalogError for duplicate ids, naming the id", () => {
    writeSeed([validDuck, { ...secondDuck, id: validDuck.id }]);
    expectCatalogError(/duck at index 1 \("classic-yellow"\) has a duplicate id/);
  });

  it("throws CatalogError when personalityTraits is missing", () => {
    const { personalityTraits, ...rest } = validDuck;
    writeSeed([rest]);
    expectCatalogError(/missing required array field "personalityTraits"/);
  });

  it("throws CatalogError when personalityTraits is not an array", () => {
    writeSeed([{ ...validDuck, personalityTraits: "Dependable" }]);
    expectCatalogError(/missing required array field "personalityTraits"/);
  });

  it("throws CatalogError for an empty personalityTraits array", () => {
    writeSeed([{ ...validDuck, personalityTraits: [] }]);
    expectCatalogError(/has an empty "personalityTraits" array/);
  });

  it("throws CatalogError for a non-string personalityTraits entry", () => {
    writeSeed([{ ...validDuck, personalityTraits: ["Dependable", 7] }]);
    expectCatalogError(/has a non-string or empty "personalityTraits" entry/);
  });

  it("throws CatalogError for an empty-string personalityTraits entry", () => {
    writeSeed([{ ...validDuck, personalityTraits: ["Dependable", "  "] }]);
    expectCatalogError(/has a non-string or empty "personalityTraits" entry/);
  });

  it("throws CatalogError when stock is missing", () => {
    const { stock, ...rest } = validDuck;
    writeSeed([rest]);
    expectCatalogError(/missing required integer field "stock"/);
  });

  it("throws CatalogError for a non-integer stock", () => {
    writeSeed([{ ...validDuck, stock: 2.5 }]);
    expectCatalogError(/missing required integer field "stock"/);
  });

  it("throws CatalogError for a negative stock", () => {
    writeSeed([{ ...validDuck, stock: -1 }]);
    expectCatalogError(/has a negative "stock"/);
  });
});

describe("shipped seed file", () => {
  const realSeedPath = join(import.meta.dirname, "..", "data", "ducks.json");

  it("loads and satisfies FR4: at least 10 ducks across at least 3 categories", () => {
    const ducks = loadCatalog(realSeedPath);
    expect(ducks.length).toBeGreaterThanOrEqual(10);
    const categories = new Set(ducks.map((d) => d.category));
    expect(categories.size).toBeGreaterThanOrEqual(3);
  });

  it("every seed duck satisfies the extended detail schema", () => {
    const ducks = loadCatalog(realSeedPath);
    for (const duck of ducks) {
      expect(duck.longDescription.trim()).not.toBe("");
      expect(duck.personalityTraits.length).toBeGreaterThanOrEqual(1);
      expect(duck.personalityTraits.every((t) => t.trim() !== "")).toBe(true);
      expect(Number.isInteger(duck.stock)).toBe(true);
      expect(duck.stock).toBeGreaterThanOrEqual(0);
    }
  });

  it("spans all three stock bands (0, 1..3, >3) so every FR5 label is reachable", () => {
    const stocks = loadCatalog(realSeedPath).map((d) => d.stock);
    expect(stocks.some((s) => s === 0)).toBe(true);
    expect(stocks.some((s) => s >= 1 && s <= 3)).toBe(true);
    expect(stocks.some((s) => s > 3)).toBe(true);
  });
});
