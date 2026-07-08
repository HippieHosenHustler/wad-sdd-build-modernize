# Tasks: Browse the duck catalog

**Plan:** specs/browse-catalog/plan.md
**Status:** Draft — awaiting approval

Each task is independently committable: after any task's commit, the repo
builds and its test suite passes.

---

## Task 1 — Project setup: ESM + scripts + tsconfig

**Depends on:** nothing

Flip `package.json` to `"type": "module"`, add scripts
(`"start": "tsx src/main.ts"`, `"test": "vitest run"`), and align
`tsconfig.json` with ESM on Node 20+ (`module`/`moduleResolution`
`NodeNext` or equivalent). No source files yet.

**Acceptance check:**
- `npx tsc --noEmit` exits 0.
- `npx vitest run --passWithNoTests` exits 0.

---

## Task 2 — Catalog module: types, validation, loader

**Depends on:** Task 1

Create `src/catalog.ts` with the `Duck` interface, `CatalogError`, and
`loadCatalog(filePath)` implementing all validation rules from the plan
(array root; five required fields; non-empty strings; integer
`priceCents ≥ 0`; unique `id`s; empty array valid; missing file / bad JSON
rethrown as `CatalogError`; messages name the file and the problem).
Create `src/catalog.test.ts` covering every rule using temp-dir fixture
files. Do **not** include the real-seed test yet (seed ships in Task 3).

**Acceptance check:**
- `npx vitest run src/catalog.test.ts` passes, with cases for: valid load,
  empty array, missing file, invalid JSON, non-array root, missing field,
  empty-string field, non-integer price, negative price, duplicate `id`.

---

## Task 3 — Seed data

**Depends on:** Task 2

Create `data/ducks.json` with 12 ducks across 4 categories, in intended
display order. Append the real-seed test to `src/catalog.test.ts`:
`loadCatalog("data/ducks.json")` succeeds, returns ≥ 10 ducks spanning
≥ 3 distinct categories (FR4 / acceptance criterion 3).

**Acceptance check:**
- `npx vitest run src/catalog.test.ts` passes, including the new
  real-seed test.

---

## Task 4 — Render module: price formatting, escaping, page

**Depends on:** Task 2 (imports `Duck`)

Create `src/render.ts` with `formatPrice`, `escapeHtml`, and
`renderCatalogPage` per the plan (hand-rolled `€`-prefix formatter with
dot thousands separators; all five HTML chars escaped; full HTML document;
ducks in input order; empty-state message for `[]`; no CSS or client JS).
Create `src/render.test.ts`.

**Acceptance check:**
- `npx vitest run src/render.test.ts` passes, with: table-driven
  `formatPrice` cases (`0 → €0,00`, `5 → €0,05`, `1299 → €12,99`,
  `129900 → €1.299,00`, `123456789 → €1.234.567,89`); `escapeHtml` for all
  five characters; page shows every duck's name/category/price/tagline;
  input order preserved; empty list → empty-state message and no `<li>`;
  `<script>` in a field renders escaped.

---

## Task 5 — HTTP server module

**Depends on:** Task 2, Task 4

Create `src/server.ts` with `createServer(ducks)` on `node:http`:
`GET /` → 200 `text/html; charset=utf-8` with the rendered page; other
paths → 404; non-GET → 405. No file I/O in this module. Create
`src/server.test.ts` using `listen(0)` + global `fetch`, closing the
server in `afterEach`.

**Acceptance check:**
- `npx vitest run src/server.test.ts` passes, with: 200 + HTML +
  fixture-duck content on `GET /`; 200 + empty-state for empty ducks;
  404 on `GET /nope`; 405 on `POST /`.

---

## Task 6 — Entrypoint: fail-fast startup and listen

**Depends on:** Task 3, Task 5

Create `src/main.ts`: `loadCatalog("data/ducks.json")` in try/catch; on
`CatalogError` print the message to stderr and exit 1; otherwise listen on
`Number(process.env.PORT) || 3000` and log the URL. Add the single
child-process test (in `src/main.test.ts` or appended to
`src/server.test.ts` per implementer's judgment) that runs `main.ts`
against a broken seed and asserts non-zero exit with the file named in
stderr.

**Acceptance check:**
- `npx vitest run` passes (full suite, including the child-process
  fail-fast test).
- `npm start` serves `http://localhost:3000` showing all 12 seed ducks;
  `PORT=4321 npm start` listens on 4321.

---

## Task 7 — Final verification against the spec

**Depends on:** Task 6

No new functionality. Walk all 8 acceptance criteria in
`specs/browse-catalog/spec.md` against the implementation; verify the page
is readable via browser **and** `curl` (NFR4); confirm no runtime
dependencies were added to `package.json`. Fix any gaps found (each fix
still satisfying earlier tasks' checks).

**Acceptance check:**
- `npm test` passes.
- `npx tsc --noEmit` exits 0.
- Every acceptance criterion in the spec is demonstrably met (criteria
  1–5, 7, 8 by the test suite; criterion 6 by the child-process test;
  manual `curl localhost:3000` spot-check recorded in the commit message).

---

## Dependency graph

```
1 ── 2 ── 3 ──┐
     │        ├── 6 ── 7
     └── 4 ── 5 ──┘
```

Tasks 3 and 4 are independent of each other and may be done in either
order once Task 2 lands.
