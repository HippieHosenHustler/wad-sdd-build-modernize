# Plan: View a duck's detail page

**Spec:** specs/duck-detail/spec.md
**Depends on:** `browse-catalog` (already implemented in `src/`)
**Status:** Draft — awaiting approval

## Resolved open questions

The spec's open questions each carried an explicit MVP default; settled here
(spec left unmodified per workflow):

1. **Trailing slash / redirect:** no redirect. `/ducks/<id>` matches an id
   exactly; anything that does not resolve to a known duck (`/ducks/`,
   `/ducks/foo/`, `/ducks/unknown`) returns the friendly HTML 404 page. A
   redirect-to-canonical is not worth the complexity for MVP.
2. **Category as link:** category is rendered as plain text on the detail
   page. Linking it to a filtered view belongs to search-and-filter
   (story 5).
3. **Traits presentation:** rendered as a `<ul>` of `<li>` trait strings, in
   seed-file order.

## Data model

Extend the existing `Duck` interface (`src/catalog.ts`) with three required
fields:

```ts
interface Duck {
  id: string;                 // unique, non-empty        (existing)
  name: string;               // non-empty                (existing)
  category: string;           // non-empty                (existing)
  priceCents: number;         // integer ≥ 0              (existing)
  tagline: string;            // non-empty, one line      (existing)
  longDescription: string;    // non-empty                (new)
  personalityTraits: string[];// ≥1 non-empty string      (new)
  stock: number;              // integer ≥ 0              (new)
}
```

Validation rules added at load (violations abort startup per FR8), on top of
the existing browse-catalog rules:

- `longDescription` — present, type `string`, non-empty after `trim()`.
- `personalityTraits` — present, is an array, length ≥ 1, every element a
  non-empty string.
- `stock` — present, `Number.isInteger`, value ≥ 0.
- Error messages keep the existing shape:
  `data/ducks.json: duck at index 3 ("astro-duck") has an empty "longDescription"`.

The seed file `data/ducks.json` gains the three fields on all 12 existing
ducks. Stock values are chosen to exercise every label state (FR5): at least
one duck with `stock: 0` ("Sold out"), at least one in `1..3`
("Only N left"), and the rest `> 3` ("In stock"), including the boundary
pair `stock: 3` and `stock: 4`.

## Stock-level label derivation (FR5)

A pure function maps `stock` → label:

- `0` → `"Sold out"`
- `1..3` → `"Only ${stock} left"`
- `> 3` → `"In stock"`

The low-stock threshold (`3`) is a named constant so it is not a magic
number and the boundary is testable.

## Module / file layout

No new files are strictly required; the change is additive to existing
modules. New/changed pieces marked below.

```
duck-emporium/
├── data/
│   └── ducks.json          # CHANGED: +longDescription, +personalityTraits, +stock on all ducks
├── src/
│   ├── catalog.ts          # CHANGED: Duck fields + validation for the three new fields
│   ├── catalog.test.ts     # CHANGED: new-field valid/invalid cases
│   ├── render.ts           # CHANGED: stockLabel(), renderDuckPage(), renderNotFoundPage();
│   │                       #          renderCatalogPage() entries now link to /ducks/<id>
│   ├── render.test.ts      # CHANGED: stock-label, detail-page, not-found, catalog-link tests
│   ├── server.ts           # CHANGED: route GET /ducks/<id>; build id→Duck map
│   ├── server.test.ts      # CHANGED: detail 200, 404 page, catalog link, 405 on /ducks/<id>
│   └── main.ts             # UNCHANGED
└── ...
```

Keeping `stockLabel`, `renderDuckPage`, and `renderNotFoundPage` in
`render.ts` alongside `formatPrice`/`escapeHtml` preserves the existing split
(pure rendering vs. `server.ts` routing vs. `main.ts` side effects), which is
what makes NFR2 hold.

## Public interfaces

### `src/catalog.ts`

```ts
export interface Duck { /* extended as above */ }
export function loadCatalog(filePath: string): Duck[];   // unchanged signature
```

- `parseDuck` extended to validate the three new fields, reusing the existing
  `fail(problem)` helper so messages name the file, index, and field.
- `id` uniqueness and all existing checks remain.

### `src/render.ts`

```ts
export function stockLabel(stock: number): string;
export function renderDuckPage(duck: Duck): string;
export function renderNotFoundPage(): string;
// existing: formatPrice, escapeHtml, renderCatalogPage, EMPTY_STATE_MESSAGE
```

- `stockLabel`: pure derivation (FR5), exported for direct unit testing.
- `renderDuckPage`: complete HTML document showing name (`<h1>`), category,
  formatted price (`formatPrice`), tagline, long description,
  `personalityTraits` as a `<ul>`, and the stock label. Every field —
  including each trait and the long description — passes through
  `escapeHtml` (NFR3). No CSS, no client JS (NFR4). Includes a link back to
  the catalog (`/`) for navigability.
- `renderNotFoundPage`: complete HTML document with a friendly
  "duck not found" message (HTTP status set by the server, not here) and a
  link back to `/`. No dynamic/echoed id in the body, to avoid reflecting
  user-controlled path text.
- `renderCatalogPage`: each `<li>` now wraps the duck name in
  `<a href="/ducks/${escapeHtml(encodeURIComponent(duck.id))}">`. Ids are
  encoded for URL safety then HTML-escaped for attribute safety (FR7, NFR3).
  Empty-state behavior is unchanged.

### `src/server.ts`

