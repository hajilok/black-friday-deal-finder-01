// View renderers, interaction wiring, and component styles for TagFloor (lazy-loaded).

import { DISCOUNT_STEPS, MAJOR_RETAILERS, VERDICT_ORDER, resolveDisplayOffer } from './query.js';
import { VERDICT_META, formatCheckedUtc, formatMoney } from './scoring.js';

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"]/g, (ch) => (
    ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : '&quot;'
  ));
}

export function renderAllPanels(ctx, facets, visible, icons) {
  const byId = (id) => document.getElementById(id);
  renderMastheadStats(byId('masthead-stats'), ctx.deals, ctx.checkedUtc, ctx.saved, ctx.state.savedOnly);
  renderFilterRail(byId('filter-rail'), ctx.state, facets, ctx.categories);
  renderMobileControls(ctx.state, facets, ctx.categories);
  renderActiveChips(byId('active-chips'), ctx.state, visible.length, ctx.deals.length);
  renderTop5Hero(byId('top5-hero'), ctx.deals, ctx.state);
  renderTrapWatchBar(byId('trap-watch'), ctx.deals, ctx.state);
  renderNewTodayStrip(byId('new-today'), ctx.deals, ctx.state);
  byId('results-count').textContent = `Showing ${visible.length} of ${ctx.deals.length}`;
  byId('search-input').value = ctx.state.query;
  byId('sort-select').value = ctx.state.sort;
  byId('mobile-sort').value = ctx.state.sort;
  renderDealRows(byId('deals-list'), visible, ctx.state, ctx.saved, icons);
}

export function renderMastheadStats(container, allDeals, checkedBatchUtc, savedIds, savedOnly) {
  let atl = 0;
  let compared = 0;
  let codes = 0;
  let traps = 0;
  let fresh = 0;
  for (const d of allDeals) {
    if (d.verdict === 'all-time-low') atl += 1;
    if (d.storeCount >= 2) compared += 1;
    if (d.promoCode) codes += 1;
    if (d.verdict === 'routine-sale' || d.verdict === 'inflated-msrp') traps += 1;
    if (d.isNew) fresh += 1;
  }
  container.innerHTML = [
    `<span class="mast-pill desktop-only"><strong>${allDeals.length}</strong> Deals</span>`,
    `<span class="mast-pill desktop-only"><i class="dot dot-atl"></i>${atl} ATL</span>`,
    `<span class="mast-pill desktop-only"><i class="dot dot-cmp"></i>${compared} Multi-Store</span>`,
    `<span class="mast-pill desktop-only"><i class="dot dot-code"></i>${codes} Codes</span>`,
    `<span class="mast-pill desktop-only"><i class="dot dot-trap"></i>${traps} Traps</span>`,
    `<span class="mast-pill desktop-only"><i class="dot dot-new"></i>${fresh} New Nov 28</span>`,
    `<button type="button" class="mast-pill saved-pill desktop-only${savedOnly ? ' is-active' : ''}" data-saved-toggle="1">★ Saved (${savedIds.size})</button>`,
    `<span class="mast-stamp">Checked ${escapeHtml(formatCheckedUtc(checkedBatchUtc))}</span>`,
  ].join('');
}

