// Safe DOM rendering helpers for FloorCheck summary pills, filter selects, and deal cards.

import {
  VERDICT_CONFIG,
  computeDealScore,
  computeDiscountPct,
  computeFloorPosition,
  computeSavingsUsd,
  formatCheckedUtc,
  formatMoney,
  getBestEffectivePrice,
} from './verdict.js';

export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'className') node.className = v;
    else if (k === 'text') node.textContent = String(v);
    else node.setAttribute(k, v === true ? '' : String(v));
  }
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    node.append(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

export function renderKpiStrip(container, counts, activeState) {
  container.replaceChildren();
  const pills = [
    { id: 'all', count: counts.verdicts.all, label: 'All Deals', tone: 'neutral', active: activeState.verdict === 'all' && !activeState.compareOnly },
    { id: 'all-time-low', count: counts.verdicts['all-time-low'], label: 'All-Time Lows', tone: 'atl', active: activeState.verdict === 'all-time-low' },
    { id: 'strong-buy', count: counts.verdicts['strong-buy'], label: 'Strong Buys', tone: 'strong', active: activeState.verdict === 'strong-buy' },
    { id: 'warnings', count: counts.verdicts.warnings, label: 'Inflated / Routine Warnings', tone: 'warn', active: activeState.verdict === 'warnings' || activeState.verdict === 'routine-sale' || activeState.verdict === 'inflated-msrp' },
    { id: 'compare', count: counts.verdicts.compared, label: 'Multi-Store Compared', tone: 'compare', active: activeState.compareOnly },
  ];

  for (const p of pills) {
    container.append(
      el('button', {
        type: 'button',
        className: `kpi-pill kpi-${p.tone}${p.active ? ' is-active' : ''}`,
        'data-kpi': p.id,
        'aria-pressed': String(p.active),
      }, [
        el('span', { className: 'kpi-num', text: p.count }),
        el('span', { className: 'kpi-label', text: p.label }),
      ]),
    );
  }
}

export function populateSelectOptions(selectEl, entries, allLabel, selectedValue) {
  selectEl.replaceChildren(el('option', { value: 'all', text: allLabel }));
  for (const [name, count] of entries) {
    const opt = el('option', { value: name, text: `${name} (${count})` });
    if (name === selectedValue) opt.selected = true;
    selectEl.append(opt);
  }
}

export function renderActiveChips(container, chips) {
  container.replaceChildren();
  if (chips.length === 0) {
    container.hidden = true;
    return;
  }
  container.hidden = false;
  for (const chip of chips) {
    container.append(
      el('button', { type: 'button', className: 'filter-chip', 'data-clear-key': chip.key }, [
        el('span', { text: chip.label }),
        el('span', { className: 'chip-x', text: '×', 'aria-hidden': 'true' }),
      ]),
    );
  }
  container.append(el('button', { type: 'button', className: 'filter-chip chip-reset', 'data-clear-key': 'all', text: 'Reset all' }));
}

function buildInlineStoreSummary(deal) {
  if (!deal.offers || deal.offers.length < 2) return null;
  const parts = deal.offers.slice(0, 3).map((o, i) => {
    const net = typeof o.effectivePrice === 'number' && o.effectivePrice < o.price
      ? `${formatMoney(o.effectivePrice)} net`
      : formatMoney(o.price);
    return `${o.store} ${net}${i === 0 ? ' ★' : ''}`;
  });
  if (deal.offers.length > 3) parts.push(`+${deal.offers.length - 3} more`);
  return el('div', { className: 'inline-compare', 'data-audit-id': deal.id }, [
    el('span', { className: 'ic-label', text: 'STORES:' }),
    el('span', { className: 'ic-text', text: parts.join('  ·  ') }),
  ]);
}

export function renderDealCards(container, deals, onOpenAudit) {
  container.replaceChildren();
  if (deals.length === 0) {
    container.append(
      el('div', { className: 'empty-state' }, [
        el('h3', { text: 'No checked deals match those filters' }),
        el('p', { text: 'Widen the discount threshold, clear your search query, or switch back to all stores.' }),
      ]),
    );
    return;
  }

  for (const deal of deals) {
    const discountPct = computeDiscountPct(deal.price, deal.wasPrice);
    const savingsUsd = computeSavingsUsd(deal.price, deal.wasPrice);
    const score = computeDealScore(deal);
    const floorPct = computeFloorPosition(deal);
    const meta = VERDICT_CONFIG[deal.verdict] || VERDICT_CONFIG['routine-sale'];
    const storeCount = deal.offers ? deal.offers.length : 0;
    const primaryOffer = (deal.offers || []).find((o) => o.store === deal.store);
    const primaryNet = primaryOffer && typeof primaryOffer.effectivePrice === 'number'
      ? primaryOffer.effectivePrice
      : deal.price;
    const hasPrimaryBonus = primaryNet < deal.price - 0.5;

    const card = el('article', { className: `deal-card card-tone-${meta.tone}`, 'data-deal-id': deal.id }, [
      el('div', { className: 'card-top' }, [
        el('div', { className: 'card-tags' }, [
          el('span', { className: 'cat-tag', text: deal.category }),
          el('span', { className: 'store-tag', text: deal.store }),
          deal.promoCode ? el('span', { className: 'promo-code', text: `Code: ${deal.promoCode}` }) : null,
        ]),
        el('span', { className: `score-pill score-${meta.tone}`, text: `Score ${score}` }),
      ]),

      el('h2', { className: 'deal-title' }, [
        el('a', { href: `#deal/${deal.id}`, className: 'title-link', 'data-audit-id': deal.id, text: deal.title }),
      ]),

      el('div', { className: 'price-row' }, [
        el('span', { className: 'price-now', text: formatMoney(deal.price) }),
        el('span', { className: 'price-was', text: formatMoney(deal.wasPrice) }),
        el('span', { className: `pct-badge pct-${meta.tone}`, text: `${discountPct}% OFF` }),
        el('span', { className: 'save-amt', text: `Save ${formatMoney(savingsUsd)}` }),
        hasPrimaryBonus ? el('span', { className: 'net-pill', text: `${formatMoney(primaryNet)} net w/ perk` }) : null,
      ]),

      el('div', { className: `verdict-strip tone-${meta.tone}` }, [
        el('div', { className: 'verdict-head' }, [
          el('span', { className: `verdict-badge badge-${meta.tone}`, text: meta.short }),
          el('span', { className: 'floor-label', text: `Typ ${formatMoney(deal.typicalPrice)} · ATL ${formatMoney(deal.allTimeLow)}` }),
        ]),
        el('p', { className: 'verdict-evidence', text: deal.evidence }),
        el('div', { className: 'floor-track', 'aria-hidden': 'true' }, [
          el('span', { className: 'floor-dot', style: `left:${floorPct}%` }),
        ]),
      ]),

      buildInlineStoreSummary(deal),

      el('div', { className: 'card-actions' }, [
        el('div', { className: 'meta-stack' }, [
          el('span', { className: 'check-line', text: `Checked ${formatCheckedUtc(deal.checkedAt)} · ${deal.source}` }),
          el('span', { className: 'condition-note', text: deal.condition }),
        ]),
        el('div', { className: 'btn-group' }, [
          el('button', {
            type: 'button',
            className: 'btn-audit',
            'data-audit-id': deal.id,
            text: storeCount >= 2 ? `Compare (${storeCount})` : 'Audit',
          }),
          el('a', {
            className: 'btn-shop',
            href: deal.url,
            target: '_blank',
            rel: 'noopener noreferrer',
            text: `Shop ${deal.store} ↗`,
          }),
        ]),
      ]),
    ]);

    card.addEventListener('click', (ev) => {
      const trigger = ev.target.closest('[data-audit-id]');
      if (trigger) {
        ev.preventDefault();
        onOpenAudit(trigger.getAttribute('data-audit-id'));
      }
    });

    container.append(card);
  }
}
