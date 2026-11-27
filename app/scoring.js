// Pure pricing math, honest verdict tiers, calibrated floor scores, and price-gauge metrics.

export const VERDICT_META = {
  'all-time-low': {
    label: 'All-Time Low',
    badge: 'ALL-TIME LOW',
    scoreTag: 'FLOOR',
    tone: 'atl',
    rank: 4,
    summary: 'Verified lowest price ever or new post-hike record low',
  },
  'strong-buy': {
    label: 'Strong Buy',
    badge: 'STRONG BUY',
    scoreTag: 'SOLID',
    tone: 'strong',
    rank: 3,
    summary: 'Deep genuine discount meaningfully below typical 90-day street price',
  },
  'routine-sale': {
    label: 'Routine Sale',
    badge: 'ROUTINE SALE',
    scoreTag: 'AVG',
    tone: 'routine',
    rank: 2,
    summary: 'Repeats regularly throughout the year — zero Black Friday urgency',
  },
  'inflated-msrp': {
    label: 'Inflated MSRP',
    badge: 'INFLATED MSRP',
    scoreTag: 'TRAP',
    tone: 'inflated',
    rank: 1,
    summary: 'Discount advertised off an artificial or shortage-inflated list price',
  },
};

export function computeDiscountPct(price, wasPrice) {
  if (!Number.isFinite(price) || !Number.isFinite(wasPrice) || wasPrice <= 0) return 0;
  return Math.max(0, Math.round(((wasPrice - price) / wasPrice) * 100));
}

export function formatMoney(amount) {
  const rounded = Math.round((Number(amount) || 0) * 100) / 100;
  return Number.isInteger(rounded)
    ? `$${rounded.toLocaleString('en-US')}`
    : `$${rounded.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatCheckedUtc(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  const month = date.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
  const day = date.getUTCDate();
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const mm = String(date.getUTCMinutes()).padStart(2, '0');
  return `${month} ${day}, ${hh}:${mm} UTC`;
}

export function computeFloorScore(deal, bestNet, listPct, streetPct) {
  const storeCount = deal.offers ? deal.offers.length : 0;
  const storeBreadth = storeCount >= 4 ? 4 : storeCount === 3 ? 2.5 : storeCount === 2 ? 1.5 : 0;
  const perkBonus = bestNet < deal.price - 15 ? 4 : bestNet < deal.price - 1 ? 1.5 : 0;
  const dollarBonus = Math.min(7, Math.round(Math.log10(Math.max(10, deal.wasPrice - bestNet)) * 2.2));

  if (deal.verdict === 'inflated-msrp') {
    const aboveLowRatio = deal.allTimeLow > 0 ? Math.max(0, (deal.price - deal.allTimeLow) / deal.allTimeLow) : 0;
    return Math.max(12, Math.min(29, Math.round(29 - Math.min(17, aboveLowRatio * 10))));
  }
  if (deal.verdict === 'routine-sale') {
    return Math.max(38, Math.min(54, Math.round(39 + streetPct * 0.45)));
  }
  if (deal.verdict === 'strong-buy') {
    return Math.max(72, Math.min(84, Math.round(69 + streetPct * 0.24 + listPct * 0.08 + storeBreadth)));
  }
  const atlRaw = 73 + streetPct * 0.22 + listPct * 0.14 + storeBreadth + perkBonus + dollarBonus;
  return Math.max(85, Math.min(98, Math.round(atlRaw)));
}

export function enrichDealRecord(raw) {
  const offers = Array.isArray(raw.offers) && raw.offers.length > 0
    ? raw.offers.map((o) => ({
        ...o,
        netPrice: typeof o.effectivePrice === 'number' ? o.effectivePrice : o.price,
        hasPerk: typeof o.effectivePrice === 'number' && o.effectivePrice < o.price - 0.01,
      }))
    : [{ store: raw.store, price: raw.price, netPrice: raw.price, hasPerk: false, note: raw.condition, url: raw.url }];

  const sortedOffers = [...offers].sort((a, b) => a.netPrice - b.netPrice || a.price - b.price);
  const bestOffer = sortedOffers[0];
  const primaryOffer = offers.find((o) => o.store === raw.store) || offers[0];
  const listPct = computeDiscountPct(raw.price, raw.wasPrice);
  const savingsVsList = Math.max(0, Number((raw.wasPrice - raw.price).toFixed(2)));
  const cashVsStreet = Number((raw.typicalPrice - raw.price).toFixed(2));
  const netVsStreet = Number((raw.typicalPrice - bestOffer.netPrice).toFixed(2));
  const streetPct = raw.typicalPrice > bestOffer.netPrice
    ? Math.round(((raw.typicalPrice - bestOffer.netPrice) / raw.typicalPrice) * 100)
    : 0;

  const gaugeMin = Math.min(raw.allTimeLow, raw.price, bestOffer.netPrice);
  const gaugeMax = Math.max(raw.wasPrice, raw.typicalPrice, raw.price);
  const span = Math.max(1, gaugeMax - gaugeMin);
  const activePrice = primaryOffer.hasPerk ? primaryOffer.netPrice : raw.price;
  const cashPosPct = Math.max(0, Math.min(100, Math.round(((activePrice - gaugeMin) / span) * 100)));
  const typPosPct = Math.max(4, Math.min(96, Math.round(((raw.typicalPrice - gaugeMin) / span) * 100)));
  const allStores = [...new Set([raw.store, ...offers.map((o) => o.store)])];

  return {
    ...raw,
    meta: VERDICT_META[raw.verdict] || VERDICT_META['routine-sale'],
    sortedOffers,
    bestOffer,
    primaryOffer,
    storeCount: raw.offers ? raw.offers.length : 0,
    allStores,
    listPct,
    savingsVsList,
    cashVsStreet,
    netVsStreet,
    streetPct,
    cashPosPct,
    typPosPct,
    floorScore: computeFloorScore(raw, bestOffer.netPrice, listPct, streetPct),
    checkedLabel: formatCheckedUtc(raw.checkedAt),
    searchBlob: [
      raw.title,
      raw.model,
      raw.store,
      raw.category,
      raw.evidence,
      raw.source,
      raw.promoCode,
      raw.condition,
      ...allStores,
    ].join(' ').toLowerCase(),
  };
}
