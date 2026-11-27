// Pure HTML view renderers for TagFloor masthead stats, persistent left filter rail,
// mobile quick controls, active filter chips, and high-clarity wide deal rows.

import { DISCOUNT_STEPS, MAJOR_RETAILERS, VERDICT_ORDER } from './query.js';
import { VERDICT_META, formatCheckedUtc, formatMoney } from './scoring.js';

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"]/g, (ch) => (
    ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : '&quot;'
  ));
}

function renderFacetButton(action, value, label, count, isActive, extraClass = '') {
  return `<button type="button" class="rail-btn ${extraClass}${isActive ? ' is-active' : ''}" data-action="${action}" data-value="${escapeHtml(value)}">
    <span class="rail-label">${label}</span><span class="rail-count">${count}</span>
  </button>`;
}

function renderFacetSection(heading, bodyHtml, extraHeader = '') {
  return `<section class="rail-section"><div class="rail-heading"><span>${heading}</span>${extraHeader}</div>${bodyHtml}</section>`;
}

function renderSelectOption(value, label, current) {
  return `<option value="${escapeHtml(value)}"${String(current) === String(value) ? ' selected' : ''}>${escapeHtml(label)}</option>`;
}

export function renderMastheadStats(container, allDeals, checkedBatchUtc) {
  let atl = 0;
  let compared = 0;
  let traps = 0;
  for (const d of allDeals) {
    if (d.verdict === 'all-time-low') atl += 1;
    if (d.storeCount >= 2) compared += 1;
    if (d.verdict === 'routine-sale' || d.verdict === 'inflated-msrp') traps += 1;
  }
  container.innerHTML = [
    `<span class="mast-pill desktop-only"><strong>${allDeals.length}</strong> Verified Deals</span>`,
    `<span class="mast-pill desktop-only"><i class="dot dot-atl"></i>${atl} All-Time Lows</span>`,
    `<span class="mast-pill desktop-only"><i class="dot dot-cmp"></i>${compared} Multi-Store</span>`,
    `<span class="mast-pill desktop-only"><i class="dot dot-trap"></i>${traps} Traps Flagged</span>`,
    `<span class="mast-stamp">Checked ${escapeHtml(formatCheckedUtc(checkedBatchUtc))}</span>`,
  ].join('');
}

export function renderFilterRail(container, state, facets, categories) {
  const hasAnyFilter = Boolean(
    state.query.trim() || state.verdicts.size || state.minDiscount || state.category !== 'all' || state.store !== 'all' || state.compareOnly,
  );

  const verdictHtml = [
    renderFacetButton('verdict', 'all', 'All Deals', facets.verdicts.all, state.verdicts.size === 0),
    ...VERDICT_ORDER.map((key) => {
      const m = VERDICT_META[key];
      const lbl = `<i class="dot dot-${m.tone}"></i>${escapeHtml(m.label)}`;
      return renderFacetButton('verdict', key, lbl, facets.verdicts[key] || 0, state.verdicts.has(key), `tone-${m.tone}`);
    }),
  ].join('');

  const discountHtml = `<div class="discount-grid">${DISCOUNT_STEPS.map((step) => (
    `<button type="button" class="disc-btn${state.minDiscount === step ? ' is-active' : ''}" data-action="discount" data-value="${step}">${step ? `${step}%+` : 'Any'}</button>`
  )).join('')}</div>`;

  const categoryHtml = [
    renderFacetButton('category', 'all', 'All Categories', facets.categories.all, state.category === 'all'),
    ...categories.map((cat) => renderFacetButton('category', cat, escapeHtml(cat), facets.categories[cat] || 0, state.category === cat)),
  ].join('');

  const storeHtml = [
    renderFacetButton('store', 'all', 'All Retailers', facets.stores.all, state.store === 'all'),
    ...MAJOR_RETAILERS.map((r) => renderFacetButton('store', r, escapeHtml(r), facets.stores[r] || 0, state.store === r)),
    renderFacetButton('store', 'other', 'Specialty & Direct', facets.stores.other || 0, state.store === 'other'),
  ].join('');

  const compareHtml = `<button type="button" class="compare-toggle${state.compareOnly ? ' is-active' : ''}" data-action="compare-only" aria-pressed="${state.compareOnly}">
    <span>Cross-Store Only (${facets.compared})</span><span class="switch-track"><span class="switch-knob"></span></span>
  </button>`;

  const resetBtn = hasAnyFilter ? '<button type="button" class="rail-reset" data-action="reset">Reset</button>' : '';

  container.innerHTML = [
    renderFacetSection('Deal Verdict', `<div class="rail-list">${verdictHtml}</div>`, resetBtn),
    renderFacetSection('Min Discount', discountHtml),
    renderFacetSection('Category', `<div class="rail-list">${categoryHtml}</div>`),
    renderFacetSection('Retailer', `<div class="rail-list">${storeHtml}</div>`),
    `<div class="rail-section">${compareHtml}</div>`,
  ].join('');
}

