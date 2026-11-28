[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01?ref=41fw6r6c)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/hajilok/black-friday-deal-finder-01/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?ref=41fw6r6c)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/hajilok/black-friday-deal-finder-01/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?ref=41fw6r6c)

# TagFloor — Black Friday 2026 Verified Price Floor Index

An entry for the [make.fun Black Friday deal finder bounty](https://make.fun/r/41fw6r6c) (`black-friday-deal-finder-01`).

**TagFloor** is a zero-dependency static web app under `app/` built to help Black Friday & Cyber Monday 2026 shoppers separate true historical price lows from routine discounts and inflated MSRP traps:

- **110 Live-Verified Nov 27–28, 2026 Deals** across 8 categories (Audio, Laptops & Tablets, TVs & Monitors, Gaming, Smart Home & Wearables, Kitchen & Coffee, Home & Vacuums, Gifts & Fitness) — each with model/SKU, store, sale price, usual/list price, exact discount %, UTC check timestamp, cited source, shopper condition, 8 verified checkout promo codes (with 1-click copy), and direct store links. 40 deals are new Nov 28 adds, flagged `NEW · NOV 28` in the UI.
- **4-Tier Honest Price-Floor Verdicts (`All-Time Low`, `Strong Buy`, `Routine Sale`, `Inflated MSRP`)** with inline-SVG price sparklines, a cover Trap Watch alert strip, and a 4-point truthful SVG Price-History Benchmark Chart inside the Audit Drawer — opening the drawer reflows the page (desktop) so the filtered deal list, prices included, stays fully visible beside it.
- **55 Cross-Store Price Comparisons** comparing identical products across Amazon, Best Buy, Walmart, Target, Newegg, Woot, Kohl's, Williams Sonoma, B&H, Dell, and brand stores — including net-price spreads for gift cards and card perks.
- **Instant Multi-Facet Search, Filtering, Sorting & Watchlist** (persistent desktop facet rail + responsive mobile controls for search, verdict, minimum discount, category, retailer-synchronized rows, cross-store-only, promo-codes-only, and saved shortlist) with zero external runtime network requests and a **`4,171`-byte (`~4.1 KiB`) gzip-9 3-file first load**.

## Run Locally

```bash
# Serve app/ locally on http://localhost:8080
node serve.ts

# Build the submission output directory and dossier.json
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
