[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01?ref=41fw6r6c)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/hajilok/black-friday-deal-finder-01/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?ref=41fw6r6c)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/hajilok/black-friday-deal-finder-01/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?ref=41fw6r6c)

# TagFloor — Black Friday 2026 Verified Price Floor Index

An entry for the [make.fun Black Friday deal finder bounty](https://make.fun/r/41fw6r6c) (`black-friday-deal-finder-01`).

**TagFloor** is a zero-dependency static web app under `app/` built to help Black Friday & Cyber Monday 2026 shoppers tell real price-floor lows apart from routine promotions and inflated MSRP traps:

- **61 Live-Verified Nov 27, 2026 Deals** across 8 categories (Audio, Laptops & Tablets, TVs & Monitors, Gaming, Smart Home & Wearables, Kitchen & Coffee, Home & Vacuums, Gifts & Fitness) — every deal displays product model, store, sale price, usual/list price, verified discount %, check timestamp (UTC), cited source, promo codes/conditions, and direct store links.
- **4-Tier Honest Price-Floor Verdicts (`All-Time Low`, `Strong Buy`, `Routine Sale`, `Inflated MSRP`)** with visual price-floor meters comparing today's price against both 90-day typical street price and historical lows.
- **42 Cross-Store Price Comparisons** comparing identical products across Amazon, Best Buy, Walmart, Target, Kohl's, Williams Sonoma, B&H, Dell, and direct brand stores — including net-price calculations for gift-card and cash-back perks.
- **Instant Multi-Facet Filtering & Sorting** (persistent desktop facet rail + compact phone controls for search, verdict, minimum discount, category, retailer, and cross-store-only toggle) with zero external runtime network requests and a `6,922`-byte (`~6.8 KiB`) gzipped 3-file first load.

## Run Locally

```bash
# Serve app/ locally on http://localhost:8080
node serve.ts

# Build the submission output directory and dossier.json
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