export function renderMobileControls(dom, state, facets, categories) {
  const pills = [
    { key: 'all', label: `All ${facets.verdicts.all}`, on: state.verdicts.size === 0 },
    { key: 'all-time-low', label: `ATL ${facets.verdicts['all-time-low']}`, on: state.verdicts.has('all-time-low') },
    { key: 'strong-buy', label: `Strong ${facets.verdicts['strong-buy']}`, on: state.verdicts.has('strong-buy') },
    { key: 'routine-sale', label: `Routine ${facets.verdicts['routine-sale']}`, on: state.verdicts.has('routine-sale') },
    { key: 'inflated-msrp', label: `Traps ${facets.verdicts['inflated-msrp']}`, on: state.verdicts.has('inflated-msrp') },
  ];
  dom.mobileVerdicts.innerHTML = pills.map((p) => (
    `<button type="button" class="mchip${p.on ? ' is-active' : ''}" data-verdict="${p.key}">${escapeHtml(p.label)}</button>`
  )).join('');

  dom.mobileCategory.innerHTML = [
    renderSelectOption('all', 'All Categories', state.category),
    ...categories.map((c) => renderSelectOption(c, `${c} (${facets.categories[c] || 0})`, state.category)),
  ].join('');

  dom.mobileStore.innerHTML = [
    renderSelectOption('all', 'All Stores', state.store),
    ...MAJOR_RETAILERS.map((r) => renderSelectOption(r, `${r} (${facets.stores[r] || 0})`, state.store)),
    renderSelectOption('other', `Specialty (${facets.stores.other || 0})`, state.store),
  ].join('');

  dom.mobileDiscount.innerHTML = DISCOUNT_STEPS.map((s) => (
    renderSelectOption(s, s ? `${s}%+ Off` : 'Any % Off', state.minDiscount)
  )).join('');
}

export function renderActiveChips(container, state) {
  const chips = [];
  if (state.query.trim()) chips.push({ key: 'query', val: '', label: `"${state.query.trim()}"` });
  for (const v of state.verdicts) {
    chips.push({ key: 'verdict', val: v, label: VERDICT_META[v]?.label || v });
  }
  if (state.minDiscount > 0) chips.push({ key: 'discount', val: '', label: `${state.minDiscount}%+ off` });
  if (state.category !== 'all') chips.push({ key: 'category', val: '', label: state.category });
  if (state.store !== 'all') chips.push({ key: 'store', val: '', label: state.store === 'other' ? 'Specialty' : state.store });
  if (state.compareOnly) chips.push({ key: 'compare-only', val: '', label: 'Multi-Store' });

  if (chips.length === 0) {
    container.hidden = true;
    container.innerHTML = '';
    return;
  }
  container.hidden = false;
  container.innerHTML = [
    ...chips.map((c) => `<button type="button" class="active-chip" data-remove="${c.key}" data-value="${escapeHtml(c.val)}">${escapeHtml(c.label)} <span aria-hidden="true">×</span></button>`),
    '<button type="button" class="active-chip chip-clear" data-remove="all">Clear</button>',
  ].join('');
}

function renderInlineCompareStrip(deal) {
  if (deal.storeCount >= 2) {
    const best = deal.bestOffer;
    const isPrimaryBest = best.store === deal.store;
    const items = deal.sortedOffers.map((o, idx) => {
      const tag = o.hasPerk
        ? `${o.store} ${formatMoney(o.netPrice)} net`
        : `${o.store} ${formatMoney(o.price)}`;
      return idx === 0
        ? `<strong class="cmp-best">${escapeHtml(tag)}${!isPrimaryBest && o.hasPerk ? ' (w/ card/perk)' : ''}</strong>`
        : `<span class="cmp-alt">${escapeHtml(tag)}</span>`;
    });
    return `<div class="compare-strip" data-audit-id="${escapeHtml(deal.id)}"><span class="cmp-kicker">Best of ${deal.storeCount}:</span> ${items.join(' <span class="cmp-sep">·</span> ')}</div>`;
  }
  const diffLow = Number((deal.price - deal.allTimeLow).toFixed(2));
  const floorMsg = diffLow <= 0.05
    ? `Matches all-time low (${formatMoney(deal.allTimeLow)}) · Street ${formatMoney(deal.typicalPrice)}`
    : `${formatMoney(diffLow)} above low (${formatMoney(deal.allTimeLow)}) · Street ${formatMoney(deal.typicalPrice)}`;
  return `<div class="compare-strip strip-muted" data-audit-id="${escapeHtml(deal.id)}"><span class="cmp-kicker">Price Floor:</span> <span>${escapeHtml(floorMsg)}</span></div>`;
}

