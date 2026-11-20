/* =========================================================
   simulation.js — simulation d'examen pratique (CKAD, puis CKA)
   Données : assets/js/<cours>-taches.js → window.KSIM[<cours>] = {
     minutes, pass, pick: { domaine: nombre de tâches },
     taches: [ { id, d: domaine, w: poids (%), titre, ctx: "contexte/namespace",
                 enonce: "texte (lignes « - » = liste, `code`, **gras**)",
                 verif: ["critère vérifiable", …],
                 sol: [ { c: "commandes ou YAML", l: "sh"|"yaml", f: "fichier" } ],
                 note: "explication / piège" } ] }
   Pas de cluster : on écrit sa réponse dans un brouillon, puis on
   s'auto-évalue critère par critère en la comparant à la solution.
   ========================================================= */
(function () {
  "use strict";
  var KEY = "k8scours.sim.v1";
  var K = window.K8S;
  function esc(s) { return K.esc(s); }
  function inline(s) { return esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>"); }
  function md(s) {
    var out = "", list = false;
    String(s).split("\n").forEach(function (l) {
      if (/^\s*- /.test(l)) { if (!list) { out += "<ul>"; list = true; } out += "<li>" + inline(l.replace(/^\s*- /, "")) + "</li>"; }
      else { if (list) { out += "</ul>"; list = false; } if (l.trim()) out += "<p>" + inline(l) + "</p>"; }
    });
    return out + (list ? "</ul>" : "");
  }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; } }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  function fmt(ms) { var s = Math.floor(ms / 1000); return Math.floor(s / 3600) + ":" + ("0" + Math.floor(s % 3600 / 60)).slice(-2) + ":" + ("0" + (s % 60)).slice(-2); }
  function fmtDate(t) { var d = new Date(t); return d.toLocaleDateString("fr-FR") + " " + d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }); }

  function Sim(el, courseId) {
    var cfg = window.KSIM && window.KSIM[courseId];
    if (!cfg) { el.innerHTML = "<p>Aucune tâche disponible.</p>"; return; }
    var parts = K.courses.filter(function (c) { return c.id === courseId; })[0].parts, names = {};
    parts.forEach(function (p) { if (p.num) names[p.num] = p.title; });
    var items = [], i = 0, end = 0, timer = null, finished = false;

    function intro() {
      var hist = (load()[courseId] || []).slice(-6).reverse();
      var byD = {}; cfg.taches.forEach(function (t) { byD[t.d] = (byD[t.d] || 0) + 1; });
      el.innerHTML = '<div class="quiz"><h3 style="margin-top:0">Conditions de la simulation</h3><ul>' +
        "<li><strong>" + total() + " tâches</strong> en <strong>" + (cfg.minutes / 60) + " heures</strong>, tirées parmi " + cfg.taches.length + " (" +
        Object.keys(byD).sort().map(function (d) { return "D" + d + " : " + byD[d]; }).join(", ") + "). Chaque tâche a un <strong>poids</strong>, comme à l'examen.</li>" +
        "<li>Pour chaque tâche, écris dans le <strong>brouillon</strong> les commandes et le YAML que tu taperais. Tu peux sauter une tâche et y revenir.</li>" +
        "<li>À la fin, tu compares ton brouillon à la solution et tu coches chaque critère réussi : le score est calculé avec les poids. Réussite à <strong>" + cfg.pass + " %</strong>.</li>" +
        "<li>Sois honnête : un critère « presque » réussi ne compte pas. À l'examen, un nom ou un namespace faux = 0.</li>" +
        "<li>⚠️ Ne recharge pas la page pendant la simulation.</li></ul>" +
        '<div class="q-actions" style="justify-content:flex-start"><button class="btn" id="sim-start">Commencer la simulation</button></div>' +
        "<h3>Mes simulations précédentes</h3>" + (hist.length ? '<div class="history"><div class="table-wrap"><table><tr><th>Date</th><th>Score</th><th>Durée</th></tr>' +
          hist.map(function (h) { return "<tr><td>" + fmtDate(h.d) + "</td><td>" + h.s + " %</td><td>" + h.min + " min</td></tr>"; }).join("") + "</table></div></div>"
          : '<p class="history">Aucune simulation pour l\'instant.</p>') + "</div>";
      el.querySelector("#sim-start").onclick = start;
    }
    function total() { return Object.keys(cfg.pick).reduce(function (a, d) { return a + cfg.pick[d]; }, 0); }
    function start() {
      items = [];
      Object.keys(cfg.pick).forEach(function (d) {
        shuffle(cfg.taches.filter(function (t) { return t.d === +d; })).slice(0, cfg.pick[d]).forEach(function (t) { items.push({ t: t, draft: "", done: false, flag: false, ok: [] }); });
      });
      items = shuffle(items); i = 0; finished = false;
      end = Date.now() + cfg.minutes * 60000; items.started = Date.now();
      timer = setInterval(tick, 1000);
      window.onbeforeunload = function () { return "La simulation en cours sera perdue."; };
      show();
    }
    function remaining() { return Math.max(0, end - Date.now()); }
    function tick() {
      var t = el.querySelector(".timer"), r = remaining();
      if (t) { t.textContent = "⏱ " + fmt(r); t.classList.toggle("low", r < 15 * 60000); }
      if (r <= 0) correction(true);
    }
    function saveDraft() { var ta = el.querySelector(".sim-draft"); if (ta) items[i].draft = ta.value; }
    function show() {
      var it = items[i], t = it.t, done = items.filter(function (x) { return x.done; }).length;
      el.innerHTML = '<div class="quiz sim"><div class="quiz-head"><span>Tâche ' + (i + 1) + "/" + items.length + " · " + done + " terminées</span>" +
        '<span class="timer">⏱ ' + fmt(remaining()) + "</span></div>" +
        '<div class="progress"><div style="width:' + (100 * done / items.length) + '%"></div></div>' +
        '<div class="sim-meta"><span class="badge">Poids ' + t.w + ' %</span><span class="badge muted">D' + t.d + " · " + esc(names[t.d] || "") + "</span></div>" +
        '<h3 class="sim-title">' + esc(t.titre) + "</h3>" +
        '<pre class="sim-ctx"><code>' + K.hl(t.ctx, "sh") + "</code></pre>" +
        '<div class="sim-enonce">' + md(t.enonce) + "</div>" +
        '<label class="oe-title" for="sim-draft">✏️ Mon brouillon (commandes, YAML…)</label>' +
        '<textarea id="sim-draft" class="sim-draft" spellcheck="false" placeholder="kubectl …">' + esc(it.draft) + "</textarea>" +
        '<div class="q-actions"><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost" id="sim-prev"' + (i ? "" : " disabled") + ">← Précédente</button>" +
        '<button class="btn ghost flag' + (it.flag ? " on" : "") + '" id="sim-flag">🚩 ' + (it.flag ? "Marquée" : "À revoir") + "</button>" +
        '<button class="btn ghost' + (it.done ? " flag on" : "") + '" id="sim-done">' + (it.done ? "✔ Terminée" : "Marquer terminée") + "</button></div>" +
        '<button class="btn" id="sim-next">' + (i + 1 < items.length ? "Suivante →" : "Terminer") + "</button></div>" +
        '<div class="grid-nav">' + items.map(function (x, j) {
          return '<button data-g="' + j + '" title="' + esc(x.t.titre) + " (" + x.t.w + ' %)" class="' + (x.done ? "answered " : "") + (x.flag ? "flagged " : "") + (j === i ? "cur" : "") + '">' + (j + 1) + "</button>";
        }).join("") + "</div>" +
        '<div class="q-actions"><span class="notice">bleu = terminée · 🚩 = à revoir · survol = titre et poids</span><button class="btn danger" id="sim-end">Terminer la simulation</button></div></div>';
      var ta = el.querySelector(".sim-draft");
      ta.addEventListener("input", function () { it.draft = ta.value; });
      ta.addEventListener("keydown", function (e) { // Tab insère deux espaces (YAML)
        if (e.key === "Tab") { e.preventDefault(); var a = ta.selectionStart; ta.value = ta.value.slice(0, a) + "  " + ta.value.slice(ta.selectionEnd); ta.selectionStart = ta.selectionEnd = a + 2; it.draft = ta.value; }
      });
      el.querySelector("#sim-prev").onclick = function () { saveDraft(); i--; show(); };
      el.querySelector("#sim-next").onclick = function () { saveDraft(); if (i + 1 < items.length) { i++; show(); } else confirmEnd(); };
      el.querySelector("#sim-flag").onclick = function () { saveDraft(); it.flag = !it.flag; show(); };
      el.querySelector("#sim-done").onclick = function () { saveDraft(); it.done = !it.done; show(); };
      el.querySelector("#sim-end").onclick = function () { saveDraft(); confirmEnd(); };
      el.querySelectorAll("[data-g]").forEach(function (b) { b.onclick = function () { saveDraft(); i = +b.getAttribute("data-g"); show(); }; });
    }
    function confirmEnd() {
      var left = items.filter(function (x) { return !x.done; }).length;
      if (window.confirm("Terminer la simulation et passer à la correction ?" + (left ? "\n• " + left + " tâche(s) non marquée(s) terminée(s)." : ""))) correction(false);
    }
    function score() {
      var got = 0, all = 0, perD = {};
      items.forEach(function (x) {
        var n = x.t.verif.length, k = x.ok.filter(Boolean).length, part = n ? x.t.w * k / n : 0;
        got += part; all += x.t.w;
        var d = perD[x.t.d] = perD[x.t.d] || { got: 0, all: 0 }; d.got += part; d.all += x.t.w;
      });
      return { pct: all ? Math.round(100 * got / all) : 0, perD: perD };
    }
    function correction(timeout) {
      if (finished) return; finished = true;
      clearInterval(timer); window.onbeforeunload = null;
      var minutes = Math.round((Math.min(Date.now(), end) - items.started) / 60000);
      items.forEach(function (x) { x.ok = x.t.verif.map(function () { return false; }); });
      var h = '<div class="quiz"><div class="sim-float">Score : <b id="sim-pct2">0 %</b></div>' + (timeout ? "<p><strong>⏱ Temps écoulé !</strong> Comme à l'examen, ce qui n'est pas fait ne compte pas.</p>" : "") +
        '<p>Pour chaque tâche, compare ton brouillon à la solution et <strong>coche les critères réellement remplis</strong>. Le score se met à jour en direct.</p>' +
        '<div class="sim-score"><div class="score-big" id="sim-pct">0 %</div><div id="sim-bars" class="domain-bars"></div>' +
        '<div class="q-actions" style="justify-content:flex-start"><button class="btn" id="sim-save">Enregistrer ce score</button><button class="btn ghost" id="sim-again">Nouvelle simulation</button></div></div>' +
        items.map(function (x, j) {
          var t = x.t;
          return '<div class="sim-corr"><div class="sim-meta"><span class="badge">Tâche ' + (j + 1) + " · poids " + t.w + ' %</span><span class="badge muted">D' + t.d + "</span>" +
            (x.done ? "" : '<span class="badge muted">non terminée</span>') + "</div><h3 class=\"sim-title\">" + esc(t.titre) + "</h3>" +
            '<details><summary>Revoir l\'énoncé</summary><pre class="sim-ctx"><code>' + K.hl(t.ctx, "sh") + "</code></pre>" + md(t.enonce) + "</details>" +
            '<div class="sim-cols"><div><div class="oe-title">✏️ Mon brouillon</div><pre class="q-code"><code>' + (x.draft.trim() ? esc(x.draft) : "(vide)") + "</code></pre></div>" +
            '<div><div class="oe-title">✅ Solution</div>' + t.sol.map(function (s) {
              return (s.f ? '<div class="code-label">' + esc(s.f) + "</div>" : "") + '<pre class="q-code"><code>' + K.hl(s.c, s.l || "sh") + "</code></pre>";
            }).join("") + "</div></div>" +
            '<div class="oe-title">☑️ Critères vérifiés par le correcteur</div><ul class="sim-verif">' + t.verif.map(function (v, k) {
              return '<li><label><input type="checkbox" data-t="' + j + '" data-k="' + k + '"><span>' + inline(v) + "</span></label></li>";
            }).join("") + "</ul>" + (t.note ? '<div class="feedback good">' + inline(t.note) + "</div>" : "") + "</div>";
        }).join("") + "</div>";
      el.innerHTML = h;
      function refresh() {
        var s = score();
        var pe = el.querySelector("#sim-pct"); pe.textContent = s.pct + " %"; pe.className = "score-big " + (s.pct >= cfg.pass ? "pass" : "fail");
        var p2 = el.querySelector("#sim-pct2"); p2.textContent = s.pct + " %"; p2.className = s.pct >= cfg.pass ? "pass" : "fail";
        el.querySelector("#sim-bars").innerHTML = Object.keys(s.perD).sort().map(function (d) {
          var p = Math.round(100 * s.perD[d].got / s.perD[d].all);
          return '<div class="domain-bar">Domaine ' + d + " · " + esc(names[d] || "") + " : <strong>" + p + " %</strong>" +
            '<div class="bar"><div style="width:' + p + "%;background:" + (p >= cfg.pass ? "var(--ok)" : "var(--warn)") + '"></div></div></div>';
        }).join("");
      }
      el.querySelectorAll(".sim-verif input").forEach(function (c) {
        c.onchange = function () { items[+c.getAttribute("data-t")].ok[+c.getAttribute("data-k")] = c.checked; refresh(); };
      });
      el.querySelector("#sim-save").onclick = function () {
        var d = load(); d[courseId] = d[courseId] || []; d[courseId].push({ d: Date.now(), s: score().pct, min: minutes }); save(d);
        this.textContent = "✓ Enregistré"; this.disabled = true;
      };
      el.querySelector("#sim-again").onclick = intro;
      refresh();
      window.scrollTo({ top: el.offsetTop - 70 });
    }
    intro();
  }

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("[data-sim]").forEach(function (el) { Sim(el, el.getAttribute("data-sim")); });
  });
})();
