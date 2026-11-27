// Lazy-loaded Cross-Store Comparison & Price-Floor Audit Drawer for TagFloor.
// Loaded on demand via import('./audit.js') so drawer code & styles never bloat first load.

import { escapeHtml } from './board.js';
import { formatMoney } from './scoring.js';

let stylesInjected = false;

export function ensureDrawerStyles() {
  if (stylesInjected) return;
  stylesInjected = true;
  const tag = document.createElement('style');
  tag.textContent = DRAWER_STYLES;
  document.head.append(tag);
}

export function renderPriceFloorGauge(deal) {
  const bestNet = deal.bestOffer.netPrice;
  const hasBestNet = deal.bestOffer.hasPerk && bestNet < deal.price - 0.5;
  const minLabel = hasBestNet ? `Best Net ${formatMoney(bestNet)}` : `All-Time Low ${formatMoney(deal.allTimeLow)}`;
  const midLabel = hasBestNet
    ? `Cash Low ${formatMoney(deal.allTimeLow)} · Street ${formatMoney(deal.typicalPrice)}`
    : `Typical Street ${formatMoney(deal.typicalPrice)}`;

  return `<section class="audit-block">
    <h3 class="audit-h3">Price-Floor Position</h3>
    <div class="gauge-track">
      <span class="gauge-typ" style="left:${deal.typPosPct}%" title="Typical street ${formatMoney(deal.typicalPrice)}"></span>
      <span class="gauge-pin pin-${deal.meta.tone}" style="left:${deal.cashPosPct}%"></span>
    </div>
    <div class="gauge-labels">
      <span>${escapeHtml(minLabel)}</span>
      <span>${escapeHtml(midLabel)}</span>
      <span>List ${formatMoney(deal.wasPrice)}</span>
    </div>
  </section>`;
}

export function renderStoreComparisonTable(deal) {
  const bestNet = deal.bestOffer.netPrice;
  const rows = deal.sortedOffers.map((offer, idx) => {
    const diff = Number((offer.netPrice - bestNet).toFixed(2));
    const diffCell = idx === 0
      ? '<span class="diff-best">Best value</span>'
      : `<span class="diff-more">+${formatMoney(diff)}</span>`;
    return `<tr class="${idx === 0 ? 'best-row' : ''}">
      <td>
        <strong>${escapeHtml(offer.store)}</strong>${idx === 0 ? '<span class="best-tag">BEST</span>' : ''}
        <div class="offer-note">${escapeHtml(offer.note || 'Standard listing')}</div>
      </td>
      <td class="col-num">${formatMoney(offer.price)}</td>
      <td class="col-num">${offer.hasPerk ? formatMoney(offer.netPrice) : '—'}</td>
      <td class="col-num">${diffCell}</td>
      <td><a class="table-cta${idx === 0 ? ' cta-best' : ''}" href="${escapeHtml(offer.url)}" target="_blank" rel="noopener noreferrer">Shop ↗</a></td>
    </tr>`;
  }).join('');

  return `<section class="audit-block">
    <h3 class="audit-h3">Cross-Store Comparison (${deal.sortedOffers.length} ${deal.sortedOffers.length === 1 ? 'Retailer' : 'Retailers'} Checked)</h3>
    <table class="audit-table">
      <thead><tr><th>Retailer &amp; Terms</th><th class="col-num">Cash</th><th class="col-num">Net</th><th class="col-num">Diff</th><th></th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  </section>`;
}

export function renderAuditDrawer(backdropEl, deal, onClose) {
  ensureDrawerStyles();
  const best = deal.bestOffer;
  const hasNetPerk = best.hasPerk && best.netPrice < deal.price - 0.5;
  const cashDelta = deal.price - deal.typicalPrice;
  const netDelta = best.netPrice - deal.typicalPrice;
  const streetKpiLabel = hasNetPerk ? 'vs Street (Net)' : 'vs Street Avg';
  const streetKpiVal = hasNetPerk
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
          <div class="dkpi"><span>${streetKpiLabel}</span><strong class="${netDelta <= 0 ? 'kpi-good' : 'kpi-bad'}">${streetKpiVal}</strong></div>
        </div>
      </div>

      ${hasNetPerk ? `<div class="net-callout">Best Net Value: <strong>${formatMoney(best.netPrice)}</strong> at <strong>${escapeHtml(best.store)}</strong> — ${escapeHtml(best.note)} (Cash diff vs street: ${cashDelta <= 0 ? '-' : '+'}${formatMoney(Math.abs(cashDelta))})</div>` : ''}

      ${renderPriceFloorGauge(deal)}
      ${renderStoreComparisonTable(deal)}

      <section class="audit-block">
        <h3 class="audit-h3">Honest Verdict &amp; Verification Log</h3>
        <p class="audit-evidence">${escapeHtml(deal.evidence)}</p>
        <div class="audit-meta-grid">
          ${deal.promoCode ? `<span class="meta-chip chip-code">Promo Code: <strong>${escapeHtml(deal.promoCode)}</strong></span>` : '<span class="meta-chip">No promo code needed</span>'}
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
  backdropEl.onclick = (ev) => {
    if (ev.target === backdropEl) onClose();
  };
}

