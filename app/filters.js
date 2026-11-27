// Multi-facet search, filtering, sorting, and live count aggregation for FloorCheck.

import { computeDealScore, computeDiscountPct, computeSavingsUsd } from './verdict.js';

export const DEFAULT_FILTERS = {
  query: '',
  category: 'all',
  store: 'all',
  minDiscount: 0,
  verdict: 'all',
  compareOnly: false,
  sort: 'score',
};

export function matchesStore(deal, storeFilter) {
  if (storeFilter === 'all') return true;
  if (deal.store === storeFilter) return true;
  return Array.isArray(deal.offers) && deal.offers.some((o) => o.store === storeFilter);
}

export function filterDeals(deals, state) {
  const q = state.query.trim().toLowerCase();
  return deals.filter((deal) => {
    if (state.category !== 'all' && deal.category !== state.category) return false;
    if (!matchesStore(deal, state.store)) return false;
    if (state.minDiscount > 0 && computeDiscountPct(deal.price, deal.wasPrice) < state.minDiscount) return false;
    if (state.verdict === 'warnings') {
      if (deal.verdict !== 'routine-sale' && deal.verdict !== 'inflated-msrp') return false;
    } else if (state.verdict !== 'all' && deal.verdict !== state.verdict) {
      return false;
    }
    if (state.compareOnly && (!deal.offers || deal.offers.length < 2)) return false;

    if (q) {
      const hay = [
        deal.title,
        deal.model,
        deal.store,
        deal.category,
        deal.evidence,
        deal.source,
        deal.promoCode,
        ...(deal.offers || []).map((o) => o.store),
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function sortDeals(deals, sortBy, verdictFilter = 'all') {
  const list = [...deals];
  if (verdictFilter === 'warnings' && sortBy === 'score') {
    list.sort((a, b) => computeDealScore(a) - computeDealScore(b));
    return list;
  }
  list.sort((a, b) => {
    if (sortBy === 'discount') {
      return computeDiscountPct(b.price, b.wasPrice) - computeDiscountPct(a.price, a.wasPrice)
        || computeDealScore(b) - computeDealScore(a);
    }
    if (sortBy === 'savings') {
      return computeSavingsUsd(b.price, b.wasPrice) - computeSavingsUsd(a.price, a.wasPrice);
    }
    if (sortBy === 'price-asc') {
      return a.price - b.price;
    }
    if (sortBy === 'compare') {
      const ca = a.offers ? a.offers.length : 0;
      const cb = b.offers ? b.offers.length : 0;
      return cb - ca || computeDealScore(b) - computeDealScore(a);
    }
    return computeDealScore(b) - computeDealScore(a)
      || (b.offers?.length || 0) - (a.offers?.length || 0)
      || computeSavingsUsd(b.price, b.wasPrice) - computeSavingsUsd(a.price, a.wasPrice);
  });

  // For default unfiltered Best Deal Score view, ensure diverse top categories above the fold.
  if (sortBy === 'score' && verdictFilter === 'all' && list.length > 6) {
    const picked = [];
    const seenCat = new Set();
    const rest = [];
    for (const d of list) {
      if (picked.length < 6 && !seenCat.has(d.category) && computeDealScore(d) >= 86) {
        picked.push(d);
        seenCat.add(d.category);
      } else {
        rest.push(d);
      }
    }
    return [...picked, ...rest];
  }
  return list;
}

export function collectFacetCounts(deals) {
  const categories = new Map();
  const stores = new Map();
  const verdicts = {
    all: deals.length,
    'all-time-low': 0,
    'strong-buy': 0,
    'routine-sale': 0,
    'inflated-msrp': 0,
    warnings: 0,
    compared: 0,
  };

  for (const deal of deals) {
    categories.set(deal.category, (categories.get(deal.category) || 0) + 1);
    const seenStores = new Set([deal.store]);
    if (Array.isArray(deal.offers)) {
      for (const offer of deal.offers) seenStores.add(offer.store);
      if (deal.offers.length >= 2) verdicts.compared += 1;
    }
    for (const s of seenStores) stores.set(s, (stores.get(s) || 0) + 1);
    if (deal.verdict in verdicts) verdicts[deal.verdict] += 1;
    if (deal.verdict === 'routine-sale' || deal.verdict === 'inflated-msrp') verdicts.warnings += 1;
  }

  return {
    categories: [...categories.entries()].sort((a, b) => b[1] - a[1]),
    stores: [...stores.entries()].sort((a, b) => b[1] - a[1]),
    verdicts,
  };
}

export function describeActiveFilters(state) {
  const chips = [];
  if (state.query.trim()) chips.push({ key: 'query', label: `Search: "${state.query.trim()}"` });
  if (state.category !== 'all') chips.push({ key: 'category', label: `Category: ${state.category}` });
  if (state.store !== 'all') chips.push({ key: 'store', label: `Store: ${state.store}` });
  if (state.minDiscount > 0) chips.push({ key: 'minDiscount', label: `${state.minDiscount}%+ off` });
  if (state.verdict !== 'all') {
    const map = {
      'all-time-low': 'All-Time Lows',
      'strong-buy': 'Strong Buys',
      'routine-sale': 'Routine Sales',
      'inflated-msrp': 'Inflated MSRP',
      warnings: 'Routine & Inflated Warnings',
    };
    chips.push({ key: 'verdict', label: `Verdict: ${map[state.verdict] || state.verdict}` });
  }
  if (state.compareOnly) chips.push({ key: 'compareOnly', label: 'Cross-Store Only' });
  return chips;
}
