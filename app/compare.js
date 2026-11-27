// Lazy-loaded cross-store comparison table & price-floor audit drawer for FloorCheck.

import { el } from './render.js';
import {
  VERDICT_CONFIG,
  computeDealScore,
  computeDiscountPct,
  computeFloorPosition,
  computeSavingsUsd,
  formatCheckedUtc,
  formatMoney,
} from './verdict.js';

export function findBestStoreOffer(deal) {
  const offers = deal.offers && deal.offers.length > 0
    ? deal.offers
    : [{ store: deal.store, price: deal.price, note: deal.condition, url: deal.url }];

  return offers.reduce((best, curr) => {
    const bestNet = typeof best.effectivePrice === 'number' ? best.effectivePrice : best.price;
    const currNet = typeof curr.effectivePrice === 'number' ? curr.effectivePrice : curr.price;
    return currNet < bestNet ? curr : best;
  }, offers[0]);
}

export function renderPriceFloorGauge(deal) {
  const floorPct = computeFloorPosition(deal);
  const meta = VERDICT_CONFIG[deal.verdict] || VERDICT_CONFIG['routine-sale'];
  const minVal = Math.min(deal.allTimeLow, deal.price);
  const maxVal = Math.max(deal.wasPrice, deal.typicalPrice, deal.price);
  const typPct = maxVal > minVal
    ? Math.max(4, Math.min(96, Math.round(((deal.typicalPrice - minVal) / (maxVal - minVal)) * 100)))
    : 50;

  return el('section', { className: 'audit-section' }, [
    el('h3', { className: 'audit-h3', text: 'Price-Floor History Check' }),
    el('div', { className: 'gauge-box' }, [
      el('div', { className: 'gauge-bar' }, [
        el('span', { className: 'gauge-typ-mark', style: `left:${typPct}%`, title: `90-day typical ${formatMoney(deal.typicalPrice)}` }),
        el('span', { className: `gauge-now-pin pin-${meta.tone}`, style: `left:${floorPct}%` }, [
          el('span', { className: 'pin-label', text: `Today ${formatMoney(deal.price)}` }),
        ]),
      ]),
      el('div', { className: 'gauge-scale' }, [
        el('span', { text: `All-Time Low: ${formatMoney(deal.allTimeLow)}` }),
        el('span', { text: `90d Typical: ${formatMoney(deal.typicalPrice)}` }),
        el('span', { text: `List / Was: ${formatMoney(deal.wasPrice)}` }),
      ]),
    ]),
    el('p', { className: 'audit-evidence', text: deal.evidence }),
  ]);
}

export function renderCrossStoreTable(deal) {
  const offers = deal.offers && deal.offers.length > 0
    ? deal.offers
    : [{ store: deal.store, price: deal.price, note: deal.condition, url: deal.url }];

  const bestOffer = findBestStoreOffer(deal);
  const rows = offers.map((offer) => {
    const net = typeof offer.effectivePrice === 'number' ? offer.effectivePrice : offer.price;
    const isBest = offer === bestOffer;
    return el('tr', { className: isBest ? 'is-best-offer' : '' }, [
      el('td', {}, [
        el('strong', { text: offer.store }),
        isBest ? el('span', { className: 'best-pill', text: 'BEST VALUE' }) : null,
      ]),
      el('td', { className: 'num-col', text: formatMoney(offer.price) }),
      el('td', { className: 'num-col', text: net < offer.price ? `${formatMoney(net)} net` : '—' }),
      el('td', { className: 'note-col', text: offer.note || 'Standard listing' }),
      el('td', { className: 'cta-col' }, [
        el('a', {
          className: 'table-shop-btn',
          href: offer.url,
          target: '_blank',
          rel: 'noopener noreferrer',
          text: 'Open ↗',
        }),
      ]),
    ]);
  });

  return el('section', { className: 'audit-section' }, [
    el('h3', {
      className: 'audit-h3',
      text: offers.length >= 2
        ? `Cross-Store Comparison (${offers.length} Retailers Checked)`
        : 'Verified Retailer Listing',
    }),
    el('div', { className: 'table-scroll' }, [
      el('table', { className: 'compare-table' }, [
        el('thead', {}, [
          el('tr', {}, [
            el('th', { text: 'Retailer' }),
            el('th', { className: 'num-col', text: 'Sale' }),
            el('th', { className: 'num-col', text: 'Net w/ Perk' }),
            el('th', { text: 'Notes / Condition' }),
            el('th', { text: 'Link' }),
          ]),
        ]),
        el('tbody', {}, rows),
      ]),
    ]),
  ]);
}

export function renderDealAuditDrawer(drawerEl, deal, onClose) {
  const meta = VERDICT_CONFIG[deal.verdict] || VERDICT_CONFIG['routine-sale'];
  const discountPct = computeDiscountPct(deal.price, deal.wasPrice);
  const savingsUsd = computeSavingsUsd(deal.price, deal.wasPrice);
  const score = computeDealScore(deal);

  const panel = el('div', { className: 'drawer-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': deal.title }, [
    el('div', { className: 'drawer-head' }, [
      el('div', {}, [
        el('div', { className: 'drawer-kicker' }, [
          el('span', { className: `verdict-badge badge-${meta.tone}`, text: meta.short }),
          el('span', { className: 'drawer-score', text: `FloorCheck Score ${score}/100` }),
          el('span', { className: 'drawer-model', text: `Model: ${deal.model}` }),
        ]),
        el('h2', { className: 'drawer-title', text: deal.title }),
      ]),
      el('button', {
        type: 'button',
        className: 'drawer-close',
        'aria-label': 'Close price audit',
        text: '×',
      }),
    ]),

    el('div', { className: 'drawer-price-hero' }, [
      el('div', { className: 'drawer-prices' }, [
        el('span', { className: 'price-now big', text: formatMoney(deal.price) }),
        el('span', { className: 'price-was big', text: formatMoney(deal.wasPrice) }),
        el('span', { className: `pct-badge pct-${meta.tone}`, text: `${discountPct}% OFF · Save ${formatMoney(savingsUsd)}` }),
      ]),
      el('a', {
        className: 'btn-shop btn-shop-lg',
        href: deal.url,
        target: '_blank',
        rel: 'noopener noreferrer',
        text: `Buy at ${deal.store} ↗`,
      }),
    ]),

    renderPriceFloorGauge(deal),
    renderCrossStoreTable(deal),

    el('section', { className: 'audit-section audit-meta-box' }, [
      el('h3', { className: 'audit-h3', text: 'Verification Log & Shopper Action' }),
      el('dl', { className: 'meta-dl' }, [
        el('dt', { text: 'Checked (UTC)' }),
        el('dd', { text: formatCheckedUtc(deal.checkedAt) }),
        el('dt', { text: 'Source Read' }),
        el('dd', { text: deal.source }),
        el('dt', { text: 'Promo / Condition' }),
        el('dd', { text: deal.promoCode ? `Code ${deal.promoCode} · ${deal.condition}` : deal.condition }),
        el('dt', { text: 'Verdict Meaning' }),
        el('dd', { text: meta.summary }),
      ]),
    ]),
  ]);

  drawerEl.replaceChildren(panel);
  drawerEl.hidden = false;

  panel.querySelector('.drawer-close').addEventListener('click', onClose);
  drawerEl.onclick = (ev) => {
    if (ev.target === drawerEl) onClose();
  };
}