export function renderFilterRail(container, state, facets, categories) {
  const hasFilter = Boolean(
    state.query.trim() || state.verdicts.size || state.minDiscount || state.category !== 'all' || state.store !== 'all' || state.compareOnly || state.promoOnly || state.savedOnly,
  );
  const verdictHtml = [
    renderFacetButton('verdict', 'all', 'All Deals', facets.verdicts.all, state.verdicts.size === 0),
    ...VERDICT_ORDER.map((k) => {
      const m = VERDICT_META[k];
      return renderFacetButton('verdict', k, `<i class="dot dot-${m.tone}"></i>${escapeHtml(m.label)}`, facets.verdicts[k] || 0, state.verdicts.has(k), `tone-${m.tone}`);
    }),
  ].join('');
  const discHtml = `<div class="discount-grid">${DISCOUNT_STEPS.map((s) => (
    `<button type="button" class="disc-btn${state.minDiscount === s ? ' is-active' : ''}" data-action="discount" data-value="${s}">${s ? `${s}%+` : 'Any'}</button>`
  )).join('')}</div>`;
  const catHtml = [
    renderFacetButton('category', 'all', 'All Categories', facets.categories.all, state.category === 'all'),
    ...categories.map((c) => renderFacetButton('category', c, escapeHtml(c), facets.categories[c] || 0, state.category === c)),
  ].join('');
  const storeHtml = [
    renderFacetButton('store', 'all', 'All Retailers', facets.stores.all, state.store === 'all'),
    ...MAJOR_RETAILERS.map((r) => renderFacetButton('store', r, escapeHtml(r), facets.stores[r] || 0, state.store === r)),
    renderFacetButton('store', 'other', 'Specialty & Direct', facets.stores.other || 0, state.store === 'other'),
  ].join('');
  const togglesHtml = [
    renderSwitch('compare-only', `Cross-Store (${facets.compared})`, state.compareOnly),
    renderSwitch('promo-only', `Promo Codes (${facets.promo})`, state.promoOnly),
  ].join('');
  const resetBtn = hasFilter ? '<button type="button" class="rail-reset" data-action="reset">Reset</button>' : '';
  container.innerHTML = [
    renderFacetSection('Deal Verdict', `<div class="rail-list">${verdictHtml}</div>`, resetBtn),
    renderFacetSection('Min Discount', discHtml),
    renderFacetSection('Category', `<div class="rail-list">${catHtml}</div>`),
    renderFacetSection('Retailer', `<div class="rail-list">${storeHtml}</div>`),
    `<div class="rail-section toggles-stack">${togglesHtml}</div>`,
  ].join('');
}

export function renderNewTodayStrip(container, allDeals, state) {
  const show = state.verdicts.size === 0 && !state.query.trim() && state.category === 'all' && state.store === 'all' && !state.savedOnly && !state.compareOnly && !state.promoOnly;
  if (!show) { container.hidden = true; return; }
  const fresh = allDeals.filter((d) => d.isNew).sort((a, b) => b.floorScore - a.floorScore || b.savingsVsList - a.savingsVsList).slice(0, 6);
  const total = allDeals.filter((d) => d.isNew).length;
  if (!fresh.length) { container.hidden = true; return; }
  container.hidden = false;
  container.innerHTML = `<div class="nt-head"><span class="nt-kicker">NEW TODAY · NOV 28</span><span class="nt-sub">${total} verified deals added — top picks, tap to inspect:</span></div>
    <div class="nt-row">${fresh.map((d) => (
      `<a class="nt-chip" href="#deal/${escapeHtml(d.id)}" title="${escapeHtml(d.title)}"><span class="nt-new">NEW</span><span class="nt-title">${escapeHtml(d.title)}</span><strong class="nt-price">${formatMoney(d.price)}</strong><span class="nt-pct">-${d.listPct}%</span></a>`
    )).join('')}</div>`;
}

export function renderTop5Hero(container, allDeals, state) {
  const show = state.verdicts.size === 0 && !state.query.trim() && state.category === 'all' && state.store === 'all' && !state.savedOnly && !state.compareOnly && !state.promoOnly;
  if (!show) { container.hidden = true; return; }
  const top5 = [...allDeals].sort((a, b) => b.floorScore - a.floorScore || b.savingsVsList - a.savingsVsList).slice(0, 5);
  container.hidden = false;
  container.innerHTML = `<div class="hero-head"><span class="hero-kicker">TODAY'S 5 BEST DEALS — VERIFIED NOV 28</span><span class="hero-sub">Biggest verified drops, ranked by Floor Score</span></div>
  <div class="hero-grid">${top5.map((d, i) => {
    const save = d.cashVsStreet > 0 ? d.cashVsStreet : d.savingsVsList;
    const cmp = d.storeCount >= 2
      ? d.sortedOffers.slice(0, 2).map((o) => `${o.store} ${formatMoney(o.netPrice)}`).join(' · ')
      : `Checked ${escapeHtml(d.checkedLabel)}`;
    return `<article class="hero-card${i === 0 ? ' hero-first' : ''}">
      <div class="hero-rank"><span class="hero-score">${d.floorScore}</span><span class="hero-rank-label">${i === 0 ? '#1 BEST DEAL' : `#${i + 1}`}</span></div>
      <h3 class="hero-title">${escapeHtml(shortTitle(d.title))}</h3>
      <div class="hero-chips"><span class="hero-store">${escapeHtml(d.store)}</span><span class="verdict-pill pill-${d.meta.tone}">${escapeHtml(d.meta.badge)}</span>${d.promoCode ? `<span class="code-pill">CODE: ${escapeHtml(d.promoCode)}</span>` : ''}</div>
      <div class="hero-price"><span class="hero-now">${formatMoney(d.price)}</span><span class="hero-was">${formatMoney(d.wasPrice)}</span><span class="hero-pct">-${d.listPct}%</span></div>
      <div class="hero-save">Save ${formatMoney(save)} vs street · ${escapeHtml(d.checkedLabel)}</div>
      <div class="hero-compare">${escapeHtml(cmp)}</div>
      <a class="hero-shop" href="${escapeHtml(d.url)}" target="_blank" rel="noopener">Shop ${escapeHtml(d.store)} ↗</a>
    </article>`;
  }).join('')}</div>`;
}

