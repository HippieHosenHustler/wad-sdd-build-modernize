# Tasks: View a duck's detail page

**Plan:** specs/duck-detail/plan.md
**Depends on:** `browse-catalog` (implemented in `src/`)
**Status:** Draft — awaiting approval

Each task is independently committable: after any task's commit, the repo
builds (`npx tsc --noEmit`) and the full suite (`npm test`) passes. The work
is additive to existing modules, so the ordering is chosen to keep every
intermediate commit green — in particular the seed gains the new fields
**before** validation requires them, so the existing real-seed test never
breaks.

---

## Task 1 — Extend seed data with detail fields

**Depends on:** nothing (browse-catalog already shipped)

Add `longDescription` (non-empty string), `personalityTraits` (array of ≥1
non-empty strings), and `stock` (integer ≥ 0) to all 12 ducks in
`data/ducks.json`, keeping content on-theme and preserving display order.
Choose stock values that cover every FR5 label state and the boundary: at
least one duck `stock: 0`, at least one in `1..3`, and include the boundary
pair `stock: 3` and `stock: 4`; the rest `> 3`. No source or validation
changes yet — the current loader ignores the extra fields, so all existing
tests stay green.

**Acceptance check:**
- `npx vitest run` passes unchanged (extra JSON fields are ignored by the
  current validator).
- `data/ducks.json` has all three new fields on every duck, spanning stock
  bands `0`, `1..3`, and `> 3`.

---

## Task 2 — Extend catalog model + validation

**Depends on:** Task 1

Extend the `Duck` interface in `src/catalog.ts` with `longDescription: string`,
`personalityTraits: string[]`, and `stock: number`, and extend `parseDuck` to
validate them (reusing the existing `fail(problem)` helper so messages name
the file, index, and field): `longDescription` non-empty after `trim()`;
`personalityTraits` an array of length ≥ 1 whose every element is a non-empty
string; `stock` a non-negative integer (`Number.isInteger`). All existing
checks remain. Add cases to `src/catalog.test.ts` for each new rule, and
extend the real-seed test to assert every seed duck satisfies the new schema
and that the seed spans all three stock bands.

**Acceptance check:**
- `npx vitest run src/catalog.test.ts` passes, with new failing-validation
  cases for: missing/empty `longDescription`; `personalityTraits` missing,
  not-an-array, empty-array, containing a non-string, containing an
  empty-string; `stock` missing, non-integer, negative.
- The real-seed test confirms `data/ducks.json` loads under the extended
  schema and covers stock bands `0`, `1..3`, `> 3`.
- `npx tsc --noEmit` exits 0.

---

## Task 3 — Render: stock label, detail page, not-found, catalog links

**Depends on:** Task 2 (uses the extended `Duck` type)

In `src/render.ts` add and export: `stockLabel(stock)` (FR5, with a named
low-stock threshold constant); `renderDuckPage(duck)` (full HTML document —
name, category, `formatPrice` price, tagline, long description,
`personalityTraits` as a `<ul>`, stock label, and a link back to `/`; every
field HTML-escaped); and `renderNotFoundPage()` (friendly "duck not found"
document with a link to `/`, no echoed id). Modify `renderCatalogPage` so each
duck name links to `/ducks/${escapeHtml(encodeURIComponent(duck.id))}`,
leaving empty-state and ordering behavior intact. Extend `src/render.test.ts`
accordingly.

**Acceptance check:**
- `npx vitest run src/render.test.ts` passes, with: `stockLabel` cases
  `0→"Sold out"`, `1→"Only 1 left"`, `2→"Only 2 left"`, `3→"Only 3 left"`,
  `4→"In stock"`, `10→"In stock"`; `renderDuckPage` contains name, category,
  `€`-formatted price, tagline, long description, each trait, and the stock
  label; `<script>` in `longDescription` or a trait renders escaped;
  `renderNotFoundPage` contains the message and a `/` link; every catalog
  entry links to `/ducks/<id>`, and an id needing encoding (space or `&`) is
  URL-encoded and attribute-safe.
- Pre-existing render tests still pass.

---

## Task 4 — Server: detail route + HTML 404

**Depends on:** Task 3 (and, transitively, Task 2)

In `src/server.ts`, build an `id → Duck` `Map` once inside `createServer`
(O(1) lookup, no per-request I/O). After the existing non-GET → `405` guard,
route: `GET /` → catalog page (now with links); `GET /ducks/<id>` →
`decodeURIComponent` the id segment and look up the map, returning
`200 text/html` `renderDuckPage(duck)` on a hit and `404 text/html`
`renderNotFoundPage()` on a miss (unknown/empty id, trailing slash, malformed
encoding); any other path → `404 text/html` `renderNotFoundPage()`. Update
`src/server.test.ts`, including replacing the old plain-text 404 assertion
with the HTML not-found body.

**Acceptance check:**
- `npx vitest run src/server.test.ts` passes, with: `GET /ducks/<known-id>`
  → 200 + `text/html` + that duck's fields; fixtures with `stock` `0` and `2`
  show "Sold out" / "Only 2 left"; `GET /ducks/does-not-exist` → 404 + HTML
  not-found body; `GET /ducks/` → 404 not-found body; `GET /` body links to
  `/ducks/<id>` for a fixture duck; `POST /ducks/<known-id>` → 405.
- `npx tsc --noEmit` exits 0.

---

## Task 5 — Final verification against the spec

**Depends on:** Task 4

No new functionality. Walk all 9 acceptance criteria in
`specs/duck-detail/spec.md` against the implementation; start the app and
click catalog → detail, hit a bad id, and `curl` a detail page for NFR4
readability; confirm no runtime dependencies were added to `package.json`.
Fix any gaps found (each fix still satisfying earlier tasks' checks).

**Acceptance check:**
- `npm test` passes (full suite).
- `npx tsc --noEmit` exits 0.
- Every acceptance criterion in the spec is demonstrably met (criteria 1–4,
  7, 8 by the test suite; criterion 5 by the real-seed test; criterion 6 by
  the existing child-process fail-fast test in `src/main.test.ts`, which
  needs no change; manual `curl` of `/` and `/ducks/<id>` recorded in the
  commit message).

---

## Dependency graph

```
1 ── 2 ── 3 ── 4 ── 5
```

The chain is linear: the seed (1) must precede the validation that requires
its fields (2); render (3) needs the extended `Duck` type; the server (4)
routes to the render functions; and (5) verifies the whole. `main.ts` is
unchanged throughout.
