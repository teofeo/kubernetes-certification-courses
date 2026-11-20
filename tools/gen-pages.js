/* Générateur de pages (utilisé pour la CKAD ; à adapter pour la CKA : BANK, ALLBANKS, id du cours).
   Fragments : tools/src/*.html, avec <!--PAGE id [| banks] [| js=a.js,b.js]--> et <!--QUIZ bank | intro-->.
   Usage : node tools/gen-pages.js [fragment.html …]
   Les < et > des blocs <pre><code> sont échappés automatiquement. */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = "/home/teofeo/Documents/kubernetes-courses";
const ctx = { window: {}, document: { currentScript: null, documentElement: { setAttribute() {} }, addEventListener() {} }, localStorage: { getItem() { return null; }, setItem() {} } };
vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(ROOT, "assets/js/nav.js"), "utf8"), ctx);
const K = ctx.window.K8S;
const BANK = { 1: "1-design-build.js", 2: "2-deployment.js", 3: "3-observability.js", 4: "4-config-security.js", 5: "5-networking.js" };
const ALLBANKS = [1, 2, 3, 4, 5].map(d => "questions/ckad/" + BANK[d]).concat(["questions/ckad/lecture.js", "questions/ckad/commandes.js"]);
function head(id, title, scripts) {
  const r = "../".repeat(id.split("/").length - 1);
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · Cours Kubernetes</title>
<link rel="stylesheet" href="${r}assets/css/style.css">
<script src="${r}assets/js/nav.js" data-page="${id}"></script>
${scripts.map(s => `<script src="${r}assets/js/${s}" defer></script>\n`).join("")}</head>
<body>
<main class="content">
`;
}
const foot = "</main>\n</body>\n</html>\n";
function strip(s) { return s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim(); }
const files = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(path.join(__dirname, "src")).filter(f => f.endsWith(".html")).map(f => path.join(__dirname, "src", f));
let n = 0; const quizLeads = {};
for (const f of files) {
  const src = fs.readFileSync(f, "utf8");
  for (const m of src.matchAll(/<!--QUIZ (\S+) \| ([\s\S]*?)-->/g)) quizLeads[m[1]] = m[2].trim();
  const blocks = src.split(/(?=<!--PAGE )/).filter(b => b.startsWith("<!--PAGE "));
  for (const b of blocks) {
    const mk = b.match(/^<!--PAGE ([^\n]*?)-->/); const opts = mk[1].split("|").map(x => x.trim());
    const id = opts[0]; let scripts = [];
    if (!K.byId[id] && !/^ckad\/index$/.test(id)) console.warn("⚠ page absente du sommaire : " + id);
    for (const o of opts.slice(1)) { if (o === "banks") scripts = scripts.concat(ALLBANKS, ["quiz.js"]); else if (o.startsWith("js=")) scripts = scripts.concat(o.slice(3).split(",")); }
    const body = b.slice(mk[0].length).replace(/<!--QUIZ [\s\S]*?-->/g, "").trim()
      .replace(/(<pre><code[^>]*>)([\s\S]*?)(<\/code><\/pre>)/g, (m, a, c, z) => a + c.replace(/</g, "&lt;").replace(/>/g, "&gt;") + z) + "\n";
    const h1 = (body.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [, id])[1];
    const out = path.join(ROOT, id + ".html");
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, head(id, strip(h1), scripts) + body + foot); n++;
  }
}
// pages de quiz (une par sous-domaine), si leur introduction a été fournie
const ckad = K.courses.find(c => c.id === "ckad");
for (const part of ckad.parts) if (part.subs) for (const s of part.subs) {
  const bank = "ckad-" + s.code, lead = quizLeads[bank];
  if (!lead) continue;
  const id = part.dir + s.dir + "quiz";
  const body = `<h1>Quiz : ${s.title}</h1>
<p class="lead">${lead}</p>
<div class="box exam"><span class="box-title">🎓 Comment ça marche</span>
<p>Chaque tentative tire des questions au hasard dans la banque du sous-domaine ${s.code} : QCM, lecture de YAML ou de sorties, et commandes à taper (⌨️). Questions et réponses sont mélangées. Après chaque réponse, <strong>chaque choix est expliqué</strong>. Les questions ratées ressortent plus souvent, jusqu'à ce que tu y répondes juste 3 fois de suite. Objectif : <strong>66 % ou plus</strong>, mais vise plus haut : à l'examen pratique, il faut aussi être rapide.</p></div>
<div data-quiz="train" data-bank="${bank}"></div>
`;
  fs.mkdirSync(path.join(ROOT, part.dir + s.dir), { recursive: true });
  fs.writeFileSync(path.join(ROOT, id + ".html"), head(id, "Quiz : " + s.title, ["questions/ckad/" + BANK[part.num], "questions/ckad/lecture.js", "questions/ckad/commandes.js", "quiz.js"]) + body + foot); n++;
}
console.log(n + " pages écrites");