export function renderTrapWatchBar(container, allDeals, state) {
  const show = state.verdicts.size === 0 && !state.query.trim() && state.category === 'all' && state.store === 'all' && !state.savedOnly;
  if (!show) { container.hidden = true; return; }
  const traps = allDeals.filter((d) => d.verdict === 'inflated-msrp' || d.verdict === 'routine-sale');
  container.hidden = false;
  container.innerHTML = `<span class="tw-badge">TRAP WATCH (${traps.length} FLAGGED)</span>
    <span class="tw-copy"><strong>Samsung 990 PRO 2TB</strong> $389.99 (3.2× its $119.99 low) · <strong>DreamCloud Queen</strong> $699 (perpetual -60%* anchor)</span>
    <button type="button" class="tw-btn" data-show-traps="1">Inspect Traps →</button>`;
}

export function renderDealRows(container, visibleDeals, state, savedIds, icons) {
  if (!visibleDeals.length) {
    container.innerHTML = `<div class="empty-panel"><h3>No verified deals match those filters</h3><p>Widen the discount threshold, clear your search, or reset filters.</p><button type="button" class="btn-buy" data-reset-empty="1">Reset all filters</button></div>`;
    return;
  }
  container.innerHTML = visibleDeals.map((deal) => {
    const tone = deal.meta.tone;
    const isTrap = deal.verdict === 'inflated-msrp';
    const active = resolveDisplayOffer(deal, state.store);
    const pctText = isTrap ? `-${active.listPct}%*` : `-${active.listPct}%`;
    const isSaved = savedIds.has(deal.id);
    const codeHtml = deal.promoCode
      ? `<button type="button" class="code-pill" data-copy-code="${escapeHtml(deal.promoCode)}" title="Click to copy promo code">CODE: ${escapeHtml(deal.promoCode)}</button>`
      : '';

    return `<article class="deal-row row-${tone}" data-deal-id="${escapeHtml(deal.id)}">
      <div class="score-col" data-audit-id="${escapeHtml(deal.id)}" title="Open price-floor audit">
        <span class="score-num">${deal.floorScore}</span>
        <span class="score-tag">${deal.meta.scoreTag}</span>
        ${icons.renderMiniSparkline(deal)}
      </div>
      <div class="deal-body">
        <div class="deal-head">
          <span class="cat-icon-box icon-${tone}">${icons.renderCategoryIcon(deal.category)}</span>
          <a class="deal-title" href="#deal/${escapeHtml(deal.id)}" data-audit-id="${escapeHtml(deal.id)}">${escapeHtml(deal.title)}</a>
          <span class="store-badge">${escapeHtml(active.store)}</span>
          <span class="verdict-pill pill-${tone}">${deal.meta.badge}</span>
          ${deal.isNew ? '<span class="new-pill" title="Verified Nov 28, 2026">NEW</span>' : ''}
          <span class="mobile-score pill-${tone} mobile-only">${deal.floorScore} ${deal.meta.scoreTag}</span>
          ${codeHtml}
        </div>
        ${renderCompareStrip(deal)}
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
          <strong class="price-now">${formatMoney(active.price)}</strong>
          <span class="price-was">${formatMoney(deal.wasPrice)}</span>
          <span class="pct-pill pct-${tone}">${pctText}</span>
        </div>
        ${renderPriceSubline(deal, active)}
        <div class="row-actions">
          <button type="button" class="btn-save${isSaved ? ' is-saved' : ''}" data-save-id="${escapeHtml(deal.id)}" aria-label="${isSaved ? 'Remove saved deal' : 'Save deal'}">${isSaved ? '★' : '☆'}</button>
          <button type="button" class="btn-audit" data-audit-id="${escapeHtml(deal.id)}">${deal.storeCount >= 2 ? `Audit (${deal.storeCount})` : 'Audit'}</button>
          <a class="btn-buy${isTrap ? ' btn-buy-muted' : ''}" href="${escapeHtml(active.url)}" target="_blank" rel="noopener noreferrer">Buy ${escapeHtml(active.store)} ↗</a>
        </div>
      </div>
    </article>`;
  }).join('');
}

