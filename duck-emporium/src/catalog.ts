import { readFileSync } from "node:fs";

export interface Duck {
  id: string;
  name: string;
  category: string;
  priceCents: number;
  tagline: string;
  longDescription: string;
  personalityTraits: string[];
  stock: number;
}

export class CatalogError extends Error {}

const STRING_FIELDS = [
  "id",
  "name",
  "category",
  "tagline",
  "longDescription",
] as const;

function parseDuck(filePath: string, entry: unknown, index: number): Duck {
  const fail = (problem: string): never => {
    throw new CatalogError(`${filePath}: duck at index ${index} ${problem}`);
  };

  if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
    fail("is not an object");
  }
  const record = entry as Record<string, unknown>;

  for (const field of STRING_FIELDS) {
    const value = record[field];
    if (typeof value !== "string") {
      fail(`is missing required string field "${field}"`);
    }
    if ((value as string).trim() === "") {
      fail(`has an empty "${field}"`);
    }
  }

  const priceCents = record["priceCents"];
  if (typeof priceCents !== "number" || !Number.isInteger(priceCents)) {
    fail(`is missing required integer field "priceCents"`);
  }
  if ((priceCents as number) < 0) {
    fail(`has a negative "priceCents"`);
  }

  const traits = record["personalityTraits"];
  if (!Array.isArray(traits)) {
    fail(`is missing required array field "personalityTraits"`);
  }
  if ((traits as unknown[]).length === 0) {
    fail(`has an empty "personalityTraits" array`);
  }
  for (const trait of traits as unknown[]) {
    if (typeof trait !== "string" || trait.trim() === "") {
      fail(`has a non-string or empty "personalityTraits" entry`);
    }
  }

  const stock = record["stock"];
  if (typeof stock !== "number" || !Number.isInteger(stock)) {
    fail(`is missing required integer field "stock"`);
  }
  if ((stock as number) < 0) {
    fail(`has a negative "stock"`);
  }

  return {
    id: record["id"] as string,
    name: record["name"] as string,
    category: record["category"] as string,
    priceCents: priceCents as number,
    tagline: record["tagline"] as string,
    longDescription: record["longDescription"] as string,
    personalityTraits: traits as string[],
    stock: stock as number,
  };
}

export function loadCatalog(filePath: string): Duck[] {
  let raw: string;
  try {
    raw = readFileSync(filePath, "utf8");
  } catch (cause) {
    throw new CatalogError(
      `${filePath}: cannot read seed file (${cause instanceof Error ? cause.message : String(cause)})`,
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (cause) {
    throw new CatalogError(
      `${filePath}: invalid JSON (${cause instanceof Error ? cause.message : String(cause)})`,
    );
  }

  if (!Array.isArray(parsed)) {
    throw new CatalogError(`${filePath}: expected a top-level JSON array of ducks`);
  }

  const ducks = parsed.map((entry, index) => parseDuck(filePath, entry, index));

  const seenIds = new Set<string>();
  for (const [index, duck] of ducks.entries()) {
    if (seenIds.has(duck.id)) {
      throw new CatalogError(
        `${filePath}: duck at index ${index} ("${duck.id}") has a duplicate id`,
      );
    }
    seenIds.add(duck.id);
  }

  return ducks;
}