function renderPriceSubline(deal) {
  if (deal.verdict === 'inflated-msrp') {
    const overLow = Number((deal.price - deal.allTimeLow).toFixed(2));
    return overLow > 5
      ? `<span class="sub-warn">+${formatMoney(overLow)} above low</span>`
      : `<span class="sub-warn">Street ${formatMoney(deal.typicalPrice)} · Inflated</span>`;
  }
  if (deal.primaryOffer.hasPerk) {
    return `<span class="sub-good">${formatMoney(deal.primaryOffer.netPrice)} net after bonus</span>`;
  }
  if (deal.cashVsStreet > 1) {
    return `<span class="sub-muted">Save ${formatMoney(deal.cashVsStreet)} vs ${formatMoney(deal.typicalPrice)} street</span>`;
  }
  return `<span class="sub-muted">Save ${formatMoney(deal.savingsVsList)} off list</span>`;
}

export function renderDealRows(container, visibleDeals) {
  if (visibleDeals.length === 0) {
    container.innerHTML = `<div class="empty-panel">
      <h3>No verified deals match those filters</h3>
      <p>Try widening the minimum discount, switching retailer, or clearing your search query.</p>
      <button type="button" class="btn-buy" data-reset-empty="1">Reset all filters</button>
    </div>`;
    return;
  }

  container.innerHTML = visibleDeals.map((deal) => {
    const tone = deal.meta.tone;
    const isTrap = deal.verdict === 'inflated-msrp';
    const pctText = isTrap ? `-${deal.listPct}%*` : `-${deal.listPct}%`;
    const codeBadge = deal.promoCode ? `<span class="code-pill">Code: ${escapeHtml(deal.promoCode)}</span>` : '';
    const auditLabel = deal.storeCount >= 2 ? `Audit (${deal.storeCount})` : 'Audit';

    return `<article class="deal-row row-${tone}" data-deal-id="${escapeHtml(deal.id)}">
      <div class="score-col" data-audit-id="${escapeHtml(deal.id)}" title="Click to inspect full price-floor audit">
        <span class="score-num">${deal.floorScore}</span>
        <span class="score-tag">${deal.meta.scoreTag}</span>
        <div class="mini-floor" aria-hidden="true">
          <span class="mini-typ" style="left:${deal.typPosPct}%"></span>
          <span class="mini-dot" style="left:${deal.cashPosPct}%"></span>
        </div>
      </div>

      <div class="deal-body">
        <div class="deal-head">
          <a class="deal-title" href="#deal/${escapeHtml(deal.id)}" data-audit-id="${escapeHtml(deal.id)}">${escapeHtml(deal.title)}</a>
          <span class="store-badge">${escapeHtml(deal.store)}</span>
          <span class="cat-badge">${escapeHtml(deal.category)}</span>
          <span class="verdict-pill pill-${tone}">${deal.meta.badge}</span>
          <span class="mobile-score pill-${tone} mobile-only">${deal.floorScore} ${deal.meta.scoreTag}</span>
          ${codeBadge}
        </div>

        ${renderInlineCompareStrip(deal)}

        <p class="deal-evidence">${escapeHtml(deal.evidence)}</p>

        <div class="deal-meta">
          <strong class="deal-cond">${escapeHtml(deal.condition)}</strong>
          <span class="meta-dot">·</span>
          <span>${escapeHtml(deal.checkedLabel)}</span>
          <span class="meta-dot">·</span>
          <span>${escapeHtml(deal.source)}</span>
        </div>
      </div>

      <div class="price-col">
        <div class="price-line">
          <strong class="price-now">${formatMoney(deal.price)}</strong>
          <span class="price-was">${formatMoney(deal.wasPrice)}</span>
          <span class="pct-pill pct-${tone}">${pctText}</span>
        </div>
        ${renderPriceSubline(deal)}
        <div class="row-actions">
          <button type="button" class="btn-audit" data-audit-id="${escapeHtml(deal.id)}">${auditLabel}</button>
          <a class="btn-buy${isTrap ? ' btn-buy-muted' : ''}" href="${escapeHtml(deal.url)}" target="_blank" rel="noopener noreferrer">Buy at ${escapeHtml(deal.store)} ↗</a>
        </div>
      </div>
    </article>`;
  }).join('');
}
