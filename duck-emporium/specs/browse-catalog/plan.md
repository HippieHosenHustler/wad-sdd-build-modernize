# Plan: Browse the duck catalog

**Spec:** specs/browse-catalog/spec.md
**Status:** Draft — awaiting approval

## Resolved open questions

The spec's three open questions were settled before planning (spec left
unmodified per workflow):

1. **Port:** read `process.env.PORT`, default `3000`.
2. **`id`:** included in the data model now; unique string, validated at
   load, not displayed on the page.
3. **Price formatting:** full German-style formatting with dot thousands
   separators — `priceCents: 129900` → `€1.299,00`, `1299` → `€12,99`.

## Data model

```ts
interface Duck {
  id: string;         // unique, non-empty
  name: string;       // non-empty
  category: string;   // non-empty
  priceCents: number; // integer ≥ 0
  tagline: string;    // non-empty, one line
}
```

The seed file `data/ducks.json` is a JSON array of duck objects in display
order (FR5). It ships with 12 ducks across 4 categories (comfortably above
the ≥10 / ≥3 minimum, so removing one duck in a demo doesn't break FR4).

Validation rules (enforced at load, violations abort startup per FR8):

- Root value is an array.
- Every element has all five fields with the types above.
- `id`, `name`, `category`, `tagline` are non-empty strings.
- `priceCents` is a non-negative integer (`Number.isInteger`).
- `id` values are unique across the file.
- Unknown extra fields are ignored (forward-compatible with later stories).

## Module / file layout

```
duck-emporium/
├── data/
│   └── ducks.json          # seed catalog (12 ducks, 4 categories)
├── src/
│   ├── catalog.ts          # types, loadCatalog(), CatalogError
│   ├── catalog.test.ts
│   ├── render.ts           # formatPrice(), escapeHtml(), renderCatalogPage()
│   ├── render.test.ts
│   ├── server.ts           # createServer(ducks) using node:http
│   ├── server.test.ts
│   └── main.ts             # entrypoint: load → fail fast or listen
├── package.json            # switch to "type": "module", add scripts
└── tsconfig.json           # verify ESM/NodeNext settings
```

`main.ts` is the only module with side effects; everything else exports pure
functions or factories, which is what makes NFR2 (testable without a running
server) hold.

## Public interfaces

### `src/catalog.ts`

```ts
export interface Duck { ... }                      // as above

export class CatalogError extends Error {}         // message names file + problem

export function loadCatalog(filePath: string): Duck[];
```

- Reads the file synchronously (`node:fs` `readFileSync` — startup-only,
  sync is fine), parses, validates.
- Throws `CatalogError` with a message containing the file path and the
  specific violation, e.g.
  `data/ducks.json: duck at index 3 ("quackers") has a duplicate id`.
- Missing file and invalid JSON are caught and rethrown as `CatalogError`
  so `main.ts` handles exactly one error type.
- An empty array is **valid** and returns `[]` (FR7 — empty ≠ broken).

### `src/render.ts`

```ts
export function formatPrice(priceCents: number): string;
export function escapeHtml(text: string): string;
export function renderCatalogPage(ducks: Duck[]): string;
```

- `formatPrice`: hand-rolled formatter — split cents into euros/cents,
  insert `.` every three digits in the euro part, join with `,`, prefix `€`.
  Hand-rolled rather than `Intl.NumberFormat("de-DE")` because Intl places
  the symbol *after* the amount (`1.299,00 €`) while the spec requires the
  `€`-prefix form (`€12,99`), and a ~5-line function is easier to test than
  locale output that can vary by ICU build.
- `escapeHtml`: escapes `& < > " '` (NFR3).
- `renderCatalogPage`: returns a complete HTML document. Ducks render as a
  `<ul>` of `<li>` entries showing name, category, formatted price, tagline
  (FR1/FR2), in input order (FR5). Empty input renders the empty-state
  message "The pond is empty — no ducks in stock." (FR7). All duck fields
  pass through `escapeHtml`. No CSS, no client JS (NFR4).

### `src/server.ts`

```ts
export function createServer(ducks: Duck[]): http.Server;
```

- Built on `node:http`.
- `GET /` → `200`, `Content-Type: text/html; charset=utf-8`, rendered page.
- Any other path → `404` plain-text; non-GET methods → `405`.
  (Not in the spec, but a server must answer *something*; minimal and
  documented here so it isn't invented ad hoc during implementation.)
- Takes the already-loaded ducks array — no I/O — so tests can inject
  fixtures and listen on an ephemeral port (`listen(0)`).

### `src/main.ts`

- `loadCatalog("data/ducks.json")` inside try/catch.
- On `CatalogError`: print message to stderr, `process.exit(1)` (FR8).
- Otherwise `createServer(ducks).listen(PORT)` where
  `PORT = Number(process.env.PORT) || 3000`, and log the URL to stdout.

### `package.json` changes

- `"type": "module"` (currently `commonjs`; CLAUDE.md mandates ESM).
- Scripts: `"start": "tsx src/main.ts"`, `"test": "vitest run"`.
- Verify `tsconfig.json` uses `module`/`moduleResolution` `NodeNext` (adjust
  if the scaffold says otherwise).

## External dependencies

**Runtime: none.** Only `node:http`, `node:fs`, `node:path` built-ins.

**Dev (already installed):** `typescript`, `tsx`, `vitest`, `@types/node`.
Nothing new to add.

## Testing strategy

All tests are `vitest`, colocated as `*.test.ts` (NFR2).

**`catalog.test.ts`** — unit, using fixture files written to a temp dir
(`node:fs.mkdtempSync`) so the real seed isn't touched:
- Valid file loads with correct count and field values.
- Empty array loads as `[]` without throwing.
- Each FR8 case throws `CatalogError` whose message contains the file path:
  missing file, invalid JSON, non-array root, missing field, empty-string
  field, non-integer `priceCents`, negative `priceCents`, duplicate `id`.
- Real `data/ducks.json` loads and satisfies FR4 (≥10 ducks, ≥3 categories)
  — this pins acceptance criterion 3 to the shipped seed.

**`render.test.ts`** — pure-function unit tests:
- `formatPrice`: `0 → €0,00`, `5 → €0,05`, `1299 → €12,99` (acceptance
  criterion 4), `129900 → €1.299,00`, `123456789 → €1.234.567,89`.
- `escapeHtml` escapes all five characters.
- Page contains every duck's name, category, price, tagline; ducks appear
  in input order (compare `indexOf` positions).
- Empty list → empty-state message present, no `<li>`.
- Duck named `<script>alert(1)</script>` appears escaped, raw string absent
  (acceptance criterion 7).

**`server.test.ts`** — integration over real HTTP:
- Start `createServer(fixtureDucks)` on port 0, request via global `fetch`.
- `GET /` → 200, `text/html`, body includes a fixture duck.
- Empty ducks → 200 with empty-state message (acceptance criterion 5).
- `GET /nope` → 404; `POST /` → 405.
- Server closed in `afterEach`.

**Fail-fast behavior (acceptance criterion 6):** covered at the
`loadCatalog`-throws level in unit tests, plus one test spawning
`main.ts` via `node:child_process` with a broken seed path to assert
non-zero exit and stderr content — this is the only test exercising
`process.exit`, keeping the rest of the suite in-process.

**Manual check:** `npm start`, open `http://localhost:3000`, and `curl`
the page (NFR4 readability).

## Risks

1. **ESM switch breaks the scaffold.** Flipping `"type"` to `module` can
   surface tsconfig mismatches. Mitigation: it's the first real code in the
   repo — align `tsconfig.json` in the same task, before any source exists.
2. **`process.exit` test flakiness.** Child-process tests are slower and
   OS-sensitive. Mitigation: exactly one such test; all validation logic is
   already covered in-process.
3. **Formatting drift.** A hand-rolled formatter can harbor edge-case bugs
   (e.g. cents < 10). Mitigation: table-driven tests including `0`, `5`,
   and multi-separator values.
4. **Scope creep toward story 5.** Sorting/grouping temptation during
   implementation. Mitigation: FR5 pins seed-file order; the render test
   asserts input order.
5. **Node version assumptions.** Global `fetch` in tests requires Node ≥ 18;
   project mandates Node 20+, so this is safe, but the plan notes it in case
   the workshop machine runs something older.
