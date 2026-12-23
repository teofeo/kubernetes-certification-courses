#!/usr/bin/env node
/* =========================================================
   check-questions-en.js — vérifie que les banques anglaises
   (assets/js/questions-en/<cours>/) suivent les banques françaises
   à l'identique, pour les questionnaires bilingues :
     node tools/check-questions-en.js [cours]
   - mêmes fichiers, mêmes blocs (bank), même nombre de questions ;
   - pour chaque question : même k, même nombre d'options, même t, cl, cf,
     un bloc c si le français en a un ;
   - x : « Correct: » pour les k premières options, « Wrong: » ensuite ;
   - avertit des restes probables de français.
   ========================================================= */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.resolve(__dirname, "..");
const only = process.argv[2];
let errors = 0, warnings = 0, total = 0;
function err(m) { errors++; console.log("✘ " + m); }
function warn(m) { warnings++; console.log("⚠ " + m); }
function load(file, g) { const c = { window: {} }; vm.runInNewContext(fs.readFileSync(file, "utf8"), c); return c.window[g] || []; }
const FRENCH = /\b(le|la|les|des|du|est|sont|une|dans|pour|avec|pas|qui|que|sur|ne|cette|ce|au|aux|où|tu|ton|ta|tes)\b|[àâçéèêëîïôûùœ]/i;
const enDir = path.join(ROOT, "assets/js/questions-en");
for (const cert of fs.readdirSync(enDir)) {
  if (only && cert !== only) continue;
  const frFiles = fs.readdirSync(path.join(ROOT, "assets/js/questions", cert)).filter(f => f.endsWith(".js"));
  for (const f of frFiles) {
    const enFile = path.join(enDir, cert, f);
    if (!fs.existsSync(enFile)) { err(`${cert}/${f} : traduction anglaise manquante`); continue; }
    const fr = load(path.join(ROOT, "assets/js/questions", cert, f), "KQB"), en = load(enFile, "KQB_EN");
    if (fr.length !== en.length) { err(`${cert}/${f} : ${fr.length} blocs FR, ${en.length} blocs EN`); continue; }
    fr.forEach((bf, bi) => {
      const be = en[bi];
      if (bf.bank !== be.bank) err(`${cert}/${f} bloc ${bi + 1} : bank ${bf.bank} ≠ ${be.bank}`);
      if (bf.qs.length !== be.qs.length) { err(`${cert}/${f} bloc ${bi + 1} : ${bf.qs.length} questions FR, ${be.qs.length} EN`); return; }
      bf.qs.forEach((qf, i) => {
        total++;
        const qe = be.qs[i], k = qf.k || 1;
        const where = `${cert}/${f} ${bf.bank} #${i + 1} « ${String(qe.q).slice(0, 50)} »`;
        if ((qe.k || 1) !== k) err(where + ` : k=${qe.k || 1}, attendu ${k}`);
        for (const a of ["t", "cl", "cf"]) if ((qf[a] || "") !== (qe[a] || "")) err(where + ` : ${a}=${qe[a]}, attendu ${qf[a]}`);
        if (!!qf.c !== !!qe.c) err(where + " : bloc c présent d'un seul côté");
        if (qf.t === "cmd") { if (JSON.stringify(qf.r) !== JSON.stringify(qe.r)) err(where + " : r différent"); return; }
        if (!Array.isArray(qe.o) || qe.o.length !== qf.o.length) { err(where + " : nombre d'options différent"); return; }
        if (!Array.isArray(qe.x) || qe.x.length !== qe.o.length) err(where + " : x doit avoir autant d'éléments que o");
        else qe.x.forEach((x, j) => { const want = j < k ? "Correct:" : "Wrong:"; if (!x.startsWith(want)) err(where + ` : x[${j}] doit commencer par « ${want} »`); });
        if (!qe.e) err(where + " : explication e manquante");
        const text = [qe.q, qe.e].concat(qe.o, qe.x || []).join(" ").replace(/`[^`]*`/g, "");
        const m = text.match(FRENCH); if (m) warn(where + ` : français ? « ${m[0]} »`);
      });
    });
  }
}
console.log(`${total} questions anglaises vérifiées · ${errors} erreur(s) · ${warnings} avertissement(s)`);
process.exit(errors ? 1 : 0);
