// Deal arithmetic and the honest-verdict labels. Every number shown on the
// site comes from these functions, so a discount can never disagree with
// the two prices it is computed from.

export function discountPct(deal) {
  return Math.round(((deal.was - deal.price) / deal.was) * 100);
}

export function savingsUsd(deal) {
  return Math.round((deal.was - deal.price) * 100) / 100;
}

export function formatPrice(value) {
  const rounded = Math.round(value * 100) / 100;
  const text = rounded % 1 === 0 ? String(rounded) : rounded.toFixed(2);
  return "$" + text;
}

export function formatSavings(value) {
  return "Save " + formatPrice(value);
}

export const VERDICT_LABELS = {
  "new-low": "NEW LOW",
  strong: "STRONG DEAL",
  routine: "ROUTINE SALE",
  inflated: "CHECK THE WAS",
};

export const VERDICT_BLURBS = {
  "new-low": "Lowest price of the season",
  strong: "A real cut worth buying",
  routine: "A small cut — compare first",
  inflated: "Was price looks raised",
};

export function verdictLabel(signal) {
  return VERDICT_LABELS[signal] || "DEAL";
}

export function verdictBlurb(signal) {
  return VERDICT_BLURBS[signal] || "";
}

// Short check line shown under each deal: when it was checked and where.
export function checkedLine(deal) {
  return "Checked 27 Nov 2026 · " + deal.source;
}
