// Lazy-loaded Audit Drawer with truthful inline-SVG 4-point price history chart,
// multi-store comparison table, promo-code copy, and verification log.

import { escapeHtml } from './board.js';
import { formatMoney } from './scoring.js';

export function renderAuditDrawer(backdropEl, deal, icons, onClose) {
  ensureAuditStyles();
  const best = deal.bestOffer;
  const hasNetPerk = best.hasPerk && best.netPrice < deal.price - 0.5;
  const cashDelta = deal.price - deal.typicalPrice;
  const netDelta = best.netPrice - deal.typicalPrice;
  const kpiLabel = hasNetPerk ? 'vs Street (Net)' : 'vs Street Avg';
  const kpiVal = hasNetPerk
    ? `${netDelta <= 0 ? '-' : '+'}${formatMoney(Math.abs(netDelta))}`
    : `${cashDelta <= 0 ? '-' : '+'}${formatMoney(Math.abs(cashDelta))}`;

  backdropEl.innerHTML = `<aside class="audit-drawer" role="dialog" aria-modal="true" aria-label="${escapeHtml(deal.title)}">
    <header class="drawer-head">
      <div>
        <div class="drawer-kicker">
          <span class="verdict-pill pill-${deal.meta.tone}">${deal.meta.badge}</span>
          <span class="drawer-score">Score ${deal.floorScore}/99</span>
          <span class="drawer-model">${escapeHtml(deal.category)} · ${escapeHtml(deal.model)}</span>
        </div>
        <h2 class="drawer-title">${escapeHtml(deal.title)}</h2>
      </div>
      <button type="button" class="drawer-close" aria-label="Close audit">×</button>
    </header>

    <div class="drawer-body">
      <div class="drawer-hero">
        <div class="drawer-price-main">
          <strong class="drawer-price">${formatMoney(deal.price)}</strong>
          <span class="drawer-was">${formatMoney(deal.wasPrice)}</span>
          <span class="pct-pill pct-${deal.meta.tone}">-${deal.listPct}%</span>
        </div>
        <div class="drawer-kpis">
          <div class="dkpi"><span>Cash Low</span><strong>${formatMoney(deal.allTimeLow)}</strong></div>
          <div class="dkpi"><span>Street Avg</span><strong>${formatMoney(deal.typicalPrice)}</strong></div>
          <div class="dkpi"><span>${kpiLabel}</span><strong class="${netDelta <= 0 ? 'kpi-good' : 'kpi-bad'}">${kpiVal}</strong></div>
        </div>
      </div>

      ${hasNetPerk ? `<div class="net-callout">Best Net: <strong>${formatMoney(best.netPrice)}</strong> at <strong>${escapeHtml(best.store)}</strong> — ${escapeHtml(best.note)} (Cash diff: ${cashDelta <= 0 ? '-' : '+'}${formatMoney(Math.abs(cashDelta))})</div>` : ''}

      <section class="audit-block">
        <h3 class="audit-h3">Verified Price-History Benchmark</h3>
        <div class="chart-frame">${icons.renderPriceHistoryChart(deal)}</div>
      </section>

      ${renderStoreComparisonTable(deal)}

      <section class="audit-block">
        <h3 class="audit-h3">Honest Verdict &amp; Verification Log</h3>
        <p class="audit-evidence">${escapeHtml(deal.evidence)}</p>
        <div class="audit-meta-grid">
          ${deal.promoCode ? `<button type="button" class="meta-chip chip-code" data-drawer-copy="${escapeHtml(deal.promoCode)}">Promo: <strong>${escapeHtml(deal.promoCode)}</strong> · Copy</button>` : (/no code/i.test(deal.condition) ? '' : '<span class="meta-chip">No promo code needed</span>')}
          <span class="meta-chip">${escapeHtml(deal.condition)}</span>
          <span class="meta-chip">Checked ${escapeHtml(deal.checkedLabel)}</span>
          <span class="meta-chip">Source: ${escapeHtml(deal.source)}</span>
        </div>
      </section>
    </div>

    <footer class="drawer-foot">
      <a class="drawer-cta" href="${escapeHtml(best.url)}" target="_blank" rel="noopener noreferrer">
        Open Best Offer at ${escapeHtml(best.store)} (${formatMoney(best.hasPerk ? best.netPrice : best.price)}${best.hasPerk ? ' net' : ''}) ↗
      </a>
    </footer>
  </aside>`;

  backdropEl.hidden = false;
  backdropEl.querySelector('.drawer-close').addEventListener('click', onClose);
  const copyBtn = backdropEl.querySelector('[data-drawer-copy]');
  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      const code = copyBtn.getAttribute('data-drawer-copy');
      if (navigator.clipboard) navigator.clipboard.writeText(code).catch(() => {});
      copyBtn.textContent = `Copied ${code}!`;
    });
  }
  backdropEl.onclick = (ev) => { if (ev.target === backdropEl) onClose(); };
}

