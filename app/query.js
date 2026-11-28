// Multi-facet search, store-synchronized offer resolution, live counts, and monotonic sorting.

import { computeDiscountPct } from './scoring.js';

export function createInitialFilters() {
  return {
    query: '',
    verdicts: new Set(),
    minDiscount: 0,
    category: 'all',
    store: 'all',
    compareOnly: false,
    promoOnly: false,
    savedOnly: false,
    sort: 'score',
  };
}

export function resolveDisplayOffer(deal, storeFilter) {
  if (!storeFilter || storeFilter === 'all') {
    return { store: deal.store, price: deal.price, listPct: deal.listPct, url: deal.url, offer: deal.primaryOffer };
  }
  const matched = storeFilter === 'other'
    ? deal.sortedOffers.find((o) => !MAJOR_RETAILERS.includes(o.store))
    : deal.sortedOffers.find((o) => o.store === storeFilter);
  if (!matched) {
    return { store: deal.store, price: deal.price, listPct: deal.listPct, url: deal.url, offer: deal.primaryOffer };
  }
  return {
    store: matched.store,
    price: matched.price,
    listPct: computeDiscountPct(matched.price, deal.wasPrice),
    url: matched.url,
    offer: matched,
  };
}

export function matchesStoreFilter(deal, storeFilter) {
  if (storeFilter === 'all') return true;
  if (storeFilter === 'other') return deal.allStores.some((s) => !MAJOR_RETAILERS.includes(s));
  return deal.allStores.includes(storeFilter);
}

export function matchesDealFilters(deal, state, savedIds, skipFacet = '') {
  if (skipFacet !== 'query' && state.query.trim()) {
    if (!deal.searchBlob.includes(state.query.trim().toLowerCase())) return false;
  }
  if (skipFacet !== 'verdict' && state.verdicts.size > 0 && !state.verdicts.has(deal.verdict)) return false;
  if (skipFacet !== 'category' && state.category !== 'all' && deal.category !== state.category) return false;
  if (skipFacet !== 'store' && !matchesStoreFilter(deal, state.store)) return false;
  if (skipFacet !== 'discount' && state.minDiscount > 0) {
    const active = resolveDisplayOffer(deal, state.store);
    if (active.listPct < state.minDiscount) return false;
  }
  if (skipFacet !== 'compare' && state.compareOnly && deal.storeCount < 2) return false;
  if (skipFacet !== 'promo' && state.promoOnly && !deal.promoCode) return false;
  if (skipFacet !== 'saved' && state.savedOnly && !savedIds.has(deal.id)) return false;
  return true;
}

export function computeFacetCounts(allDeals, state, categories, savedIds) {
  const verdicts = { all: 0, 'all-time-low': 0, 'strong-buy': 0, 'routine-sale': 0, 'inflated-msrp': 0 };
  const catCounts = { all: 0 };
  const stores = { all: 0, other: 0 };
  let compared = 0;
  let promo = 0;

  for (const cat of categories) catCounts[cat] = 0;
  for (const r of MAJOR_RETAILERS) stores[r] = 0;

  for (const d of allDeals) {
    if (matchesDealFilters(d, state, savedIds, 'verdict')) {
      verdicts.all += 1;
      verdicts[d.verdict] = (verdicts[d.verdict] || 0) + 1;
    }
    if (matchesDealFilters(d, state, savedIds, 'category')) {
      catCounts.all += 1;
      catCounts[d.category] = (catCounts[d.category] || 0) + 1;
    }
    if (matchesDealFilters(d, state, savedIds, 'store')) {
      stores.all += 1;
      for (const r of MAJOR_RETAILERS) if (d.allStores.includes(r)) stores[r] += 1;
      if (d.allStores.some((s) => !MAJOR_RETAILERS.includes(s))) stores.other += 1;
    }
    if (matchesDealFilters(d, state, savedIds, 'compare') && d.storeCount >= 2) compared += 1;
    if (matchesDealFilters(d, state, savedIds, 'promo') && d.promoCode) promo += 1;
  }
  return { verdicts, categories: catCounts, stores, compared, promo };
}

export function filterAndSortDeals(allDeals, state, savedIds) {
  const list = allDeals.filter((d) => matchesDealFilters(d, state, savedIds));

  if (state.sort === 'warnings') {
    return list.sort((a, b) => {
      const ra = a.verdict === 'inflated-msrp' ? 0 : a.verdict === 'routine-sale' ? 1 : 2;
      const rb = b.verdict === 'inflated-msrp' ? 0 : b.verdict === 'routine-sale' ? 1 : 2;
      if (ra !== rb) return ra - rb;
      if (ra === 1 && Boolean(b.promoCode) !== Boolean(a.promoCode)) return b.promoCode ? 1 : -1;
      return a.floorScore - b.floorScore;
    });
  }

  list.sort((a, b) => {
    if (state.sort === 'discount') return b.listPct - a.listPct || b.floorScore - a.floorScore;
    if (state.sort === 'savings') return b.savingsVsList - a.savingsVsList || b.floorScore - a.floorScore;
    if (state.sort === 'price-asc') return a.price - b.price || b.floorScore - a.floorScore;
    if (state.sort === 'newest') return b.checkedAt.localeCompare(a.checkedAt) || b.floorScore - a.floorScore;
    return b.floorScore - a.floorScore || b.storeCount - a.storeCount || a.price - b.price;
  });

  if (state.sort === 'score' && state.category === 'all' && !state.query.trim() && state.verdicts.size === 0 && !state.savedOnly && list.length > 6) {
    const lead = [];
    const rest = [];
    const seen = new Set();
    for (const deal of list) {
      if (lead.length < 6 && !seen.has(deal.category)) {
        lead.push(deal);
        seen.add(deal.category);
      } else {
        rest.push(deal);
      }
    }
    return [...lead, ...rest];
  }
  return list;
}

export const MAJOR_RETAILERS = ['Amazon', 'Best Buy', 'Walmart', 'Target'];
export const DISCOUNT_STEPS = [0, 20, 30, 40, 50];
export const VERDICT_ORDER = ['all-time-low', 'strong-buy', 'routine-sale', 'inflated-msrp'];
