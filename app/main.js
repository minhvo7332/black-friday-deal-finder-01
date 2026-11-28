// Boots the deal finder: stats, then the route the hash names, re-rendered
// on every hash change.

import { defaultFilterState, } from "./deal-filters.js";
import { renderBoardStats, routeTo } from "./deal-render.js";

const filterState = defaultFilterState();

renderBoardStats();
routeTo(filterState);
window.addEventListener("hashchange", () => routeTo(filterState));
