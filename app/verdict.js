// Pricing math, honest deal-quality scoring, and price-floor metrics for FloorCheck.

export const VERDICT_CONFIG = {
  'all-time-low': {
    label: 'All-Time Low',
    short: 'ALL-TIME LOW',
    rank: 4,
    tone: 'atl',
    summary: 'Verified lowest price ever or new post-hike record low',
  },
  'strong-buy': {
    label: 'Strong Buy',
    short: 'STRONG BUY',
    rank: 3,
    tone: 'strong',
    summary: 'Deep genuine drop well below 90-day street price',
  },
  'routine-sale': {
    label: 'Routine Sale',
    short: 'ROUTINE SALE',
    rank: 2,
    tone: 'routine',
    summary: 'Repeats regularly throughout the year — zero urgency',
  },
  'inflated-msrp': {
    label: 'Inflated MSRP',
    short: 'INFLATED MSRP',
    rank: 1,
    tone: 'inflated',
    summary: 'Discount measured off artificial or shortage-inflated list price',
  },
};

export function computeDiscountPct(price, wasPrice) {
  if (!Number.isFinite(price) || !Number.isFinite(wasPrice) || wasPrice <= 0) return 0;
  return Math.max(0, Math.round(((wasPrice - price) / wasPrice) * 100));
}

export function computeSavingsUsd(price, wasPrice) {
  return Math.max(0, Number((wasPrice - price).toFixed(2)));
}

export function getBestEffectivePrice(deal) {
  if (!deal.offers || deal.offers.length === 0) return deal.price;
  let best = deal.price;
  for (const offer of deal.offers) {
    const net = typeof offer.effectivePrice === 'number' ? offer.effectivePrice : offer.price;
    if (net < best) best = net;
  }
  return best;
}

export function computeDealScore(deal) {
  const bestNet = getBestEffectivePrice(deal);
  const listPct = computeDiscountPct(bestNet, deal.wasPrice);
  const streetPct = deal.typicalPrice > bestNet
    ? Math.round(((deal.typicalPrice - bestNet) / deal.typicalPrice) * 100)
    : 0;
  const stores = deal.offers ? deal.offers.length : 0;
  const compareBonus = stores >= 4 ? 6 : stores >= 2 ? 3 : 0;
  const perkBonus = bestNet < deal.price - 1 ? 5 : 0;
  const dollarBonus = Math.min(5, Math.floor(computeSavingsUsd(bestNet, deal.wasPrice) / 100));

  if (deal.verdict === 'inflated-msrp') {
    return Math.max(14, Math.min(38, 16 + Math.round(streetPct * 0.45)));
  }
  if (deal.verdict === 'routine-sale') {
    return Math.max(42, Math.min(64, 44 + Math.round(streetPct * 0.4)));
  }
  if (deal.verdict === 'strong-buy') {
    return Math.min(89, 66 + Math.round(streetPct * 0.3 + listPct * 0.14) + compareBonus + perkBonus);
  }
  return Math.min(98, 72 + Math.round(streetPct * 0.28 + listPct * 0.16) + compareBonus + perkBonus + dollarBonus);
}

export function computeFloorPosition(deal) {
  const minVal = Math.min(deal.allTimeLow, deal.price);
  const maxVal = Math.max(deal.wasPrice, deal.typicalPrice, deal.price);
  if (maxVal <= minVal) return 0;
  return Math.max(0, Math.min(100, Math.round(((deal.price - minVal) / (maxVal - minVal)) * 100)));
}

export function formatMoney(amount) {
  const rounded = Math.round(amount * 100) / 100;
  return Number.isInteger(rounded)
    ? `$${rounded.toLocaleString('en-US')}`
    : `$${rounded.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatCheckedUtc(isoString) {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  const month = d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
  const day = d.getUTCDate();
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${month} ${day}, ${hh}:${mm} UTC`;
}
