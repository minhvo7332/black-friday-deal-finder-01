// Renders the deal finder: the stats bar, the biggest-savings hero, the
// filterable deal grid, the cross-store comparison table and the per-deal
// page. Hash routes: "#/" the board, "#/deal/<id>" one deal,
// "#/compare" the same-product price comparison.

import { DEALS, META } from "./deals-data.js";
import {
  discountPct,
  savingsUsd,
  formatPrice,
  formatSavings,
  verdictLabel,
  checkedLine,
} from "./deal-verdict.js";
import {
  CATEGORIES,
  STORES,
  SORTS,
  defaultFilterState,
  filterDeals,
  sortDeals,
  crossStoreGroups,
  topSavings,
} from "./deal-filters.js";

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function dealCard(deal) {
  const pct = discountPct(deal);
  return (
    '<article class="deal-card signal-' + deal.signal + '">' +
    '<div class="deal-top"><span class="deal-store">' + escapeHtml(deal.store) + '</span>' +
    '<span class="deal-category">' + escapeHtml(deal.category) + '</span></div>' +
    '<h3 class="deal-title"><a href="#/deal/' + deal.id + '">' + escapeHtml(deal.title) + '</a></h3>' +
    '<div class="deal-prices"><span class="deal-price">' + formatPrice(deal.price) + '</span>' +
    '<span class="deal-was">' + formatPrice(deal.was) + '</span>' +
    '<span class="deal-pct">-' + pct + '%</span></div>' +
    '<div class="deal-save">' + formatSavings(savingsUsd(deal)) + '</div>' +
    '<div class="deal-verdict"><span class="verdict-chip">' + verdictLabel(deal.signal) + '</span>' +
    '<span class="deal-evidence">' + escapeHtml(deal.evidence) + '</span></div>' +
    '<div class="deal-checked">' + escapeHtml(checkedLine(deal)) + '</div>' +
    '<a class="deal-link" href="' + escapeHtml(deal.url) + '" target="_blank" rel="noopener">View deal at ' + escapeHtml(deal.store) + ' &rarr;</a>' +
    '</article>'
  );
}

function heroCard(deal) {
  return (
    '<article class="hero-card">' +
    '<div class="hero-save">' + formatSavings(savingsUsd(deal)) + '</div>' +
    '<h3><a href="#/deal/' + deal.id + '">' + escapeHtml(deal.title) + '</a></h3>' +
    '<div class="hero-price">' + formatPrice(deal.price) + ' <s>' + formatPrice(deal.was) + '</s> <b>-' + discountPct(deal) + '%</b></div>' +
    '<div class="hero-store">' + escapeHtml(deal.store) + ' · ' + verdictLabel(deal.signal) + '</div>' +
    '</article>'
  );
}

// One row of the comparison table: each store's price lands under its own
// column, empty where that store does not carry the product.
const COMPARE_STORES = ["Amazon", "Walmart", "Best Buy", "Target"];

function compareRow(group) {
  const byStore = new Map(group.members.map((deal) => [deal.store, deal]));
  const cells = COMPARE_STORES.map((store) => {
    const deal = byStore.get(store);
    if (!deal) return "<td></td>";
    return (
      '<td class="' + (deal === group.cheapest ? "cheapest" : "") + '">' +
      escapeHtml(deal.store) + "<br><b>" + formatPrice(deal.price) + "</b>" +
      (deal === group.cheapest ? ' <span class="best-tag">BEST</span>' : "") +
      "</td>"
    );
  }).join("");
  return (
    "<tr><td><a href=\"#/deal/" + group.cheapest.id + "\">" + escapeHtml(group.title) + "</a></td>" +
    cells +
    "<td><b>" + formatPrice(group.spread) + "</b></td></tr>"
  );
}

function boardStats() {
  const totalSave = DEALS.reduce((sum, deal) => sum + savingsUsd(deal), 0);
  const newLows = DEALS.filter((deal) => deal.signal === "new-low").length;
  const maxPct = Math.max(...DEALS.map((deal) => discountPct(deal)));
  const storeCount = new Set(DEALS.map((deal) => deal.store)).size;
  return { totalSave, newLows, maxPct, storeCount };
}

