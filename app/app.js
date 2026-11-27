// FloorCheck controller: boots fast shell, lazy-loads verified deals & comparison drawer,
// manages search, multi-facet filtering, sorting, and shareable hash routes.

import {
  DEFAULT_FILTERS,
  collectFacetCounts,
  describeActiveFilters,
  filterDeals,
  sortDeals,
} from './filters.js';
import {
  populateSelectOptions,
  renderActiveChips,
  renderDealCards,
  renderKpiStrip,
} from './render.js';
import { formatCheckedUtc } from './verdict.js';

const state = { ...DEFAULT_FILTERS };
let catalog = [];
let facetCounts = null;
let compareModulePromise = null;

const els = {
  kpiStrip: document.getElementById('kpi-strip'),
  searchInput: document.getElementById('search-input'),
  categorySelect: document.getElementById('category-select'),
  storeSelect: document.getElementById('store-select'),
  discountSelect: document.getElementById('discount-select'),
  verdictSelect: document.getElementById('verdict-select'),
  sortSelect: document.getElementById('sort-select'),
  activeChips: document.getElementById('active-chips'),
  resultsSummary: document.getElementById('results-summary'),
  dealsGrid: document.getElementById('deals-grid'),
  auditDrawer: document.getElementById('audit-drawer'),
  batchStamp: document.getElementById('batch-stamp'),
};

export function applyStateToControls() {
  els.searchInput.value = state.query;
  els.categorySelect.value = state.category;
  els.storeSelect.value = state.store;
  els.discountSelect.value = String(state.minDiscount);
  els.verdictSelect.value = state.verdict;
  els.sortSelect.value = state.sort;
}

export function renderBoard() {
  if (!facetCounts) return;
  const filtered = sortDeals(filterDeals(catalog, state), state.sort, state.verdict);
  renderKpiStrip(els.kpiStrip, facetCounts, state);
  renderActiveChips(els.activeChips, describeActiveFilters(state));

  const comparedVisible = filtered.filter((d) => d.offers && d.offers.length >= 2).length;
  els.resultsSummary.textContent = `Showing ${filtered.length} of ${catalog.length} verified deals (${comparedVisible} cross-store compared)`;
  renderDealCards(els.dealsGrid, filtered, openDealAudit);
}

export async function openDealAudit(dealId) {
  const deal = catalog.find((d) => d.id === dealId);
  if (!deal) return;
  if (!compareModulePromise) compareModulePromise = import('./compare.js');
  const { renderDealAuditDrawer } = await compareModulePromise;
  if (location.hash !== `#deal/${deal.id}`) history.replaceState(null, '', `#deal/${deal.id}`);
  renderDealAuditDrawer(els.auditDrawer, deal, closeDealAudit);
}

export function closeDealAudit() {
  els.auditDrawer.hidden = true;
  els.auditDrawer.replaceChildren();
  if (location.hash.startsWith('#deal/')) history.replaceState(null, '', '#/');
}

export function bindControlEvents() {
  els.searchInput.addEventListener('input', (e) => { state.query = e.target.value; renderBoard(); });
  els.categorySelect.addEventListener('change', (e) => { state.category = e.target.value; renderBoard(); });
  els.storeSelect.addEventListener('change', (e) => { state.store = e.target.value; renderBoard(); });
  els.discountSelect.addEventListener('change', (e) => { state.minDiscount = Number(e.target.value) || 0; renderBoard(); });
  els.verdictSelect.addEventListener('change', (e) => { state.verdict = e.target.value; renderBoard(); });
  els.sortSelect.addEventListener('change', (e) => { state.sort = e.target.value; renderBoard(); });

  els.kpiStrip.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-kpi]');
    if (!btn) return;
    const key = btn.getAttribute('data-kpi');
    if (key === 'all') { state.verdict = 'all'; state.compareOnly = false; }
    else if (key === 'compare') { state.compareOnly = !state.compareOnly; }
    else { state.verdict = state.verdict === key ? 'all' : key; }
    applyStateToControls();
    renderBoard();
  });

  els.activeChips.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-clear-key]');
    if (!btn) return;
    const key = btn.getAttribute('data-clear-key');
    if (key === 'all') Object.assign(state, DEFAULT_FILTERS);
    else if (key === 'minDiscount') state.minDiscount = 0;
    else if (key === 'compareOnly') state.compareOnly = false;
    else if (key === 'query') state.query = '';
    else state[key] = 'all';
    applyStateToControls();
    renderBoard();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !els.auditDrawer.hidden) closeDealAudit();
  });
  window.addEventListener('hashchange', syncHashRoute);
}

export function syncHashRoute() {
  const hash = location.hash || '#/';
  if (hash.startsWith('#deal/')) openDealAudit(hash.slice('#deal/'.length));
  else if (!els.auditDrawer.hidden) closeDealAudit();
}

export async function initFloorCheck() {
  bindControlEvents();
  const { CATALOG_META, VERIFIED_DEALS } = await import('./data/deals.js');
  catalog = VERIFIED_DEALS;
  facetCounts = collectFacetCounts(catalog);
  els.batchStamp.textContent = `Checked ${formatCheckedUtc(CATALOG_META.checkedBatchUtc)} · ${catalog.length} Real Deals`;
  populateSelectOptions(els.categorySelect, facetCounts.categories, 'All Categories', state.category);
  populateSelectOptions(els.storeSelect, facetCounts.stores, 'All Stores', state.store);
  applyStateToControls();
  renderBoard();
  syncHashRoute();
}

initFloorCheck();
