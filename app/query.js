// Pure multi-facet filtering, cross-filtered live counts, and monotonic sorting for TagFloor.

export const MAJOR_RETAILERS = ['Amazon', 'Best Buy', 'Walmart', 'Target'];
export const DISCOUNT_STEPS = [0, 20, 30, 40, 50];
export const VERDICT_ORDER = ['all-time-low', 'strong-buy', 'routine-sale', 'inflated-msrp'];

export function createInitialFilters() {
  return {
    query: '',
    verdicts: new Set(),
    minDiscount: 0,
    category: 'all',
    store: 'all',
    compareOnly: false,
    sort: 'score',
  };
}

export function matchesStoreFilter(deal, storeFilter) {
  if (storeFilter === 'all') return true;
  if (storeFilter === 'other') {
    return deal.allStores.some((s) => !MAJOR_RETAILERS.includes(s));
  }
  return deal.allStores.includes(storeFilter);
}

export function matchesDealFilters(deal, state, skipFacet = '') {
  if (skipFacet !== 'query' && state.query.trim()) {
    const needle = state.query.trim().toLowerCase();
    if (!deal.searchBlob.includes(needle)) return false;
  }
  if (skipFacet !== 'verdict' && state.verdicts.size > 0 && !state.verdicts.has(deal.verdict)) {
    return false;
  }
  if (skipFacet !== 'discount' && state.minDiscount > 0 && deal.listPct < state.minDiscount) {
    return false;
  }
  if (skipFacet !== 'category' && state.category !== 'all' && deal.category !== state.category) {
    return false;
  }
  if (skipFacet !== 'store' && !matchesStoreFilter(deal, state.store)) {
    return false;
  }
  if (skipFacet !== 'compare' && state.compareOnly && deal.storeCount < 2) {
    return false;
  }
  return true;
}

export function computeFacetCounts(allDeals, state, categories) {
  const verdictCounts = { all: 0, 'all-time-low': 0, 'strong-buy': 0, 'routine-sale': 0, 'inflated-msrp': 0 };
  const categoryCounts = { all: 0 };
  const storeCounts = { all: 0, other: 0 };
  let comparedCount = 0;

  for (const cat of categories) categoryCounts[cat] = 0;
  for (const r of MAJOR_RETAILERS) storeCounts[r] = 0;

  for (const d of allDeals) {
    if (matchesDealFilters(d, state, 'verdict')) {
      verdictCounts.all += 1;
      verdictCounts[d.verdict] = (verdictCounts[d.verdict] || 0) + 1;
    }
    if (matchesDealFilters(d, state, 'category')) {
      categoryCounts.all += 1;
      categoryCounts[d.category] = (categoryCounts[d.category] || 0) + 1;
    }
    if (matchesDealFilters(d, state, 'store')) {
      storeCounts.all += 1;
      for (const r of MAJOR_RETAILERS) {
        if (d.allStores.includes(r)) storeCounts[r] += 1;
      }
      if (d.allStores.some((s) => !MAJOR_RETAILERS.includes(s))) storeCounts.other += 1;
    }
    if (matchesDealFilters(d, state, 'compare') && d.storeCount >= 2) {
      comparedCount += 1;
    }
  }

  return { verdicts: verdictCounts, categories: categoryCounts, stores: storeCounts, compared: comparedCount };
}

export function filterAndSortDeals(allDeals, state) {
  const filtered = allDeals.filter((d) => matchesDealFilters(d, state));
  const list = [...filtered];

  if (state.sort === 'warnings') {
    // Put crimson Inflated MSRP traps first (lowest floor score), followed by Routine Sales (promo codes prioritized).
    list.sort((a, b) => {
      const aTrap = a.verdict === 'inflated-msrp' ? 0 : a.verdict === 'routine-sale' ? 1 : 2;
      const bTrap = b.verdict === 'inflated-msrp' ? 0 : b.verdict === 'routine-sale' ? 1 : 2;
      if (aTrap !== bTrap) return aTrap - bTrap;
      if (aTrap === 1 && Boolean(b.promoCode) !== Boolean(a.promoCode)) return b.promoCode ? 1 : -1;
      return a.floorScore - b.floorScore;
    });
    return list;
  }

  list.sort((a, b) => {
    if (state.sort === 'discount') {
      return b.listPct - a.listPct || b.floorScore - a.floorScore;
    }
    if (state.sort === 'savings') {
      return b.savingsVsList - a.savingsVsList || b.floorScore - a.floorScore;
    }
    if (state.sort === 'price-asc') {
      return a.price - b.price || b.floorScore - a.floorScore;
    }
    return b.floorScore - a.floorScore
      || b.storeCount - a.storeCount
      || b.savingsVsList - a.savingsVsList;
  });

  // On the unfiltered default board, showcase the highest-scoring deal from each distinct
  // category first (strictly preserving descending monotonic Floor Score order).
  if (state.sort === 'score' && state.category === 'all' && !state.query.trim() && state.verdicts.size === 0 && list.length > 6) {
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
