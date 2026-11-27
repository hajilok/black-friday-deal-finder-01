// TagFloor entrypoint: minimal first-load bootstrapper that loads modular scoring,
// filtering, board rendering, verified catalog, and on-demand comparison drawer via import().

const byId = (id) => document.getElementById(id);

let deals = [];
let dealMap = new Map();
let categories = [];
let state = null;
let modules = null;
let auditModPromise = null;
let openAuditId = null;

const dom = {
  mastheadStats: byId('masthead-stats'),
  filterRail: byId('filter-rail'),
  searchInput: byId('search-input'),
  sortSelect: byId('sort-select'),
  resultsCount: byId('results-count'),
  mobileVerdicts: byId('mobile-verdicts'),
  mobileCategory: byId('mobile-category'),
  mobileStore: byId('mobile-store'),
  mobileDiscount: byId('mobile-discount'),
  mobileSort: byId('mobile-sort'),
  activeChips: byId('active-chips'),
  dealsList: byId('deals-list'),
  auditBackdrop: byId('audit-backdrop'),
};

export function syncControlsFromState() {
  dom.searchInput.value = state.query;
  dom.sortSelect.value = state.sort;
  dom.mobileSort.value = state.sort;
}

export function renderView() {
  if (!modules) return;
  const { query, board } = modules;
  const facets = query.computeFacetCounts(deals, state, categories);
  const visible = query.filterAndSortDeals(deals, state);

  board.renderFilterRail(dom.filterRail, state, facets, categories);
  board.renderMobileControls(dom, state, facets, categories);
  board.renderActiveChips(dom.activeChips, state);
  dom.resultsCount.textContent = `Showing ${visible.length} of ${deals.length}`;
  board.renderDealRows(dom.dealsList, visible);
}

export async function openDealAudit(dealId) {
  const deal = dealMap.get(dealId);
  if (!deal) return;
  openAuditId = deal.id;
  if (!auditModPromise) auditModPromise = import('./audit.js');
  const auditMod = await auditModPromise;
  if (location.hash !== `#deal/${deal.id}`) {
    history.replaceState(null, '', `#deal/${deal.id}`);
  }
  auditMod.renderAuditDrawer(dom.auditBackdrop, deal, closeDealAudit);
}

export function closeDealAudit() {
  openAuditId = null;
  dom.auditBackdrop.hidden = true;
  dom.auditBackdrop.replaceChildren();
  if (location.hash.startsWith('#deal/')) {
    history.replaceState(null, '', '#/');
  }
}

export function resetAllFilters() {
  state = modules.query.createInitialFilters();
  syncControlsFromState();
  renderView();
}

function toggleVerdict(verdictKey) {
  if (verdictKey === 'all') {
    state.verdicts.clear();
  } else if (verdictKey === 'warnings') {
    const bothOn = state.verdicts.has('inflated-msrp') && state.verdicts.has('routine-sale') && state.verdicts.size === 2;
    state.verdicts.clear();
    if (!bothOn) {
      state.verdicts.add('inflated-msrp');
      state.verdicts.add('routine-sale');
      state.sort = 'warnings';
    } else if (state.sort === 'warnings') {
      state.sort = 'score';
    }
  } else if (state.verdicts.has(verdictKey)) {
    state.verdicts.delete(verdictKey);
  } else {
    state.verdicts.add(verdictKey);
  }
  syncControlsFromState();
  renderView();
}

export function bindInteractionHandlers() {
  dom.searchInput.addEventListener('input', (e) => {
    state.query = e.target.value;
    renderView();
  });

  const handleSort = (e) => {
    state.sort = e.target.value;
    syncControlsFromState();
    renderView();
  };
  dom.sortSelect.addEventListener('change', handleSort);
  dom.mobileSort.addEventListener('change', handleSort);

  dom.mobileCategory.addEventListener('change', (e) => {
    state.category = e.target.value;
    renderView();
  });
  dom.mobileStore.addEventListener('change', (e) => {
    state.store = e.target.value;
    renderView();
  });
  dom.mobileDiscount.addEventListener('change', (e) => {
    state.minDiscount = Number(e.target.value) || 0;
    renderView();
  });

  dom.filterRail.addEventListener('click', (e) => {
    const target = e.target.closest('[data-action]');
    if (!target) return;
    const action = target.getAttribute('data-action');
    const val = target.getAttribute('data-value');
    if (action === 'verdict') toggleVerdict(val);
    else if (action === 'discount') { state.minDiscount = Number(val) || 0; renderView(); }
    else if (action === 'category') { state.category = val; renderView(); }
    else if (action === 'store') { state.store = val; renderView(); }
    else if (action === 'compare-only') { state.compareOnly = !state.compareOnly; renderView(); }
    else if (action === 'reset') resetAllFilters();
  });

  dom.mobileVerdicts.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-verdict]');
    if (btn) toggleVerdict(btn.getAttribute('data-verdict'));
  });

  dom.activeChips.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-remove]');
    if (!btn) return;
    const key = btn.getAttribute('data-remove');
    const val = btn.getAttribute('data-value');
    if (key === 'all') { resetAllFilters(); return; }
    if (key === 'query') state.query = '';
    else if (key === 'verdict') state.verdicts.delete(val);
    else if (key === 'discount') state.minDiscount = 0;
    else if (key === 'category') state.category = 'all';
    else if (key === 'store') state.store = 'all';
    else if (key === 'compare-only') state.compareOnly = false;
    syncControlsFromState();
    renderView();
  });

  dom.dealsList.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-audit-id]');
    if (trigger) {
      e.preventDefault();
      openDealAudit(trigger.getAttribute('data-audit-id'));
      return;
    }
    if (e.target.closest('[data-reset-empty]')) resetAllFilters();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && openAuditId) closeDealAudit();
  });

  window.addEventListener('hashchange', syncHashRoute);
}

export function syncHashRoute() {
  const hash = location.hash || '#/';
  if (hash.startsWith('#deal/')) openDealAudit(hash.slice('#deal/'.length));
  else if (openAuditId) closeDealAudit();
}

export async function initTagFloor() {
  const [dataMod, scoringMod, queryMod, boardMod] = await Promise.all([
    import('./data/deals.js'),
    import('./scoring.js'),
    import('./query.js'),
    import('./board.js'),
  ]);

  modules = { scoring: scoringMod, query: queryMod, board: boardMod };
  deals = dataMod.VERIFIED_DEALS.map((raw) => scoringMod.enrichDealRecord(raw));
  dealMap = new Map(deals.map((d) => [d.id, d]));
  categories = [...new Set(deals.map((d) => d.category))];
  state = queryMod.createInitialFilters();

  boardMod.renderMastheadStats(dom.mastheadStats, deals, dataMod.CATALOG_META.checkedBatchUtc);
  bindInteractionHandlers();
  syncControlsFromState();
  renderView();
  syncHashRoute();
}

initTagFloor();