export function bindBoardEvents(ctx, hooks) {
  const on = (id, ev, fn) => document.getElementById(id).addEventListener(ev, fn);
  const toggleVerdict = (key) => {
    if (key === 'all') ctx.state.verdicts.clear();
    else if (ctx.state.verdicts.has(key)) ctx.state.verdicts.delete(key);
    else ctx.state.verdicts.add(key);
  };
  on('search-input', 'input', (e) => { ctx.state.query = e.target.value; hooks.onRender(); });
  const setSort = (e) => { ctx.state.sort = e.target.value; hooks.onRender(); };
  on('sort-select', 'change', setSort);
  on('mobile-sort', 'change', setSort);
  on('mobile-category', 'change', (e) => { ctx.state.category = e.target.value; hooks.onRender(); });
  on('mobile-store', 'change', (e) => { ctx.state.store = e.target.value; hooks.onRender(); });
  on('mobile-discount', 'change', (e) => { ctx.state.minDiscount = Number(e.target.value) || 0; hooks.onRender(); });
  on('masthead-stats', 'click', (e) => {
    if (e.target.closest('[data-saved-toggle]')) { ctx.state.savedOnly = !ctx.state.savedOnly; hooks.onRender(); }
  });
  on('trap-watch', 'click', (e) => {
    if (!e.target.closest('[data-show-traps]')) return;
    ctx.state.verdicts = new Set(['inflated-msrp', 'routine-sale']);
    ctx.state.sort = 'warnings';
    hooks.onRender();
  });
  on('filter-rail', 'click', (e) => {
    const t = e.target.closest('[data-action]');
    if (!t) return;
    const act = t.getAttribute('data-action');
    const val = t.getAttribute('data-value');
    if (act === 'verdict') toggleVerdict(val);
    else if (act === 'discount') ctx.state.minDiscount = Number(val) || 0;
    else if (act === 'category') ctx.state.category = val;
    else if (act === 'store') ctx.state.store = val;
    else if (act === 'compare-only') ctx.state.compareOnly = !ctx.state.compareOnly;
    else if (act === 'promo-only') ctx.state.promoOnly = !ctx.state.promoOnly;
    else if (act === 'reset') ctx.state = ctx.mods.query.createInitialFilters();
    hooks.onRender();
  });
  on('mobile-verdicts', 'click', (e) => {
    const btn = e.target.closest('[data-verdict]');
    if (btn) { toggleVerdict(btn.getAttribute('data-verdict')); hooks.onRender(); }
  });
  on('active-chips', 'click', (e) => {
    const btn = e.target.closest('[data-remove]');
    if (!btn) return;
    const key = btn.getAttribute('data-remove');
    if (key === 'all') ctx.state = ctx.mods.query.createInitialFilters();
    else if (key === 'query') ctx.state.query = '';
    else if (key === 'verdict') ctx.state.verdicts.delete(btn.getAttribute('data-value'));
    else if (key === 'discount') ctx.state.minDiscount = 0;
    else if (key === 'category') ctx.state.category = 'all';
    else if (key === 'store') ctx.state.store = 'all';
    else if (key === 'compare-only') ctx.state.compareOnly = false;
    else if (key === 'promo-only') ctx.state.promoOnly = false;
    else if (key === 'saved-only') ctx.state.savedOnly = false;
    hooks.onRender();
  });
  on('deals-list', 'click', (e) => {
    const cp = e.target.closest('[data-copy-code]');
    if (cp) {
      e.stopPropagation();
      const code = cp.getAttribute('data-copy-code');
      if (navigator.clipboard) navigator.clipboard.writeText(code).catch(() => {});
      const prev = cp.textContent;
      cp.textContent = `COPIED ${code}`;
      setTimeout(() => { cp.textContent = prev; }, 1200);
      return;
    }
    const sv = e.target.closest('[data-save-id]');
    if (sv) {
      e.stopPropagation();
      const id = sv.getAttribute('data-save-id');
      if (ctx.saved.has(id)) ctx.saved.delete(id);
      else ctx.saved.add(id);
      try { localStorage.setItem('tagfloor-saved', JSON.stringify([...ctx.saved])); } catch {}
      hooks.onRender();
      return;
    }
    const au = e.target.closest('[data-audit-id]');
    if (au) { e.preventDefault(); hooks.onOpenAudit(au.getAttribute('data-audit-id')); return; }
    if (e.target.closest('[data-reset-empty]')) { ctx.state = ctx.mods.query.createInitialFilters(); hooks.onRender(); }
  });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ctx.openId) hooks.onCloseAudit(); });
  window.addEventListener('hashchange', hooks.onHashChange);
}

