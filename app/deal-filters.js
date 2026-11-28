// Search, filters, sorting and the cross-store comparison grouping.
// Pure functions over the deals array: no DOM here, so the same code can
// be read as the site's filtering logic in the outline.

import { discountPct, savingsUsd } from "./deal-verdict.js";

export const CATEGORIES = [
  "All",
  "Audio",
  "TVs",
  "Laptops",
  "Tablets",
  "Phones",
  "Wearables",
  "Smart home",
  "Gaming",
  "Home",
  "Kitchen",
  "Fashion",
  "Toys",
  "Streaming",
];

export const STORES = [
  "All",
  "Amazon",
  "Walmart",
  "Best Buy",
  "Target",
  "Disney+",
  "Apple",
  "YouTube",
];

export const SORTS = [
  { key: "biggest-discount", label: "Biggest discount %" },
  { key: "biggest-saving", label: "Biggest saving $" },
  { key: "lowest-price", label: "Lowest price" },
  { key: "new-lows", label: "New lows first" },
];

export function defaultFilterState() {
  return {
    query: "",
    category: "All",
    store: "All",
    minDiscount: 0,
    newLowsOnly: false,
    sort: "biggest-discount",
  };
}

export function filterDeals(deals, state) {
  const query = state.query.trim().toLowerCase();
  return deals.filter((deal) => {
    if (query) {
      const hay = (deal.title + " " + deal.store + " " + deal.category).toLowerCase();
      if (!hay.includes(query)) return false;
    }
    if (state.category !== "All" && deal.category !== state.category) return false;
    if (state.store !== "All" && deal.store !== state.store) return false;
    if (discountPct(deal) < state.minDiscount) return false;
    if (state.newLowsOnly && deal.signal !== "new-low") return false;
    return true;
  });
}

const SIGNAL_RANK = { "new-low": 0, strong: 1, routine: 2, inflated: 3 };

export function sortDeals(deals, sortKey) {
  const sorted = [...deals];
  if (sortKey === "biggest-discount") {
    sorted.sort((a, b) => discountPct(b) - discountPct(a) || savingsUsd(b) - savingsUsd(a));
  } else if (sortKey === "biggest-saving") {
    sorted.sort((a, b) => savingsUsd(b) - savingsUsd(a) || discountPct(b) - discountPct(a));
  } else if (sortKey === "lowest-price") {
    sorted.sort((a, b) => a.price - b.price || discountPct(b) - discountPct(a));
  } else if (sortKey === "new-lows") {
    sorted.sort(
      (a, b) =>
        SIGNAL_RANK[a.signal] - SIGNAL_RANK[b.signal] ||
        discountPct(b) - discountPct(a),
    );
  }
  return sorted;
}

// Group the same product sold at more than one store, cheapest first,
// so a shopper can see where the same item costs least.
export function crossStoreGroups(deals) {
  const byGroup = new Map();
  for (const deal of deals) {
    if (!byGroup.has(deal.group)) byGroup.set(deal.group, []);
    byGroup.get(deal.group).push(deal);
  }
  const groups = [];
  for (const [group, members] of byGroup) {
    if (members.length < 2) continue;
    const sorted = [...members].sort((a, b) => a.price - b.price);
    groups.push({
      group,
      title: sorted[0].title,
      cheapest: sorted[0],
      members: sorted,
      spread: Math.round((sorted[sorted.length - 1].price - sorted[0].price) * 100) / 100,
    });
  }
  groups.sort((a, b) => b.spread - a.spread);
  return groups;
}

// The six biggest dollar savings on the board, for the hero strip.
// One entry per product: the same item at two stores must not fill the
// strip twice.
export function topSavings(deals, count) {
  const bestPerGroup = new Map();
  for (const deal of deals) {
    const current = bestPerGroup.get(deal.group);
    if (!current || savingsUsd(deal) > savingsUsd(current)) {
      bestPerGroup.set(deal.group, deal);
    }
  }
  return [...bestPerGroup.values()]
    .sort((a, b) => savingsUsd(b) - savingsUsd(a))
    .slice(0, count);
}
