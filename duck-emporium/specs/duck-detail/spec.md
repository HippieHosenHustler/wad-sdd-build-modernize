# Spec: View a duck's detail page

**Story:** `duck-detail` (../user-stories/02-duck-detail.md)
**Depends on:** `browse-catalog`
**Status:** Draft — awaiting approval

## Problem

The catalog page (browse-catalog) shows only a name, category, price and
one-line tagline per duck. A customer who is interested in a specific duck
has nowhere to learn more — no backstory, no personality, no sense of
whether it is even in stock. This story adds a per-duck detail page,
reachable from the catalog, that presents the full record so a customer can
decide to buy.

## Users

- **Quincy Quacker (customer):** an anonymous visitor who clicks through
  from the catalog (or opens a detail URL directly) to read everything about
  one duck before buying. Read-only, no account.
- **Workshop developer (secondary):** maintains the seed data and relies on
  loud, fail-fast errors when a duck record is incomplete or malformed.

## Scope

### In scope

- A new route `GET /ducks/<id>` that returns a server-rendered, text-only
  HTML detail page for the duck with that `id`.
- Displaying the full duck record: name, category, formatted EUR price,
  tagline, long description, personality traits, and a derived stock-level
  label.
- Extending the duck data model (and fail-fast seed validation) with three
  new **required** fields: `longDescription`, `personalityTraits`, `stock`.
- Updating the seed file so all existing ducks carry the new fields.
- A friendly HTML "duck not found" page (HTTP 404) for unknown or malformed
  IDs.
- Linking each duck on the catalog page (`GET /`) to its detail page by
  `id`.

### Out of scope

- Customer reviews (explicitly out per the story).
- "Related ducks" / suggestions (explicitly out per the story).
- A JSON API for duck records — this story is HTML/UI only.
- Editing stock levels or any write path (stock is read-only seed data).
- Add-to-cart / purchase actions (later stories); the page informs, it does
  not transact.
- Images, CSS frameworks, or client-side JavaScript — text-only, consistent
  with browse-catalog.
- Real payments (mocked project-wide; not touched here).

## Functional requirements

**FR1 — Detail route.**
`GET /ducks/<id>` responds `200 OK` with `Content-Type: text/html` and an
HTML page for the duck whose `id` matches `<id>` exactly (case-sensitive).

**FR2 — Detail page contents.**
The page displays, at minimum, the duck's **name**, **category**,
formatted **price**, **tagline**, **long description**, **personality
traits**, and **stock-level label** (see FR5). Price uses the same EUR
comma-decimal formatting as browse-catalog (`priceCents: 1299` → `€12,99`).

**FR3 — Extended data model.**
Each duck record gains three required fields in addition to the
browse-catalog fields (`id`, `name`, `category`, `priceCents`, `tagline`):
- `longDescription` — non-empty string.
- `personalityTraits` — a JSON array of one or more non-empty strings.
- `stock` — a non-negative integer.

**FR4 — Personality traits rendering.**
`personalityTraits` is rendered as a readable list of the trait strings
(e.g. an HTML list), in the order given in the seed file.

**FR5 — Stock-level label (derived).**
The stock-level label is derived from the integer `stock` field:
- `stock === 0` → **"Sold out"**.
- `1 ≤ stock ≤ 3` → **"Only N left"**, where `N` is the exact `stock` value
  (e.g. `stock: 2` → "Only 2 left").
- `stock > 3` → **"In stock"** (no exact count shown).

**FR6 — Unknown ID.**
If no duck matches `<id>`, the server responds `404 Not Found` with
`Content-Type: text/html` and a friendly "duck not found" page (not a blank
page and not a stack trace). Any request under `/ducks/` that does not
resolve to a known duck — including an empty or trailing-slash id such as
`/ducks/` or `/ducks/nope` — yields this 404 page.

**FR7 — Catalog links to detail pages.**
On the catalog page (`GET /`), each duck entry links to its detail page at
`/ducks/<id>`. The `id` in the link is URL-safe/escaped. This is the only
change to the browse-catalog page.

**FR8 — Fail fast on bad seed data.**
Seed validation is extended so that a missing/empty `longDescription`, a
missing/empty/non-array/empty-array `personalityTraits`, a non-string trait,
or a missing/negative/non-integer `stock` causes the server to refuse to
start and exit non-zero, with an error naming the seed file and the specific
duck and problem. The existing browse-catalog validations remain in force.

**FR9 — Method handling.**
Non-`GET` methods on a detail route respond `405 Method Not Allowed`,
consistent with the existing server behavior.

## Non-functional requirements

**NFR1 — Stack conventions.** TypeScript with ES modules on Node 20+, using
`node:`-prefixed built-ins. No web framework; `node:http` suffices.

**NFR2 — Testability.** Duck lookup by id, stock-label derivation, and
detail-page / not-found rendering are unit-testable without a running
server. Tests live next to source as `*.test.ts` and run with `vitest`.

**NFR3 — Output safety.** All duck fields — including `longDescription` and
each personality trait — are HTML-escaped when rendered, and the `id` is
escaped where it appears in links, so seed content containing markup cannot
break or inject into a page.

**NFR4 — Simplicity.** Text-only HTML; no client-side JavaScript, no CSS
framework, no database. Pages must be readable in a browser and in `curl`
output.

**NFR5 — Lookup performance.** Duck lookup by id is O(1)/near-constant for a
small catalog; no external calls or per-request file reads (catalog is
loaded once at startup, as today).

## Acceptance criteria

1. Requesting `GET /ducks/classic-yellow` returns `200 OK` with an HTML page
   showing that duck's name, category, `€9,99` price, tagline, long
   description, personality traits, and a stock-level label.
2. A duck with `stock: 0` shows "Sold out"; `stock: 2` shows "Only 2 left";
   `stock: 10` shows "In stock". A duck with `stock: 3` shows "Only 3 left"
   and `stock: 4` shows "In stock" (threshold boundary).
3. `GET /ducks/does-not-exist` returns `404 Not Found` with a friendly HTML
   "duck not found" page; `GET /ducks/` also returns the 404 page.
4. Each duck on `GET /` links to `/ducks/<id>`, and following that link
   reaches the correct detail page.
5. The seed file's ducks all carry non-empty `longDescription`, a non-empty
   `personalityTraits` array, and a non-negative integer `stock`; the app
   starts successfully and every detail page renders.
6. Removing/breaking any new required field for a duck (empty
   `longDescription`, empty or non-array `personalityTraits`, negative or
   non-integer `stock`) makes the server exit non-zero at startup with an
   error naming the seed file and the offending duck and field.
7. A duck whose `longDescription` or a personality trait contains `<script>`
   renders it as literal text (HTML-escaped), not as markup.
8. A non-`GET` request to `/ducks/classic-yellow` returns `405`.
9. All of the above are covered by `vitest` tests that pass.

## Open questions

- **Trailing-slash / redirect nicety:** This spec treats `/ducks/`,
  `/ducks/<id>/`, and unknown ids uniformly as 404. Whether to normalize a
  trailing slash (e.g. `/ducks/classic-yellow/`) to the canonical URL via
  redirect is left to the plan; a 404 is acceptable for MVP.
- **Category as link:** Whether the category shown on the detail page links
  to a filtered catalog view is out of scope here and depends on
  search-and-filter (story 5).
- **Traits presentation:** Rendered as a list of strings; exact markup
  (`<ul>` vs inline comma-separated) is a plan/rendering detail, not a
  requirement.