export function loadSavedIds() {
  try { return new Set(JSON.parse(localStorage.getItem('tagfloor-saved') || '[]')); } catch { return new Set(); }
}

export function ensureBoardExtras() {
  if (document.getElementById('board-extra-css')) return;
  const s = document.createElement('style');
  s.id = 'board-extra-css';
  s.textContent = BOARD_EXTRA_CSS;
  document.head.append(s);
}

function renderMobileControls(state, facets, categories) {
  const byId = (id) => document.getElementById(id);
  const pills = [
    { key: 'all', label: `All ${facets.verdicts.all}`, on: state.verdicts.size === 0 },
    { key: 'all-time-low', label: `ATL ${facets.verdicts['all-time-low']}`, on: state.verdicts.has('all-time-low') },
    { key: 'strong-buy', label: `Strong ${facets.verdicts['strong-buy']}`, on: state.verdicts.has('strong-buy') },
    { key: 'routine-sale', label: `Routine ${facets.verdicts['routine-sale']}`, on: state.verdicts.has('routine-sale') },
    { key: 'inflated-msrp', label: `Traps ${facets.verdicts['inflated-msrp']}`, on: state.verdicts.has('inflated-msrp') },
  ];
  byId('mobile-verdicts').innerHTML = pills.map((p) => (
    `<button type="button" class="mchip${p.on ? ' is-active' : ''}" data-verdict="${p.key}">${escapeHtml(p.label)}</button>`
  )).join('');
  byId('mobile-category').innerHTML = [
    renderSelectOption('all', 'All Categories', state.category),
    ...categories.map((c) => renderSelectOption(c, `${c} (${facets.categories[c] || 0})`, state.category)),
  ].join('');
  byId('mobile-store').innerHTML = [
    renderSelectOption('all', 'All Stores', state.store),
    ...MAJOR_RETAILERS.map((r) => renderSelectOption(r, `${r} (${facets.stores[r] || 0})`, state.store)),
    renderSelectOption('other', `Specialty (${facets.stores.other || 0})`, state.store),
  ].join('');
  byId('mobile-discount').innerHTML = DISCOUNT_STEPS.map((s) => (
    renderSelectOption(s, s ? `${s}%+ Off` : 'Any % Off', state.minDiscount)
  )).join('');
}

function renderActiveChips(container, state, shownCount, totalCount) {
  const chips = [];
  if (state.query.trim()) chips.push({ key: 'query', val: '', label: `"${state.query.trim()}"` });
  for (const v of state.verdicts) chips.push({ key: 'verdict', val: v, label: VERDICT_META[v]?.label || v });
  if (state.minDiscount > 0) chips.push({ key: 'discount', val: '', label: `${state.minDiscount}%+` });
  if (state.category !== 'all') chips.push({ key: 'category', val: '', label: state.category });
  if (state.store !== 'all') chips.push({ key: 'store', val: '', label: state.store === 'other' ? 'Specialty' : state.store });
  if (state.compareOnly) chips.push({ key: 'compare-only', val: '', label: 'Multi-Store' });
  if (state.promoOnly) chips.push({ key: 'promo-only', val: '', label: 'Promo Codes' });
  if (state.savedOnly) chips.push({ key: 'saved-only', val: '', label: 'Saved' });
  if (!chips.length) { container.hidden = true; container.innerHTML = ''; return; }
  container.hidden = false;
  container.innerHTML = [
    `<span class="chip-count">${shownCount}/${totalCount} shown</span>`,
    ...chips.map((c) => `<button type="button" class="active-chip" data-remove="${c.key}" data-value="${escapeHtml(c.val)}">${escapeHtml(c.label)} ×</button>`),
    '<button type="button" class="active-chip chip-clear" data-remove="all">Clear</button>',
  ].join('');
}