```ts
export function createServer(ducks: Duck[]): http.Server;   // unchanged signature
```

- Builds an `id → Duck` `Map` once from the injected array (O(1) lookup per
  request, no per-request I/O — NFR5).
- Routing (after the existing non-GET → `405` guard, FR9):
  - `GET /` → `200 text/html`, `renderCatalogPage(ducks)` (now with links).
  - `GET /ducks/<id>`: parse the path, `decodeURIComponent` the id segment,
    look up in the map.
    - hit → `200 text/html`, `renderDuckPage(duck)` (FR1/FR2).
    - miss (unknown id, empty id, trailing slash, malformed encoding) →
      `404 text/html`, `renderNotFoundPage()` (FR6).
  - any other path → `404 text/html`, `renderNotFoundPage()` (reuse the same
    friendly page for all misses; simpler than a second 404 body, and the
    plain-text 404 from browse-catalog is superseded).
- Path parsing uses `new URL(req.url, "http://localhost").pathname`, split on
  `/`. The id is the segment after `ducks`; `""` or extra segments → miss.

### Seed data (`data/ducks.json`)

- Add `longDescription`, `personalityTraits` (array), and `stock` to each of
  the 12 ducks. Content stays on-theme with existing taglines.
- Stock spread covers all three label states plus the 3/4 boundary
  (acceptance criterion 2).

## External dependencies

**Runtime: none added.** Still only `node:http`, `node:fs`, `node:path`.

**Dev: none added.** `typescript`, `tsx`, `vitest`, `@types/node` already
present.

## Testing strategy

All `vitest`, colocated as `*.test.ts` (NFR2). Extends the existing suites.

**`catalog.test.ts`**
- Valid file with the new fields loads; new field values are read correctly
  (including `personalityTraits` array and `stock`).
- Each new FR8 case throws `CatalogError` whose message names the file and
  the field: missing/empty `longDescription`; `personalityTraits` missing,
  not an array, empty array, or containing a non-string/empty-string element;
  `stock` missing, non-integer, or negative.
- Real `data/ducks.json` loads and every duck satisfies the extended schema
  (pins acceptance criterion 5), and the seed contains at least one duck in
  each stock band (0, 1..3, >3) so the render states are demonstrably
  reachable.

**`render.test.ts`**
- `stockLabel`: `0 → "Sold out"`, `1 → "Only 1 left"`, `2 → "Only 2 left"`,
  `3 → "Only 3 left"`, `4 → "In stock"`, `10 → "In stock"` (acceptance
  criterion 2, boundary included).
- `renderDuckPage`: output contains name, category, `€`-formatted price,
  tagline, long description, and each trait; contains the stock label.
- Escaping: a duck whose `longDescription` or a trait is
  `<script>alert(1)</script>` renders escaped, raw string absent (acceptance
  criterion 7).
- `renderNotFoundPage`: contains the friendly message and a link to `/`.
- `renderCatalogPage`: each duck name links to `/ducks/<id>`; an id needing
  encoding (e.g. containing a space or `&`) is URL-encoded and
  attribute-safe.

**`server.test.ts`** — integration over real HTTP (`listen(0)`, global
`fetch`):
- `GET /ducks/classic-yellow` → `200`, `text/html`, body includes that
  duck's fields (acceptance criterion 1).
- Stock states: fixtures with `stock` `0` and `2` show "Sold out" /
  "Only 2 left" respectively (acceptance criterion 2).
- `GET /ducks/does-not-exist` → `404`, `text/html`, not-found body
  (acceptance criterion 3).
- `GET /ducks/` → `404` not-found body (acceptance criterion 3).
- `GET /` body links to `/ducks/<id>` for a fixture duck (acceptance
  criterion 4).
- `POST /ducks/classic-yellow` → `405` (acceptance criterion 8).
- Server closed in `afterEach`.

**Fail-fast (acceptance criterion 6):** covered at the `loadCatalog`-throws
level in `catalog.test.ts`; the existing single child-process test in
`main.test.ts` already asserts non-zero exit + stderr on a broken seed and
needs no change.

**Manual check:** `npm start`, open `http://localhost:3000`, click through to
a detail page, hit a bad id, and `curl` a detail page (NFR4 readability).

## Risks

1. **Seed data volume.** Twelve `longDescription`s + traits is the bulk of
   the hand-work; a typo or missing field on one duck aborts startup.
   Mitigation: the "real seed loads and satisfies schema" test catches this
   immediately, and fail-fast makes the failure loud rather than silent.
2. **Catalog-page regression.** Adding links touches browse-catalog's
   already-passing `renderCatalogPage`. Mitigation: existing catalog/render
   tests stay green; add a link-specific assertion rather than rewriting the
   entry markup.
3. **Id encoding in URLs.** Current seed ids are slug-safe, but the link path
   must still encode/escape ids so a future id with unusual characters can't
   break the attribute or the route. Mitigation: `encodeURIComponent` +
   `escapeHtml` on the way out, `decodeURIComponent` on the way in, with a
   render test using a non-trivial id.
4. **404 body divergence.** browse-catalog returned plain-text 404s; this
   story introduces an HTML not-found page. Mitigation: route all 404s
   through `renderNotFoundPage` so there is one not-found body, and update the
   server test that asserted the old plain-text 404.
5. **Scope creep toward cart/story 5.** Detail page invites "add to cart" or
   category links. Mitigation: spec's out-of-scope list is explicit; the page
   informs only.
