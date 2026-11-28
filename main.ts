// Deal Radar — a black-friday-deal-finder-01 entry (Node 22, standard
// library only). The site lives in this directory's app/ folder: plain
// static files a browser opens at app/index.html (ES modules, one
// stylesheet, no build step), its 102 deals held in its own data file.
// Nothing the site runs, styles or shows loads over the network; each deal
// links out to its store with a plain <a href>.
//
// This program hands the site in: it copies app/ and screenshots/ from
// beside this file into the output directory and writes
// dossier.json there, the summary the judge reads (the screenshots, the
// first load's files and bytes, and the source), with the vendored make.fun
// library. Leave vendor/makefun-frontend.ts exactly as the kit shipped it:
// the scorer requires dossier.json to be byte for byte what its own copy
// of that library writes.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for
// /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const appDir = join(here, "app");
const shotsDir = join(here, "screenshots");

// Refuse to hand in a half-built site: the board needs its page, its
// data and its screenshots, and the gate needs 3 or 4 of them.
const appFiles = readdirSync(appDir);
for (const needed of ["index.html", "style.css", "main.js", "deals-data.js"]) {
  if (!appFiles.includes(needed)) throw new Error("app/ is missing " + needed);
}
const shots = existsSync(shotsDir)
  ? readdirSync(shotsDir).filter((name) => !name.startsWith(".") && statSync(join(shotsDir, name)).isFile())
  : [];
if (shots.length < 3 || shots.length > 4) {
  throw new Error("screenshots/ must hold 3 or 4 images, found " + shots.length);
}

mkdirSync(outDir, { recursive: true });
cpSync(appDir, join(outDir, "app"), { recursive: true });
mkdirSync(join(outDir, "screenshots"), { recursive: true });
cpSync(shotsDir, join(outDir, "screenshots"), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes
// the bytes; the others refuse an entry the scorer would refuse (more
// than 4 screenshots or one over 256 KiB; more than 993 files and
// directories in app/ or 16 MiB of app files: app/ counts beside /output's
// own 1000-entry cap, its screenshots/ and dossier.json).
writeFileSync(
  join(outDir, "dossier.json"),
  buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);

console.log("handed in " + appFiles.length + " app files and " + shots.length + " screenshots to " + outDir);