function shortTitle(title) {
  if (title.length <= 38) return title;
  return title.slice(0, 38).replace(/\s+\S*$/, '');
}

function renderFacetButton(action, value, label, count, isActive, extra = '') {
  return `<button type="button" class="rail-btn ${extra}${isActive ? ' is-active' : ''}" data-action="${action}" data-value="${escapeHtml(value)}"><span class="rail-label">${label}</span><span class="rail-count">${count}</span></button>`;
}
function renderFacetSection(heading, body, extra = '') {
  return `<section class="rail-section"><div class="rail-heading"><span>${heading}</span>${extra}</div>${body}</section>`;
}
function renderSwitch(action, label, active) {
  return `<button type="button" class="compare-toggle${active ? ' is-active' : ''}" data-action="${action}" aria-pressed="${active}"><span>${label}</span><span class="switch-track"><span class="switch-knob"></span></span></button>`;
}
function renderSelectOption(value, label, cur) {
  return `<option value="${escapeHtml(value)}"${String(cur) === String(value) ? ' selected' : ''}>${escapeHtml(label)}</option>`;
}

function shortPerkTag(offer) {
  const n = offer.note || '';
  if (/circle/i.test(n)) return 'w/ 5% Circle';
  const gc = n.match(/\+\$\d+[^().,]*/);
  if (gc) return `w/ ${gc[0].trim()}`;
  return 'net';
}

function renderCompareStrip(deal) {
  if (deal.storeCount >= 2) {
    const best = deal.bestOffer;
    const next = deal.sortedOffers[1];
    const spread = next ? Number((next.netPrice - best.netPrice).toFixed(2)) : 0;
    const spreadNote = spread >= 2 ? ` (saves ${formatMoney(spread)})` : '';
    const items = deal.sortedOffers.map((o, i) => {
      const txt = o.hasPerk
        ? `${o.store} ${formatMoney(o.netPrice)} ${shortPerkTag(o)}`
        : `${o.store} ${formatMoney(o.price)}`;
      return i === 0
        ? `<strong class="cmp-best">${escapeHtml(txt)}${escapeHtml(spreadNote)}</strong>`
        : `<span class="cmp-alt">${escapeHtml(txt)}</span>`;
    });
    return `<div class="compare-strip" data-audit-id="${escapeHtml(deal.id)}"><span class="cmp-kicker">Best of ${deal.storeCount}:</span> ${items.join(' <span class="cmp-sep">·</span> ')}</div>`;
  }
  const diff = Number((deal.price - deal.allTimeLow).toFixed(2));
  const msg = diff <= 0.05
    ? `At all-time low (${formatMoney(deal.allTimeLow)}) · Street ${formatMoney(deal.typicalPrice)}`
    : `${formatMoney(diff)} above low (${formatMoney(deal.allTimeLow)}) · Street ${formatMoney(deal.typicalPrice)}`;
  return `<div class="compare-strip strip-muted" data-audit-id="${escapeHtml(deal.id)}"><span class="cmp-kicker">Floor:</span> <span>${escapeHtml(msg)}</span></div>`;
}

function renderPriceSubline(deal, active) {
  if (deal.verdict === 'inflated-msrp') {
    const over = Number((active.price - deal.allTimeLow).toFixed(2));
    return over > 5
      ? `<span class="sub-warn">+${formatMoney(over)} above low</span>`
      : `<span class="sub-warn">Street ${formatMoney(deal.typicalPrice)} · Inflated</span>`;
  }
  if (active.offer.hasPerk) return `<span class="sub-good">${formatMoney(active.offer.netPrice)} net after perk</span>`;
  const vsStreet = Number((deal.typicalPrice - active.price).toFixed(2));
  if (vsStreet > 1) return `<span class="sub-muted">Save ${formatMoney(vsStreet)} vs ${formatMoney(deal.typicalPrice)} street</span>`;
  return `<span class="sub-muted">Save ${formatMoney(deal.wasPrice - active.price)} off list</span>`;
}

