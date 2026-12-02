# Teletext Reborn

**Kiroween 2026 — category: Resurrection**

Teletext died, but low-bandwidth Indonesia did not. Teletext Reborn revives 1980s
teletext as a tiny installable web service: type a three-digit page number and get
earthquake alerts, weather, prayer times, exchange rates and news on a retro
block-graphics screen that loads in under 20 KB and works on a weak 2G signal.

## Pages

| Page | Content | Source |
|---|---|---|
| 100 | Index | — |
| 110 | Latest earthquake (flashes red on M5+ or felt) | [BMKG](https://data.bmkg.go.id/) |
| 120–129 | Felt earthquakes, list + details | BMKG |
| 130 | Weather, 8 major cities | [Open-Meteo](https://open-meteo.com/) (CC BY 4.0) |
| 200–208 | News index + summaries | [ANTARA News RSS](https://www.antaranews.com/rss/terkini.xml) (headlines belong to ANTARA) |
| 300 | Exchange rates vs IDR | [open.er-api.com](https://www.exchangerate-api.com/) (free tier) |
| 400–408 | Prayer times per city | [MyQuran](https://api.myquran.com/) (Kemenag schedule) |
| 800 | About + page-size comparison | — |

Navigation: type 3 digits · Fastext red/green/yellow/blue buttons · broadcast
carousel mode (▶) rotates pages like real teletext · big-text mode (A+) ·
scanline toggle (▤). Installable PWA: the last pages stay readable offline,
stale data is labeled **DATA LAMA**.

Not an official warning service. For official earthquake and tsunami
information always see BMKG.

## Architecture

- **Front end** (`public/`): vanilla JS, no framework, no build step. 40×25
  teletext grid, 8-color palette, mosaic block glyphs, double-height rows.
- **API** (`src/api.js`): one shared handler module. Runs on Cloudflare Pages
  Functions (`functions/api/*`, free tier, cached 60–3600 s) and on the local
  dev server (`server.mjs`). Every upstream is free and keyless; there are no
  secrets in this repo.
- **Offline** (`public/sw.js`): service worker, shell cache-first, API
  network-first with cache fallback.
- **MCP server** (`mcp/teletext-pages.js`): custom stdio MCP server with
  `get_page(number)`, `list_pages()`, `validate_page(number)` — used by Kiro
  to check page size (<20 KB) and grid shape while building.

## Run locally

```sh
node server.mjs        # http://localhost:8788
```

## Deploy (Cloudflare Pages, free)

```sh
npx wrangler pages deploy public --project-name teletext-reborn
# Functions in functions/ are picked up automatically.
```

## Built with Kiro

This project was driven end to end with Kiro: specs for the renderer, each
data source and the PWA (`.kiro/specs/`), steering files for palette, data
attribution and page tone (`.kiro/steering/`), agent hooks that re-validate
grid shape and page weight on save (`.kiro/hooks/`), and the custom MCP server
above (`.kiro/settings/mcp.json`). The full write-up with decisions and time
log is in [docs/kiro-usage.md](docs/kiro-usage.md).

## License

MIT — see [LICENSE](LICENSE).