const DRAWER_STYLES = `
.audit-backdrop{position:fixed;inset:0;z-index:60;background:rgba(15,23,42,.34);display:flex;justify-content:flex-end}
.audit-backdrop[hidden]{display:none}
.audit-drawer{width:min(490px,100vw);height:100%;background:#fff;box-shadow:-12px 0 36px rgba(15,23,42,.26);display:flex;flex-direction:column;overflow:hidden}
.drawer-head{background:#14161b;color:#fff;padding:12px 15px;border-bottom:2px solid #ea580c;display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
.drawer-kicker{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:5px}
.drawer-score{font-size:11.5px;font-weight:800;color:#e2e8f0}
.drawer-model{font:600 11px ui-monospace,monospace;color:#94a3b8}
.drawer-title{margin:0;font-size:16.5px;font-weight:800;line-height:1.22}
.drawer-close{border:1px solid #334155;background:#20242d;color:#fff;width:28px;height:28px;border-radius:7px;font-size:19px;line-height:1;cursor:pointer;flex-shrink:0}
.drawer-body{flex:1;overflow-y:auto;padding:12px 15px;display:flex;flex-direction:column;gap:11px}
.drawer-hero{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.drawer-price-main{display:flex;align-items:baseline;gap:7px}
.drawer-price{font-size:25px;font-weight:900;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.drawer-was{font-size:13px;color:#64748b;text-decoration:line-through;font-variant-numeric:tabular-nums}
.drawer-kpis{display:flex;gap:6px}
.dkpi{background:#f8fafc;border:1px solid #e2e8f0;border-radius:7px;padding:4px 8px;display:flex;flex-direction:column;align-items:flex-end}
.dkpi span{font-size:9px;font-weight:800;text-transform:uppercase;color:#64748b;letter-spacing:.03em}
.dkpi strong{font-size:12.5px;font-weight:900;font-variant-numeric:tabular-nums}
.kpi-good{color:#065f46}.kpi-bad{color:#b91c1c}
.net-callout{background:#ecfdf5;border:1px solid #6ee7b7;color:#065f46;padding:6px 9px;border-radius:7px;font-size:11.5px;font-weight:600;line-height:1.35}
.audit-block{border-top:1px solid #e5e7eb;padding-top:9px}
.audit-h3{margin:0 0 7px;font-size:10.5px;font-weight:900;text-transform:uppercase;letter-spacing:.05em;color:#475569}
.gauge-track{position:relative;height:8px;border-radius:999px;background:linear-gradient(90deg,#10b981 0%,#f59e0b 55%,#ef4444 100%);margin:4px 0 6px}
.gauge-typ{position:absolute;top:-3px;width:3px;height:14px;background:#1e293b;transform:translateX(-50%)}
.gauge-pin{position:absolute;top:50%;width:14px;height:14px;border-radius:50%;background:#fff;border:3.5px solid #14161b;transform:translate(-50%,-50%)}
.gauge-labels{display:flex;justify-content:space-between;gap:6px;font-size:11px;font-weight:700;color:#475569;font-variant-numeric:tabular-nums}
.audit-table{width:100%;border-collapse:collapse;font-size:12px}
.audit-table th{text-align:left;font-size:10px;text-transform:uppercase;letter-spacing:.04em;color:#64748b;padding:4px 5px;border-bottom:1px solid #e2e8f0}
.audit-table td{padding:6px 5px;border-bottom:1px solid #f1f5f9;vertical-align:middle}
.audit-table tr.best-row{background:#ecfdf5}
.best-tag{margin-left:5px;background:#065f46;color:#fff;font-size:9px;font-weight:800;padding:1px 4px;border-radius:3px}
.offer-note{font-size:10.5px;color:#475569;margin-top:1px}
.col-num{font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap;text-align:right}
.diff-best{color:#065f46;font-weight:900}.diff-more{color:#b91c1c;font-weight:800}
.table-cta{display:inline-block;background:#18181b;color:#fff;padding:4px 8px;border-radius:5px;font-size:11px;font-weight:800;text-decoration:none;white-space:nowrap}
.table-cta.cta-best{background:#ea580c}
.audit-evidence{margin:0 0 8px;font-size:12.5px;font-weight:600;color:#111827;line-height:1.38}
.audit-meta-grid{display:flex;flex-wrap:wrap;gap:5px}
.meta-chip{background:#f1f5f9;border:1px solid #e2e8f0;color:#334155;padding:3px 7px;border-radius:5px;font-size:11px;font-weight:700}
.chip-code{background:#18181b;border-color:#18181b;color:#fde047}
.drawer-foot{padding:10px 15px;border-top:1px solid #e2e8f0;background:#f8fafc}
.drawer-cta{display:block;text-align:center;background:#ea580c;color:#fff;padding:9px 14px;border-radius:8px;font-size:13px;font-weight:800;text-decoration:none}
.drawer-cta:hover{background:#c2410c}
`;
