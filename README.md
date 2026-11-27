[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01?ref=41fw6r6c)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/hajilok/black-friday-deal-finder-01/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?ref=41fw6r6c)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/hajilok/black-friday-deal-finder-01/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?ref=41fw6r6c)

# FloorCheck — Black Friday 2026 Verified Deal Finder

An entry for the [make.fun Black Friday deal finder bounty](https://make.fun/r/41fw6r6c) (`black-friday-deal-finder-01`).

**FloorCheck** is a zero-dependency static web app under `app/` that helps shoppers separate real Black Friday & Cyber Monday 2026 price lows from routine discounts and inflated list prices:

- **Live-checked Nov 27, 2026 deals** across Audio, Laptops & Tech, TVs, Gaming, Smart Home, Kitchen, Home & Vacuums, and Gifts — each carrying sale price, usual price, verified discount math, check timestamp (UTC), cited source, promo codes/conditions, and direct store links.
- **Honest Deal Verdicts** (`All-Time Low`, `Strong Drop`, `Routine Sale`, `Inflated MSRP`) backed by price-history evidence so shoppers avoid fake markdown traps.
- **Cross-Store Price Comparisons** showing identical flagship products side by side across major retailers (Amazon, Best Buy, Walmart, Target, and brand stores) with best-price highlights.
- **Instant Client-Side Search, Multi-Facet Filtering & Sorting** (category, retailer, minimum discount, verdict tier, best value / biggest savings / lowest price) with full responsive desktop and phone layouts and zero external runtime network requests.

## Run Locally

```bash
# Serve app/ locally on http://localhost:8080
node serve.ts

# Build the submission output directory and dossier.json
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
