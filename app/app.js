// TagFloor lean bootstrapper (3-file first load); loads all domain modules via literal import().

export async function initTagFloor() {
  const [dataMod, scoringMod, queryMod, boardMod, iconsMod] = await Promise.all([
    import('./data/deals.js'),
    import('./scoring.js'),
    import('./query.js'),
    import('./board.js'),
    import('./icons.js'),
  ]);
  const ctx = {
    deals: dataMod.VERIFIED_DEALS.map((raw) => scoringMod.enrichDealRecord(raw)),
    checkedUtc: dataMod.CATALOG_META.checkedBatchUtc,
    state: queryMod.createInitialFilters(),
    saved: boardMod.loadSavedIds(),
    mods: { scoring: scoringMod, query: queryMod, board: boardMod, icons: iconsMod },
    auditPromise: null,
    openId: null,
  };
  ctx.dealMap = new Map(ctx.deals.map((d) => [d.id, d]));
  ctx.categories = [...new Set(ctx.deals.map((d) => d.category))];
  boardMod.ensureBoardExtras();
  boardMod.bindBoardEvents(ctx, {
    onRender: () => renderBoard(ctx),
    onOpenAudit: (id) => openDealAudit(ctx, id),
    onCloseAudit: () => closeDealAudit(ctx),
    onHashChange: () => syncHashRoute(ctx),
  });
  renderBoard(ctx);
  syncHashRoute(ctx);
}

export function renderBoard(ctx) {
  const { query, board, icons } = ctx.mods;
  const facets = query.computeFacetCounts(ctx.deals, ctx.state, ctx.categories, ctx.saved);
  const visible = query.filterAndSortDeals(ctx.deals, ctx.state, ctx.saved);
  board.renderAllPanels(ctx, facets, visible, icons);
}

export async function openDealAudit(ctx, dealId) {
  const deal = ctx.dealMap.get(dealId);
  if (!deal) return;
  ctx.openId = deal.id;
  if (!ctx.auditPromise) ctx.auditPromise = import('./audit.js');
  const auditMod = await ctx.auditPromise;
  if (location.hash !== `#deal/${deal.id}`) history.replaceState(null, '', `#deal/${deal.id}`);
  auditMod.renderAuditDrawer(document.getElementById('audit-backdrop'), deal, ctx.mods.icons, () => closeDealAudit(ctx));
  document.body.classList.add('audit-open');
}

export function closeDealAudit(ctx) {
  ctx.openId = null;
  document.body.classList.remove('audit-open');
  const el = document.getElementById('audit-backdrop');
  el.hidden = true;
  el.replaceChildren();
  if (location.hash.startsWith('#deal/')) history.replaceState(null, '', '#/');
}

function syncHashRoute(ctx) {
  const hash = location.hash || '#/';
  if (hash.startsWith('#deal/')) openDealAudit(ctx, hash.slice(6));
  else if (ctx.openId) closeDealAudit(ctx);
}

initTagFloor();