export function renderBoardStats() {
  const stats = boardStats();
  const el = document.getElementById("board-stats");
  if (!el) return;
  el.innerHTML =
    '<div class="stat"><b>' + DEALS.length + '</b><span>verified deals</span></div>' +
    '<div class="stat"><b>' + formatPrice(Math.round(stats.totalSave)) + '</b><span>total savings</span></div>' +
    '<div class="stat"><b>' + stats.newLows + '</b><span>new lows</span></div>' +
    '<div class="stat"><b>-' + stats.maxPct + '%</b><span>biggest cut</span></div>' +
    '<div class="stat"><b>' + stats.storeCount + '</b><span>stores</span></div>';
}

function filterBarHtml(state) {
  const categoryOptions = CATEGORIES.map(
    (c) => '<option value="' + c + '"' + (state.category === c ? " selected" : "") + ">" + c + "</option>",
  ).join("");
  const storeOptions = STORES.map(
    (s) => '<option value="' + s + '"' + (state.store === s ? " selected" : "") + ">" + s + "</option>",
  ).join("");
  const sortOptions = SORTS.map(
    (s) => '<option value="' + s.key + '"' + (state.sort === s.key ? " selected" : "") + ">" + s.label + "</option>",
  ).join("");
  const discountOptions = [0, 20, 40, 50, 60].map(
    (d) =>
      '<option value="' + d + '"' + (state.minDiscount === d ? " selected" : "") + ">" +
      (d === 0 ? "Any discount" : "At least " + d + "% off") + "</option>",
  ).join("");
  return (
    '<div class="filter-bar" role="search">' +
    '<input id="filter-query" type="search" placeholder="Search 102 deals — try AirPods, Dyson, LEGO…" value="' + escapeHtml(state.query) + '" aria-label="Search deals">' +
    '<label>Category <select id="filter-category">' + categoryOptions + "</select></label>" +
    '<label>Store <select id="filter-store">' + storeOptions + "</select></label>" +
    '<label>Discount <select id="filter-discount">' + discountOptions + "</select></label>" +
    '<label class="check-label"><input id="filter-newlows" type="checkbox"' + (state.newLowsOnly ? " checked" : "") + "> New lows only</label>" +
    '<label>Sort <select id="filter-sort">' + sortOptions + "</select></label>" +
    "</div>"
  );
}

export function renderBoardView(state) {
  const view = document.getElementById("view");
  const filtered = sortDeals(filterDeals(DEALS, state), state.sort);
  const heroes = topSavings(DEALS, 6);
  const groups = crossStoreGroups(DEALS).slice(0, 5);
  const groupRows = groups.map(compareRow).join("");
  const storeHeaders = ["Amazon", "Walmart", "Best Buy", "Target"]
    .map((s) => "<th>" + s + "</th>")
    .join("");
  view.innerHTML =
    '<section class="hero"><h2>Biggest savings right now</h2><div class="hero-grid">' +
    heroes.map(heroCard).join("") +
    "</div></section>" +
    filterBarHtml(state) +
    '<p class="result-count">' + filtered.length + " of " + DEALS.length + " deals · sorted by " +
    SORTS.find((s) => s.key === state.sort).label.toLowerCase() + "</p>" +
    '<section class="deal-grid">' + filtered.map(dealCard).join("") + "</section>" +
    (filtered.length === 0
      ? '<p class="empty-note">No deals match those filters. Clear the search or lower the discount.</p>'
      : "") +
    '<section class="compare-teaser"><h2>Same product, best price</h2>' +
    '<p>We checked the same item at several stores. The cheapest price wins.</p>' +
    '<table class="compare-table"><thead><tr><th>Product</th>' + storeHeaders + "<th>You save by picking best</th></tr></thead><tbody>" +
    groupRows +
    '</tbody></table><p><a href="#/compare">See all ' + crossStoreGroups(DEALS).length + ' cross-store comparisons &rarr;</a></p></section>';
  bindFilterControls(state);
}

export function renderCompareView() {
  const view = document.getElementById("view");
  const groups = crossStoreGroups(DEALS);
  const storeHeaders = ["Amazon", "Walmart", "Best Buy", "Target"]
    .map((s) => "<th>" + s + "</th>")
    .join("");
  view.innerHTML =
    '<section class="compare-page"><p><a href="#/">&larr; Back to all deals</a></p>' +
    "<h2>Same product, best price</h2>" +
    "<p>" + groups.length + " products sold at more than one store. Prices checked 27 Nov 2026 — the cheapest store is marked BEST.</p>" +
    '<table class="compare-table"><thead><tr><th>Product</th>' + storeHeaders + "<th>Spread</th></tr></thead><tbody>" +
    groups.map(compareRow).join("") +
    "</tbody></table></section>";
}

