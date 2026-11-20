#!/usr/bin/env node
/* =========================================================
   check-questions.js — vérifie toutes les banques de questions
     node tools/check-questions.js
   - une explication par option, « Juste : » pour les k premières, « Faux : » ensuite ;
   - la banque existe dans nav.js, la page p existe ;
   - pas de doublon d'identifiant ; t vaut "yaml" ou "sortie" si présent.
   Vérifie aussi les liens du dépôt CloudPizza et des enquêtes.
   ========================================================= */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.resolve(__dirname, "..");
const ctx = { window: {}, console, document: { currentScript: null, documentElement: { setAttribute() {} }, addEventListener() {} }, localStorage: { getItem() { return null; }, setItem() {} } };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, "assets/js/nav.js"), "utf8"), ctx);
const K = ctx.window.K8S;
// normalisation des commandes (quiz.js)
const qctx = { window: { K8S: K }, document: { addEventListener() {}, querySelector() { return null; }, body: { contains() { return false; } } }, localStorage: { getItem() { return null; }, setItem() {} } };
vm.createContext(qctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, "assets/js/quiz.js"), "utf8"), qctx);
const normCmd = qctx.window.K8S_normCmd;
function hash(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
let errors = 0, total = 0; const ids = {}, perTag = {};
function err(m) { errors++; console.log("✘ " + m); }
const qdir = path.join(ROOT, "assets/js/questions");
for (const cert of fs.readdirSync(qdir)) {
  for (const f of fs.readdirSync(path.join(qdir, cert))) {
    const c2 = { window: {} };
    vm.runInNewContext(fs.readFileSync(path.join(qdir, cert, f), "utf8"), c2);
    for (const b of c2.window.KQB || []) {
      const sub = K.subs[b.bank];
      if (!sub) { err(`${f}: banque inconnue ${b.bank}`); continue; }
      b.qs.forEach((q, i) => {
        total++;
        const where = `${cert}/${f} ${b.bank} #${i + 1} « ${q.q.slice(0, 50)} »`;
        const k = q.k || 1;
        if (q.t === "cmd") {
          if (!Array.isArray(q.r) || !q.r.length) err(where + " : r (commandes acceptées) manquant");
          else q.r.forEach(r => { if (!/^kubectl |^helm |^docker |^podman /.test(r)) err(where + " : commande inattendue " + r); normCmd(r); });
          if (q.p && !K.byId[sub.part.dir + sub.dir + q.p]) err(where + " : page inconnue " + q.p);
          perTag[cert + " cmd"] = (perTag[cert + " cmd"] || 0) + 1;
          const idc = b.bank + ":" + hash(q.q); if (ids[idc]) err(where + " : doublon de " + ids[idc]); ids[idc] = where;
          return;
        }
        if (!Array.isArray(q.o) || q.o.length < 2) err(where + " : options manquantes");
        if (!Array.isArray(q.x) || q.x.length !== q.o.length) err(where + " : x doit avoir autant d'éléments que o");
        else q.x.forEach((x, j) => { const want = j < k ? "Juste :" : "Faux :"; if (!new RegExp("^" + want.slice(0, -2) + " ?[:,]").test(x)) err(where + ` : x[${j}] doit commencer par « ${want} »`); });
        if (q.p && !K.byId[sub.part.dir + sub.dir + q.p]) err(where + " : page inconnue " + q.p);
        if (q.t && !["yaml", "sortie"].includes(q.t)) err(where + " : t invalide " + q.t);
        if (q.t && !q.c) err(where + " : t sans bloc c");
        if (q.t) perTag[cert + " " + q.t] = (perTag[cert + " " + q.t] || 0) + 1;
        const id = b.bank + ":" + hash(q.c ? q.q + "\n" + q.c : q.q);
        if (ids[id]) err(where + " : doublon de " + ids[id]); ids[id] = where;
      });
    }
  }
}
// dépôt et enquêtes
function data(rel, name) { const c = { window: {} }; [].concat(rel).forEach(r => vm.runInNewContext(fs.readFileSync(path.join(ROOT, r), "utf8"), c)); return c.window[name]; }
const repoFiles = ["assets/js/cloudpizza-repo.js"].concat(fs.readdirSync(path.join(ROOT, "assets/js")).filter(f => /^cloudpizza-repo-.+\.js$/.test(f)).map(f => "assets/js/" + f));
for (const f of data(repoFiles, "CPREPO").files) (f.r || []).forEach(r => { if (!K.byId[r]) err(`dépôt ${f.path} : page inconnue ${r}`); });
for (const e of data("assets/js/enquetes-data.js", "CPENQ")) {
  (e.refs || []).forEach(r => { if (!K.byId[r]) err(`enquête ${e.id} : page inconnue ${r}`); });
  e.etapes.forEach((s, i) => { const n = s.ch.filter(c => c.ok).length; if (n !== 1) err(`enquête ${e.id} étape ${i + 1} : ${n} choix ok (il en faut 1)`); });
}
// simulations pratiques
for (const f of fs.readdirSync(path.join(ROOT, "assets/js")).filter(f => /-taches\.js$/.test(f))) {
  const c = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(ROOT, "assets/js", f), "utf8"), c);
  for (const [cid, cfg] of Object.entries(c.window.KSIM || {})) {
    const seen = {};
    cfg.taches.forEach(t => {
      if (seen[t.id]) err(`${f} : tâche en double ${t.id}`); seen[t.id] = 1;
      if (!t.verif || !t.verif.length || !t.sol || !t.sol.length || !t.enonce || !t.ctx || !t.w) err(`${f} : tâche ${t.id} incomplète`);
    });
    Object.entries(cfg.pick).forEach(([d, n]) => { const have = cfg.taches.filter(t => t.d === +d).length; if (have < n) err(`${f} : domaine ${d}, ${have} tâches pour ${n} tirées`); });
    perTag[cid + " tâches"] = cfg.taches.length;
  }
}
// chaque page du sommaire existe sur le disque
for (const p of K.flat) if (!fs.existsSync(path.join(ROOT, p.id + ".html"))) err("fichier manquant : " + p.id + ".html");
console.log(`${total} questions vérifiées · ateliers : ${JSON.stringify(perTag)} · ${errors} erreur(s)`);
process.exit(errors ? 1 : 0);
