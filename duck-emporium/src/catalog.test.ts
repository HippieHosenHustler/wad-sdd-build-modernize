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
};

const secondDuck = {
  id: "pirate-pete",
  name: "Pirate Pete",
  category: "Adventure",
  priceCents: 1899,
  tagline: "Sails the seven bathtubs.",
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

  it.each(["id", "name", "category", "tagline"])(
    "throws CatalogError when %s is missing",
    (field) => {
      const broken: Record<string, unknown> = { ...validDuck };
      delete broken[field];
      writeSeed([broken]);
      expectCatalogError(new RegExp(`missing required string field "${field}"`));
    },
  );

  it("throws CatalogError for an empty-string field", () => {
    writeSeed([{ ...validDuck, name: "   " }]);
    expectCatalogError(/duck at index 0 has an empty "name"/);
  });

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
});

describe("shipped seed file", () => {
  const realSeedPath = join(import.meta.dirname, "..", "data", "ducks.json");

  it("loads and satisfies FR4: at least 10 ducks across at least 3 categories", () => {
    const ducks = loadCatalog(realSeedPath);
    expect(ducks.length).toBeGreaterThanOrEqual(10);
    const categories = new Set(ducks.map((d) => d.category));
    expect(categories.size).toBeGreaterThanOrEqual(3);
  });
});
