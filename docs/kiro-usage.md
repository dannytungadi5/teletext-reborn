# How Kiro built Teletext Reborn

Kiroween 2026 submission write-up. Category: Resurrection.

## Specs (`.kiro/specs/`)

Three specs drove the build:

1. **teletext-render** — the 40×25 grid, 8-color palette, mosaic glyphs,
   Fastext bar, broadcast carousel. Acceptance: `validate_page` passes for
   every data page and no row overflows 40 columns.
2. **data-sources** — one requirements file per upstream (BMKG, Open-Meteo,
   ANTARA RSS, er-api, MyQuran), all free and keyless, each with cache TTL and
   attribution rules.
3. **pwa-offline** — installable shell, stale-data labeling, last pages
   readable offline.

Each spec has requirements / design / tasks; tasks were checked off as the
code landed (see the `[x]` state in each `tasks.md`).

## Steering (`.kiro/steering/`)

- `teletext-style.md` — grid, palette, header/footer/Fastext layout, mosaic
  rules. Kept every page visually consistent without re-explaining the style
  in each prompt.
- `data-rules.md` — no keys in the repo, attribution on every page, "DATA
  LAMA" fallback, BMKG disclaimer, news headlines stay the publisher's.
- `page-tone.md` — one fact per row, semantic colors, no ads, no trackers.

## Agent hooks (`.kiro/hooks/`)

1. `validate-page-on-save` — on saving `app.js`/`api.js`, calls the MCP tool
   `validate_page` (page 110) so a page that grew over 20 KB fails loudly at
   edit time.
2. `check-grid-40x25` — on saving the renderer or CSS, the agent re-checks the
   40-column / 25-row invariant.
3. `sync-docs-on-spec` — when a spec changes, README and this file get synced.

## Custom MCP server (`mcp/teletext-pages.js`)

A dependency-free stdio MCP server exposing:

- `list_pages()` — the page map and sources.
- `get_page(number)` — raw upstream JSON for inspection.
- `validate_page(number)` — page known, upstream responding, payload < 20 KB,
  grid invariant note. Wired in `.kiro/settings/mcp.json`.

Kiro used `validate_page` while building each data page; pages that failed
(e.g. an early weather response with 24 cities) were trimmed until they
passed.

## Custom agent

"Page Editor": restricted to page builders in `public/app.js` plus running
`validate_page` after each edit. Kept layout experiments away from the API
layer.

## Time log

- Day 1: renderer spec, pages 100 + 110, size checks, hooks 1–2.
- Day 2: remaining sources, PWA, carousel, steering pass.
- Day 3: MCP server, custom agent, docs, slow-network test.

## Honest notes

- Kiro Web needs a paid plan; this build used the free IDE/CLI path.
- All upstreams are free and keyless; nothing in this repo is secret.
- Page-size claim (<20 KB) is the JSON payload plus a ~16 KB shell, verified
  by `validate_page` and DevTools transfer sizes.
