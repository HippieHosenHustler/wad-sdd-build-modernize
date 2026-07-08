# Spec: Browse the duck catalog

**Story:** `browse-catalog` (../user-stories/01-browse-catalog.md)
**Status:** Draft — awaiting approval

## Problem

The Rubber Duck Emporium has no storefront. Visitors have no way to see which
ducks exist, what they cost, or what categories are on offer. The first
customer-facing capability is a home page that lists the full catalog so a
visitor can browse before deciding to buy.

## Users

- **Quincy Quacker (customer):** a visitor who opens the home page in a
  browser to survey the available ducks. No account, no login — anonymous
  read-only access.
- **Workshop developer (secondary):** maintains the seed data and needs
  loud, clear errors when the catalog data is broken.

## Scope

### In scope

- A Node HTTP server whose home page (`GET /`) returns a server-rendered,
  text-only HTML page listing all ducks in the catalog.
- Catalog data stored in a JSON seed file in the repository, read by the
  server.
- Seed data: at least 10 ducks across at least 3 categories.
- An explicit empty-state message when the catalog is valid but contains
  zero ducks.
- Fail-fast startup validation of the seed file.

### Out of scope

- Pagination (catalog is small).
- Images — text-only presentation.
- Sorting or filtering controls (story 5).
- Any other routes or pages (duck detail, cart, checkout — later stories).
- Persistence beyond the read-only seed file (no writes, no admin UI).
- CSS/styling beyond minimal readable markup.
- Real payments (payments are mocked project-wide; not touched here at all).

## Functional requirements

**FR1 — Home page lists all ducks.**
`GET /` responds `200 OK` with `Content-Type: text/html` and an HTML page
containing one entry per duck in the catalog.

**FR2 — Duck entry contents.**
Each entry displays at minimum: the duck's **name**, **category**,
**price**, and **one-line tagline**.

**FR3 — Data source.**
The catalog is read from a JSON seed file checked into the repository.
Each duck record has at least: `id` (unique string), `name`, `category`,
`priceCents` (non-negative integer), `tagline`.

**FR4 — Seed data.**
The seed file ships with at least 10 ducks spanning at least 3 distinct
categories.

**FR5 — Ordering.**
Ducks are rendered in the order they appear in the seed file. No sorting is
applied by the server.

**FR6 — Price display.**
Prices are stored as integer euro cents and displayed in EUR using
comma-decimal formatting, e.g. `priceCents: 1299` renders as `€12,99`.

**FR7 — Empty state.**
If the seed file is valid JSON containing an empty duck list, `GET /` still
responds `200 OK` with an explicit empty-state message (e.g. "The pond is
empty — no ducks in stock."), never a blank page.

**FR8 — Fail fast on bad seed data.**
If the seed file is missing, is not valid JSON, or contains records that
violate FR3 (missing fields, duplicate `id`s, negative or non-integer
`priceCents`), the server refuses to start and exits non-zero with an error
message naming the file and the specific problem. It does not silently fall
back to an empty catalog.

## Non-functional requirements

**NFR1 — Stack conventions.** TypeScript with ES modules on Node 20+, using
`node:`-prefixed built-ins. No web framework is required; `node:http`
suffices.

**NFR2 — Testability.** Catalog loading/validation and HTML rendering are
testable without a running server. Tests live next to source as `*.test.ts`
and run with `vitest`.

**NFR3 — Output safety.** Duck fields are HTML-escaped when rendered, so
seed data containing markup characters cannot break or inject into the page.

**NFR4 — Simplicity.** Text-only HTML; no client-side JavaScript, no CSS
framework, no database. The page should be readable in a browser and in
`curl` output.

## Acceptance criteria

1. Starting the server and requesting `GET /` returns `200 OK` with an HTML
   page listing every duck from the seed file.
2. Each listed duck shows name, category, formatted EUR price, and tagline.
3. The seed file contains ≥ 10 ducks in ≥ 3 categories, and all of them
   appear on the page in seed-file order.
4. A duck with `priceCents: 1299` is displayed as `€12,99`.
5. With a valid seed file containing an empty list, `GET /` returns `200 OK`
   and shows the empty-state message; the page is not blank.
6. With a missing or malformed seed file (invalid JSON, missing required
   field, duplicate `id`, negative price), the server exits non-zero at
   startup with an error message that names the seed file and describes the
   problem.
7. A duck whose name or tagline contains `<script>` renders as literal text
   on the page (HTML-escaped), not as markup.
8. All of the above are covered by `vitest` tests that pass.

## Open questions

- **Port/config:** Which port the server listens on (and whether it is
  configurable via `PORT`) is left to the technical plan.
- **`id` usage:** `id` is required in the data model for stability in later
  stories (detail pages, cart), but this story does not display it. If the
  team prefers a strictly minimal model, `id` could be dropped here and
  introduced in the story that first needs it.
- **Locale details:** Prices use `€` with comma decimals (`€12,99`).
  Thousands separators (e.g. `€1.299,00`) are unspecified; seed prices are
  expected to stay under €1000, so the plan may ignore them.