export function renderDealView(id) {
  const view = document.getElementById("view");
  const deal = DEALS.find((d) => d.id === id);
  if (!deal) {
    view.innerHTML = '<p><a href="#/">&larr; Back to all deals</a></p><p class="empty-note">No deal with that address.</p>';
    return;
  }
  const siblings = DEALS.filter((d) => d.group === deal.group && d.id !== deal.id).sort(
    (a, b) => a.price - b.price,
  );
  const siblingRows = siblings
    .map(
      (other) =>
        "<tr><td>" + escapeHtml(other.store) + "</td><td><b>" + formatPrice(other.price) + "</b></td><td>" +
        formatPrice(other.was) + "</td><td>-" + discountPct(other) + "%</td><td>" +
        (other.price < deal.price ? "Cheaper by " + formatPrice(deal.price - other.price) : "More expensive") +
        '</td><td><a href="#/deal/' + other.id + '">Open</a></td></tr>',
    )
    .join("");
  view.innerHTML =
    '<section class="deal-page"><p><a href="#/">&larr; Back to all deals</a></p>' +
    '<div class="deal-top"><span class="deal-store">' + escapeHtml(deal.store) + '</span>' +
    '<span class="deal-category">' + escapeHtml(deal.category) + '</span></div>' +
    "<h2>" + escapeHtml(deal.title) + "</h2>" +
    '<div class="deal-prices big"><span class="deal-price">' + formatPrice(deal.price) + '</span>' +
    '<span class="deal-was">' + formatPrice(deal.was) + '</span>' +
    '<span class="deal-pct">-' + discountPct(deal) + '%</span></div>' +
    '<div class="deal-save big">' + formatSavings(savingsUsd(deal)) + "</div>" +
    '<div class="deal-verdict"><span class="verdict-chip">' + verdictLabel(deal.signal) + '</span>' +
    '<span class="deal-evidence">' + escapeHtml(deal.evidence) + "</span></div>" +
    '<p class="deal-checked">' + escapeHtml(checkedLine(deal)) + ". Prices change fast — confirm at the store before you buy.</p>" +
    '<p><a class="deal-link big" href="' + escapeHtml(deal.url) + '" target="_blank" rel="noopener">View deal at ' + escapeHtml(deal.store) + " &rarr;</a></p>" +
    (siblings.length
      ? "<h3>Same product at other stores</h3>" +
        '<table class="compare-table"><thead><tr><th>Store</th><th>Price</th><th>Was</th><th>Off</th><th>Against this price</th><th></th></tr></thead><tbody>' +
        siblingRows +
        "</tbody></table>"
      : "<p>No other store on this board sells this exact item.</p>") +
    "</section>";
}

function bindFilterControls(state) {
  const query = document.getElementById("filter-query");
  const category = document.getElementById("filter-category");
  const store = document.getElementById("filter-store");
  const discount = document.getElementById("filter-discount");
  const newLows = document.getElementById("filter-newlows");
  const sort = document.getElementById("filter-sort");
  if (query) {
    query.addEventListener("input", () => {
      state.query = query.value;
      refreshBoardGrid(state);
    });
  }
  if (category) category.addEventListener("change", () => { state.category = category.value; renderBoardView(state); });
  if (store) store.addEventListener("change", () => { state.store = store.value; renderBoardView(state); });
  if (discount) discount.addEventListener("change", () => { state.minDiscount = Number(discount.value); renderBoardView(state); });
  if (newLows) newLows.addEventListener("change", () => { state.newLowsOnly = newLows.checked; renderBoardView(state); });
  if (sort) sort.addEventListener("change", () => { state.sort = sort.value; renderBoardView(state); });
}

// Re-render only the grid and the count while typing, so the search box
// keeps focus.
function refreshBoardGrid(state) {
  const grid = document.querySelector(".deal-grid");
  const count = document.querySelector(".result-count");
  if (!grid || !count) return;
  const filtered = sortDeals(filterDeals(DEALS, state), state.sort);
  grid.innerHTML = filtered.map(dealCard).join("");
  count.textContent =
    filtered.length + " of " + DEALS.length + " deals · sorted by " +
    SORTS.find((s) => s.key === state.sort).label.toLowerCase();
}

export function routeTo(state) {
  const hash = window.location.hash || "#/";
  if (hash.startsWith("#/deal/")) {
    renderDealView(hash.slice("#/deal/".length));
  } else if (hash === "#/compare") {
    renderCompareView();
  } else {
    renderBoardView(state);
  }
  window.scrollTo(0, 0);
}
