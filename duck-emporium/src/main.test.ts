import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const projectRoot = join(import.meta.dirname, "..");
const tsxBin = join(projectRoot, "node_modules", ".bin", "tsx");
const mainPath = join(projectRoot, "src", "main.ts");

describe("main.ts fail-fast startup", () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "duck-main-"));
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it("exits non-zero and names the seed file when the seed is broken", () => {
    const brokenSeed = join(dir, "broken-ducks.json");
    writeFileSync(brokenSeed, "{ not json", "utf8");

    const result = spawnSync(tsxBin, [mainPath, brokenSeed], {
      encoding: "utf8",
      timeout: 15_000,
    });

    expect(result.status).toBe(1);
    expect(result.stderr).toContain(brokenSeed);
    expect(result.stderr).toContain("invalid JSON");
  });
});