const BOARD_EXTRA_CSS = `
.new-today{background:#faf5ff;border:1px solid #e9d5ff;border-left:4px solid #7c3aed;border-radius:8px;padding:5px 10px 6px;margin-bottom:6px}
.new-today[hidden]{display:none}
.nt-head{display:flex;align-items:baseline;gap:7px;margin-bottom:4px}
.nt-kicker{background:#7c3aed;color:#fff;font-size:9.5px;font-weight:900;padding:2px 6px;border-radius:4px;white-space:nowrap;letter-spacing:.03em}
.nt-sub{font-size:11px;color:#581c87;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nt-row{display:flex;flex-wrap:wrap;gap:5px}
.nt-chip{display:inline-flex;align-items:center;gap:5px;border:1px solid #ddd6fe;background:#fff;border-radius:999px;padding:2px 8px 2px 3px;font-size:11px;color:#1e1b4b;text-decoration:none;max-width:100%}
.nt-chip:hover{border-color:#7c3aed}
.nt-new{background:#7c3aed;color:#fff;font-size:8.5px;font-weight:900;padding:1.5px 5px;border-radius:999px;letter-spacing:.03em}
.nt-title{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:210px;font-weight:700}
.nt-price{font-weight:900;font-variant-numeric:tabular-nums}
.nt-pct{color:#c2410c;font-weight:900;font-variant-numeric:tabular-nums}
.dot{width:6.5px;height:6.5px;border-radius:50%;display:inline-block;flex-shrink:0}
.dot-atl{background:#059669}.dot-strong{background:#0d9488}.dot-routine{background:#d97706}.dot-inflated,.dot-trap{background:#dc2626}.dot-cmp{background:#ea580c}.dot-code{background:#eab308}.dot-new{background:#7c3aed}
.rail-reset{border:0;background:none;color:#ea580c;font-size:10.5px;font-weight:800;cursor:pointer;padding:0}
.rail-btn.tone-atl.is-active{background:#ecfdf5;border-color:#6ee7b7;color:#065f46}
.rail-btn.tone-strong.is-active{background:#f0fdfa;border-color:#5eead4;color:#115e59}
.rail-btn.tone-routine.is-active{background:#fffbeb;border-color:#fcd34d;color:#92400e}
.rail-btn.tone-inflated.is-active{background:#fef2f2;border-color:#fca5a5;color:#991b1b}
.rail-btn.is-active .rail-count{color:inherit}
.discount-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:2px}
.disc-btn{border:1px solid #e2e0d8;background:#f8fafc;color:#334155;border-radius:4px;padding:3px 0;font-size:10px;font-weight:800;cursor:pointer}
.disc-btn.is-active{background:#121419;border-color:#121419;color:#fff}
.compare-toggle{display:flex;align-items:center;justify-content:space-between;width:100%;border:1px solid #e2e0d8;background:#f8fafc;border-radius:6px;padding:4px 7px;font-size:11px;font-weight:800;color:#111318;cursor:pointer}
.compare-toggle.is-active{background:#fff7ed;border-color:#fdba74;color:#9a3412}
.switch-track{width:25px;height:13px;border-radius:999px;background:#cbd5e1;position:relative;flex-shrink:0}
.switch-knob{position:absolute;top:1.5px;left:1.5px;width:10px;height:10px;border-radius:50%;background:#fff;transition:transform .12s}
.compare-toggle.is-active .switch-track{background:#ea580c}.compare-toggle.is-active .switch-knob{transform:translateX(12px)}
.toggles-stack{display:flex;flex-direction:column;gap:4px}
.saved-pill{cursor:pointer;color:#fde68a}.saved-pill.is-active{background:#ea580c;border-color:#ea580c;color:#fff}
.active-chips{display:flex;flex-wrap:wrap;align-items:center;gap:4px}.active-chips[hidden]{display:none}
.chip-count{background:#fff;border:1px solid #cbd5e1;color:#111318;border-radius:999px;padding:1.5px 8px;font-size:10.5px;font-weight:900;font-variant-numeric:tabular-nums}
.active-chip{border:1px solid #334155;background:#121419;color:#fff;border-radius:999px;padding:1.5px 8px;font-size:10.5px;font-weight:700;cursor:pointer}
.chip-clear{background:#fff7ed;border-color:#fdba74;color:#9a3412}
.trap-watch{display:flex;align-items:center;gap:8px;background:#fef2f2;border:1px solid #fecaca;border-left:4px solid #dc2626;border-radius:8px;padding:4.5px 10px;font-size:11.5px;color:#7f1d1d}.trap-watch[hidden]{display:none}
.tw-badge{background:#dc2626;color:#fff;font-size:9.5px;font-weight:900;padding:2px 6px;border-radius:4px;white-space:nowrap}
.tw-copy{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tw-btn{border:1px solid #fca5a5;background:#fff;color:#991b1b;font-size:10.5px;font-weight:800;padding:2.5px 8px;border-radius:5px;cursor:pointer;white-space:nowrap}
.row-atl{border-left-color:#059669;--rbg:#ecfdf5;--rbd:#6ee7b7;--rtx:#065f46}
.row-strong{border-left-color:#0d9488;--rbg:#f0fdfa;--rbd:#5eead4;--rtx:#115e59}
.row-routine{border-left-color:#d97706;--rbg:#fffbeb;--rbd:#fcd34d;--rtx:#92400e}
.row-inflated{border-left-color:#dc2626;--rbg:#fef2f2;--rbd:#fca5a5;--rtx:#991b1b}
.cat-icon-box{display:inline-flex;align-items:center;justify-content:center;width:23px;height:23px;border-radius:6px;flex-shrink:0}
.icon-atl{background:#ecfdf5;color:#059669}.icon-strong{background:#f0fdfa;color:#0d9488}.icon-routine{background:#fffbeb;color:#d97706}.icon-inflated{background:#fef2f2;color:#dc2626}
.cat-svg{width:15px;height:15px}.mini-spark{display:block;margin-top:1px}
.store-badge,.verdict-pill,.code-pill,.new-pill{font-size:9.5px;font-weight:800;padding:1.5px 6px;border-radius:4px;white-space:nowrap;flex-shrink:0}
.new-pill{background:#7c3aed;color:#fff;letter-spacing:.03em}
.store-badge{background:#121419;color:#fff}
.code-pill{border:0;background:#18181b;color:#fde047;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;cursor:pointer}
.verdict-pill{color:#fff;letter-spacing:.03em}.pill-atl{background:#059669}.pill-strong{background:#0d9488}.pill-routine{background:#d97706}.pill-inflated{background:#dc2626}
.compare-strip{background:#f0fdf4;border:1px solid #bbf7d0;border-radius:5px;padding:1.5px 7px;font-size:11px;color:#166534;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer;font-variant-numeric:tabular-nums}
.compare-strip.strip-muted{background:#f8fafc;border-color:#e2e8f0;color:#475569}
.cmp-kicker{font-weight:900}.cmp-best{font-weight:800;color:#065f46}.cmp-alt{color:#475569;font-weight:600}.cmp-sep{color:#94a3b8}.meta-dot{color:#cbd5e1}
.pct-pill{font-size:10.5px;font-weight:900;padding:1px 5px;border-radius:4px;font-variant-numeric:tabular-nums}
.pct-atl,.pct-strong{background:#fff7ed;color:#c2410c;border:1px solid #fed7aa}.pct-routine{background:#fffbeb;color:#92400e;border:1px solid #fcd34d}.pct-inflated{background:#fef2f2;color:#991b1b;border:1px solid #fca5a5}
.sub-good{font-size:10.5px;font-weight:800;color:#065f46}.sub-muted{font-size:10.5px;font-weight:700;color:#4b5563}.sub-warn{font-size:10.5px;font-weight:800;color:#991b1b}
.btn-buy-muted{background:#334155;border-color:#334155}
.btn-save{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:6px;border:1px solid #cbd5e1;background:#fff;color:#64748b;font-size:13.5px;cursor:pointer;padding:0}
.btn-save.is-saved{background:#fffbeb;border-color:#f59e0b;color:#d97706}
.empty-panel{background:#fff;border:1.5px dashed #cbd5e1;border-radius:10px;padding:24px;text-align:center}
@media(max-width:860px){
  .trap-watch{display:none}
  .new-today{display:none}
  .mobile-verdicts{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:3px}
  .mchip{border:1px solid #e2e0d8;background:#fff;color:#1f2937;border-radius:999px;padding:3px 2px;font-size:10px;font-weight:800;text-align:center;white-space:nowrap}
  .mchip.is-active{background:#121419;border-color:#121419;color:#fff}
  .mobile-selects{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}
  .mobile-selects select{width:100%;height:29px;padding:0 5px;border:1px solid #cbd5e1;border-radius:6px;background:#fff;font-size:11px;font-weight:700;min-width:0}
  .mobile-score{display:inline-flex;font-size:9.5px;font-weight:900;padding:1.5px 5px;border-radius:4px;color:#fff}
  .compare-strip{white-space:normal;line-height:1.3}
  .btn-save{height:30px;width:32px}
}
`;
