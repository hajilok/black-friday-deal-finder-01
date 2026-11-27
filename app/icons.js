// Pure inline-SVG bespoke duotone category marks, row sparklines, and 4-point
// truthful price-history benchmark charts (lazy-loaded: 0 bytes on first load).

import { formatMoney } from './scoring.js';

export function renderCategoryIcon(category) {
  const path = CATEGORY_PATHS[category] || CATEGORY_PATHS.default;
  return `<svg class="cat-svg" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">${path}</svg>`;
}

export function renderMiniSparkline(deal) {
  const isTrap = deal.verdict === 'inflated-msrp';
  const isRoutine = deal.verdict === 'routine-sale';
  const hi = Math.max(deal.wasPrice, deal.typicalPrice, deal.price);
  const lo = Math.min(deal.allTimeLow, deal.bestOffer.netPrice, deal.price);
  const span = Math.max(1, hi - lo);
  const yOf = (val) => Math.round(16 - ((val - lo) / span) * 12);

  const activeNow = deal.primaryOffer.hasPerk ? deal.primaryOffer.netPrice : deal.price;
  const pts = [
    [3, yOf(deal.wasPrice)],
    [19, yOf(deal.typicalPrice)],
    [34, yOf(isTrap ? deal.allTimeLow : Math.max(deal.allTimeLow, (deal.typicalPrice + activeNow) / 2))],
    [49, yOf(activeNow)],
  ];
  const lowY = yOf(deal.allTimeLow);
  const poly = pts.map((p) => p.join(',')).join(' ');
  const stroke = isTrap ? '#dc2626' : isRoutine ? '#d97706' : '#059669';

  return `<svg class="mini-spark" viewBox="0 0 52 20" width="48" height="18" aria-hidden="true">
    <line x1="2" y1="${lowY}" x2="50" y2="${lowY}" stroke="#94a3b8" stroke-dasharray="2 2" stroke-width="1"/>
    <polyline fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" points="${poly}"/>
    <circle cx="${pts[3][0]}" cy="${pts[3][1]}" r="2.7" fill="${stroke}" stroke="#fff" stroke-width="1"/>
  </svg>`;
}

export function renderPriceHistoryChart(deal) {
  const bestNet = deal.bestOffer.netPrice;
  const hasNet = deal.bestOffer.hasPerk && bestNet < deal.price - 0.5;
  const todayVal = hasNet ? bestNet : deal.price;
  const isTrap = deal.verdict === 'inflated-msrp';

  const points = [
    { label: 'List / MSRP', val: deal.wasPrice },
    { label: '90d Street', val: deal.typicalPrice },
    { label: 'Hist. Low', val: deal.allTimeLow },
    { label: hasNet ? 'Today Net' : 'Today Nov 27', val: todayVal },
  ];
  const hi = Math.max(...points.map((p) => p.val));
  const lo = Math.min(...points.map((p) => p.val)) * 0.92;
  const span = Math.max(1, hi - lo);
  const xs = [46, 152, 260, 366];
  const yOf = (v) => Math.round(78 - ((v - lo) / span) * 56);
  const coords = points.map((p, i) => ({ ...p, x: xs[i], y: yOf(p.val) }));
  const line = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const area = `${coords[0].x},86 ${line} ${coords[3].x},86`;
  const stroke = isTrap ? '#dc2626' : deal.verdict === 'routine-sale' ? '#d97706' : '#059669';
  const fill = isTrap ? 'rgba(220,38,38,.12)' : deal.verdict === 'routine-sale' ? 'rgba(217,119,6,.12)' : 'rgba(5,150,105,.13)';
  const streetY = yOf(deal.typicalPrice);

  return `<svg class="history-svg" viewBox="0 0 412 106" width="100%" height="106" role="img" aria-label="Verified price history benchmark chart">
    <line x1="22" y1="${streetY}" x2="394" y2="${streetY}" stroke="#cbd5e1" stroke-dasharray="4 3" stroke-width="1.2"/>
    <polygon points="${area}" fill="${fill}"/>
    <polyline fill="none" stroke="${stroke}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" points="${line}"/>
    ${coords.map((c, idx) => `
      <circle cx="${c.x}" cy="${c.y}" r="${idx === 3 ? 5 : 3.5}" fill="${idx === 3 ? stroke : '#ffffff'}" stroke="${stroke}" stroke-width="2.2"/>
      <text x="${c.x}" y="${Math.max(13, c.y - 9)}" text-anchor="middle" class="svg-val">${formatMoney(c.val)}</text>
      <text x="${c.x}" y="99" text-anchor="middle" class="svg-lbl">${c.label}</text>
    `).join('')}
  </svg>`;
}

const CATEGORY_PATHS = {
  Audio: '<path d="M4 13a8 8 0 0 1 16 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><rect x="3" y="13" width="4" height="7" rx="2" fill="currentColor" opacity=".22" stroke="currentColor" stroke-width="1.8"/><rect x="17" y="13" width="4" height="7" rx="2" fill="currentColor" opacity=".22" stroke="currentColor" stroke-width="1.8"/>',
  'Laptops & Tablets': '<rect x="4" y="5" width="16" height="11" rx="2" fill="currentColor" opacity=".16" stroke="currentColor" stroke-width="1.8"/><path d="M2 19h20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  'TVs & Monitors': '<rect x="3" y="4" width="18" height="12" rx="2" fill="currentColor" opacity=".16" stroke="currentColor" stroke-width="1.8"/><path d="M9 20h6M12 16v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  Gaming: '<rect x="3" y="7" width="18" height="10" rx="5" fill="currentColor" opacity=".16" stroke="currentColor" stroke-width="1.8"/><path d="M8 10v4M6 12h4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="15.5" cy="11" r="1" fill="currentColor"/><circle cx="17.5" cy="13" r="1" fill="currentColor"/>',
  'Smart Home & Wearables': '<rect x="7" y="6" width="10" height="12" rx="3" fill="currentColor" opacity=".18" stroke="currentColor" stroke-width="1.8"/><path d="M9.5 3h5M9.5 21h5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  'Kitchen & Coffee': '<path d="M5 9h11v7a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V9z" fill="currentColor" opacity=".18" stroke="currentColor" stroke-width="1.8"/><path d="M16 10h2.5a2.5 2.5 0 0 1 0 5H16M8 5c0 1.2 1 1.8 1 3M12 5c0 1.2 1 1.8 1 3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  'Home & Vacuums': '<path d="M4 11l8-6 8 6v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8z" fill="currentColor" opacity=".16" stroke="currentColor" stroke-width="1.8"/><path d="M10 20v-5h4v5" fill="none" stroke="currentColor" stroke-width="1.8"/>',
  'Gifts & Fitness': '<rect x="4" y="10" width="16" height="10" rx="2" fill="currentColor" opacity=".16" stroke="currentColor" stroke-width="1.8"/><path d="M12 10v10M4 14h16M12 10c-2-3.5-5-3-4-1s4 1 4 1zm0 0c2-3.5 5-3 4-1s-4 1-4 1z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  default: '<circle cx="12" cy="12" r="8" fill="currentColor" opacity=".16" stroke="currentColor" stroke-width="1.8"/>',
};