export function renderStoreComparisonTable(deal) {
  const bestNet = deal.bestOffer.netPrice;
  const rows = deal.sortedOffers.map((offer, idx) => {
    const diff = Number((offer.netPrice - bestNet).toFixed(2));
    const diffCell = idx === 0
      ? '<span class="diff-best">Best</span>'
      : `<span class="diff-more">+${formatMoney(diff)}</span>`;
    return `<tr class="${idx === 0 ? 'best-row' : ''}">
      <td><strong>${escapeHtml(offer.store)}</strong>${idx === 0 ? '<span class="best-tag">BEST</span>' : ''}<div class="offer-note">${escapeHtml(offer.note || 'Standard')}</div></td>
      <td class="col-num">${formatMoney(offer.price)}</td>
      <td class="col-num">${offer.hasPerk ? formatMoney(offer.netPrice) : '—'}</td>
      <td class="col-num">${diffCell}</td>
      <td><a class="table-cta${idx === 0 ? ' cta-best' : ''}" href="${escapeHtml(offer.url)}" target="_blank" rel="noopener noreferrer">Shop ↗</a></td>
    </tr>`;
  }).join('');

  return `<section class="audit-block">
    <h3 class="audit-h3">Cross-Store Comparison (${deal.sortedOffers.length} ${deal.sortedOffers.length === 1 ? 'Store' : 'Stores'})</h3>
    <table class="audit-table">
      <thead><tr><th>Retailer</th><th class="col-num">Cash</th><th class="col-num">Net</th><th class="col-num">Diff</th><th></th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  </section>`;
}

export function ensureAuditStyles() {
  if (document.getElementById('audit-drawer-css')) return;
  const tag = document.createElement('style');
  tag.id = 'audit-drawer-css';
  tag.textContent = DRAWER_STYLES;
  document.head.append(tag);
}

const DRAWER_STYLES = `
.audit-backdrop{position:fixed;inset:0;z-index:60;background:rgba(15,23,42,.34);display:flex;justify-content:flex-end}
.audit-backdrop[hidden]{display:none}
.audit-drawer{width:min(426px,100vw);height:100%;background:#fff;box-shadow:-12px 0 34px rgba(15,23,42,.26);display:flex;flex-direction:column;overflow:hidden}
.drawer-head{background:#121419;color:#fff;padding:10px 14px;border-bottom:2px solid #ea580c;display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
.drawer-kicker{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px}
.drawer-score{font-size:11px;font-weight:800;color:#e2e8f0}
.drawer-model{font:600 10.5px ui-monospace,monospace;color:#94a3b8}
.drawer-title{margin:0;font-size:15.5px;font-weight:800;line-height:1.2}
.drawer-close{border:1px solid #334155;background:#20242d;color:#fff;width:27px;height:27px;border-radius:7px;font-size:18px;line-height:1;cursor:pointer;flex-shrink:0}
.drawer-body{flex:1;overflow-y:auto;padding:10px 14px;display:flex;flex-direction:column;gap:9px}
.drawer-hero{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.drawer-price-main{display:flex;align-items:baseline;gap:6px}
.drawer-price{font-size:24px;font-weight:900;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.drawer-was{font-size:12.5px;color:#64748b;text-decoration:line-through;font-variant-numeric:tabular-nums}
.drawer-kpis{display:flex;gap:5px}
.dkpi{background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:3px 7px;display:flex;flex-direction:column;align-items:flex-end}
.dkpi span{font-size:8.5px;font-weight:800;text-transform:uppercase;color:#64748b}
.dkpi strong{font-size:12px;font-weight:900;font-variant-numeric:tabular-nums}
.kpi-good{color:#065f46}.kpi-bad{color:#b91c1c}
.net-callout{background:#ecfdf5;border:1px solid #6ee7b7;color:#065f46;padding:5px 8px;border-radius:6px;font-size:11px;font-weight:600}
.audit-block{border-top:1px solid #e5e7eb;padding-top:8px}
.audit-h3{margin:0 0 5px;font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:.05em;color:#475569}
.chart-frame{background:#fafaf8;border:1px solid #e5e7eb;border-radius:8px;padding:4px 4px 2px}
.svg-val{font:800 11px -apple-system,BlinkMacSystemFont,sans-serif;fill:#111318}
.svg-lbl{font:700 9.5px -apple-system,BlinkMacSystemFont,sans-serif;fill:#64748b}
.audit-table{width:100%;border-collapse:collapse;font-size:11.5px}
.audit-table th{text-align:left;font-size:9.5px;text-transform:uppercase;color:#64748b;padding:3px 4px;border-bottom:1px solid #e2e8f0}
.audit-table td{padding:5px 4px;border-bottom:1px solid #f1f5f9;vertical-align:middle}
.audit-table tr.best-row{background:#ecfdf5}
.best-tag{margin-left:4px;background:#065f46;color:#fff;font-size:8.5px;font-weight:800;padding:1px 4px;border-radius:3px}
.offer-note{font-size:10px;color:#475569}
.col-num{font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap;text-align:right}
.diff-best{color:#065f46;font-weight:900}.diff-more{color:#b91c1c;font-weight:800}
.table-cta{display:inline-block;background:#18181b;color:#fff;padding:3.5px 7px;border-radius:5px;font-size:10.5px;font-weight:800;text-decoration:none}
.table-cta.cta-best{background:#ea580c}
.audit-evidence{margin:0 0 7px;font-size:12px;font-weight:600;color:#111827;line-height:1.34}
.audit-meta-grid{display:flex;flex-wrap:wrap;gap:4px}
.meta-chip{background:#f1f5f9;border:1px solid #e2e8f0;color:#334155;padding:2.5px 7px;border-radius:5px;font-size:10.5px;font-weight:700}
.chip-code{background:#18181b;border-color:#18181b;color:#fde047;cursor:pointer}
.drawer-foot{padding:9px 14px;border-top:1px solid #e2e8f0;background:#f8fafc}
.drawer-cta{display:block;text-align:center;background:#ea580c;color:#fff;padding:8px 12px;border-radius:7px;font-size:12.5px;font-weight:800;text-decoration:none}
`;
