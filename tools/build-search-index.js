#!/usr/bin/env node
/* =========================================================
   build-search-index.js — génère assets/js/search-index.js
   À relancer après chaque ajout ou modification de pages :
     node tools/build-search-index.js
   ========================================================= */
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");

function walk(dir, out) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    if (f.name.startsWith(".") || ["assets", "tools", "node_modules"].includes(f.name)) continue;
    const p = path.join(dir, f.name);
    if (f.isDirectory()) walk(p, out); else if (f.name.endsWith(".html")) out.push(p);
  }
  return out;
}
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", laquo: "«", raquo: "»", hellip: "…", mdash: "—", ndash: "–" };
function decode(s) {
  return s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => {
    if (e[0] === "#") return String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    return ENT[e] != null ? ENT[e] : m;
  });
}
function text(html) {
  return decode(html.replace(/<(script|style|svg)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

const entries = [];
for (const file of walk(ROOT, []).sort()) {
  const html = fs.readFileSync(file, "utf8");
  const id = path.relative(ROOT, file).replace(/\\/g, "/").replace(/\.html$/, "");
  const main = (html.match(/<main[^>]*>([\s\S]*?)<\/main>/i) || [, ""])[1];
  const h1 = text((main.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [, ""])[1]) ||
             text((html.match(/<title>([\s\S]*?)<\/title>/i) || [, ""])[1]).replace(/ · Cours Kubernetes$/, "");
  const heads = [...main.matchAll(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/gi)].map(m => text(m[1])).filter(Boolean);
  let body = text(main.replace(/<h1[^>]*>[\s\S]*?<\/h1>/i, " ").replace(/<div class="badges">[\s\S]*?<\/div>/i, " "));
  if (body.length > 9000) body = body.slice(0, 9000);
  entries.push({ id, t: h1, h: heads, x: body });
}
// fichiers du dépôt CloudPizza et enquêtes (données JS, chargées dans un bac à sable)
const vm = require("vm");
function loadData(rel, name) {
  const ctx = { window: {} };
  [].concat(rel).forEach(r => vm.runInNewContext(fs.readFileSync(path.join(ROOT, r), "utf8"), ctx));
  return ctx.window[name];
}
const repo = loadData(["assets/js/cloudpizza-repo.js"].concat(fs.readdirSync(path.join(ROOT, "assets/js")).filter(f => /^cloudpizza-repo-.+\.js$/.test(f)).map(f => "assets/js/" + f)), "CPREPO");
for (const f of repo.files) {
  const notes = Object.values(f.n || {}).flat().join(" ");
  const last = Object.values(f.s).pop();
  entries.push({ id: "cloudpizza/depot", u: "cloudpizza/depot.html#f=" + f.path + "&e=" + Object.keys(f.s).pop(), w: "Dépôt CloudPizza",
    t: f.path, h: [], x: (notes + " " + last).replace(/\s+/g, " ").slice(0, 4000) });
}
const enq = loadData("assets/js/enquetes-data.js", "CPENQ");
for (const e of enq) {
  const all = [e.accroche, e.decor].concat(e.etapes.map(s => [s.txt || "", s.q].concat(s.ch.map(c => c.t)).join(" ")), e.fin.lecons).join(" ");
  entries.push({ id: "cloudpizza/enquetes", u: "cloudpizza/enquetes.html#e=" + e.id, w: "Enquête " + e.cert.toUpperCase(),
    t: "🕵️ " + e.titre, h: [], x: all.replace(/`/g, "").replace(/\*\*/g, "").replace(/\s+/g, " ").slice(0, 4000) });
}

const out = "/* Généré par tools/build-search-index.js — ne pas modifier à la main. */\nwindow.KSEARCH = " + JSON.stringify(entries) + ";\n";
fs.writeFileSync(path.join(ROOT, "assets/js/search-index.js"), out);
console.log(entries.length + " entrées indexées, " + Math.round(out.length / 1024) + " Ko");
