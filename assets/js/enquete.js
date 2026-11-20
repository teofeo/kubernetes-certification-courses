/* =========================================================
   enquete.js — moteur des enquêtes interactives CloudPizza
   (données : assets/js/enquetes-data.js, window.CPENQ)

   Format d'une enquête :
     { id, cert: "kcna"|"kcsa", titre, accroche, perso, decor,
       refs: [ids de pages],
       etapes: [
         { txt: "récit", ev: [{ c: "sortie", l: "sh" }], q: "Que fais-tu ?",
           ch: [ { t: "choix", ok: true, fb: "retour", ev: [...] (facultatif), m: minutes }, … ] }
       ],
       fin: { txt: "dénouement", lecons: ["…"] } }
   - exactement un choix ok par étape ; les choix sont mélangés ;
   - un mauvais choix coûte des minutes d'indisponibilité et on peut réessayer.
   ========================================================= */
(function () {
  "use strict";
  var KEY = "k8scours.enquetes.v1";
  var K = window.K8S, E = window.CPENQ || [];
  function esc(s) { return K.esc(s); }
  function md(s) { return esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>"); }
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; } }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function stars(n) { return "★★★".slice(0, n) + '<span class="st-off">' + "★★★".slice(0, 3 - n) + "</span>"; }
  function starsFor(errors) { return errors === 0 ? 3 : errors <= 2 ? 2 : 1; }
  function evHTML(list) {
    return (list || []).map(function (x) {
      return (x.f ? '<div class="code-label">' + esc(x.f) + "</div>" : "") + '<pre class="term"><code>' + K.hl(x.c, x.l || "sh") + "</code></pre>";
    }).join("");
  }
  var PERSOS = { bruno: "👨‍🍳 Bruno", sofia: "👩‍💼 Sofia", malik: "👨‍💻 Malik", jade: "👩‍🔧 Jade", ines: "🕵️‍♀️ Inès", nora: "👩‍🎓 Nora" };

  var el;

  /* ---------- liste des enquêtes ---------- */
  function list() {
    var D = load();
    var certs = [["kcna", "KCNA · Faire tourner CloudPizza"], ["kcsa", "KCSA · Protéger CloudPizza"], ["ckad", "CKAD · Construire et livrer le programme fidélité"]];
    var done = E.filter(function (e) { return D[e.id]; }).length;
    var h = '<p class="notice">' + done + " enquête(s) résolue(s) sur " + E.length + ". Tes étoiles restent dans ce navigateur.</p>";
    certs.forEach(function (c) {
      var l = E.filter(function (e) { return e.cert === c[0]; });
      if (!l.length) return;
      h += "<h2>" + esc(c[1]) + '</h2><div class="cards enq-cards">';
      l.forEach(function (e, i) {
        var r = D[e.id];
        h += '<a class="card enq-card" href="#e=' + e.id + '"><span class="tag">Enquête ' + (i + 1) + " · " + e.etapes.length + " étapes</span>" +
          "<h3>" + esc(e.titre) + "</h3><p>" + md(e.accroche) + "</p>" +
          '<div class="enq-stars">' + (r ? stars(r.best) + ' <span class="notice">résolue</span>' : '<span class="notice">🔍 à résoudre</span>') + "</div></a>";
      });
      h += "</div>";
    });
    el.innerHTML = h;
    document.title = "Les enquêtes interactives · Cours Kubernetes";
  }

  /* ---------- une enquête ---------- */
  function play(e) {
    var step = 0, minutes = 0, errors = 0, log = [];
    document.title = e.titre + " · Enquêtes CloudPizza";

    function header() {
      return '<div class="enq-head"><a href="#" class="enq-back">← Toutes les enquêtes</a>' +
        '<span class="enq-clock" title="Minutes d\'indisponibilité ou de risque accumulées">⏱ <strong>' + minutes + "</strong> min</span></div>" +
        '<h1 class="enq-title">🕵️ ' + esc(e.titre) + "</h1>" +
        '<div class="progress"><div style="width:' + (100 * step / e.etapes.length) + '%"></div></div>';
    }
    function render() {
      var h = header();
      h += '<div class="box scenario"><span class="box-title">🍕 Le décor</span><p>' + md(e.decor) + "</p></div>";
      h += log.join("");
      if (step < e.etapes.length) {
        var s = e.etapes[step];
        h += '<div class="enq-step"><div class="enq-num">Étape ' + (step + 1) + "/" + e.etapes.length + "</div>" +
          (s.txt ? "<p>" + md(s.txt) + "</p>" : "") + evHTML(s.ev) +
          '<div class="q-text">' + md(s.q) + '</div><div class="opts">' +
          s.order.map(function (j) {
            var c = s.ch[j], tried = s.tried && s.tried[j];
            return '<button class="opt' + (tried ? " wrong" : "") + '" data-j="' + j + '"' + (tried ? " disabled" : "") + '><span class="letter">' + "ABCDEF"[s.order.indexOf(j)] + "</span><span>" + md(c.t) + "</span></button>";
          }).join("") + "</div><div class=\"enq-fb\">" + (s.lastFb || "") + "</div></div>";
      } else {
        var n = starsFor(errors), D = load(), prev = D[e.id];
        if (!prev || n > prev.best) { D[e.id] = { best: n, d: Date.now() }; save(D); }
        h += '<div class="box retenir enq-end"><span class="box-title">✅ Affaire résolue</span>' +
          '<div class="enq-score"><span class="enq-big">' + stars(n) + "</span><span>" + minutes + " min · " + errors + " fausse(s) piste(s)</span></div>" +
          "<p>" + md(e.fin.txt) + "</p><h3>📌 Les leçons de l'enquête</h3><ul>" + e.fin.lecons.map(function (l) { return "<li>" + md(l) + "</li>"; }).join("") + "</ul></div>";
        var refs = (e.refs || []).filter(function (id) { return K.byId[id]; });
        if (refs.length) h += '<div class="repo-refs"><span class="oe-title">📖 Pour revoir les notions</span><ul>' + refs.map(function (id) {
          var p = K.byId[id]; return '<li><a href="' + K.href(id) + '"><span class="badge muted">' + p.course.title + (p.sub ? " " + p.sub.code : "") + "</span> " + esc(p.title) + "</a></li>";
        }).join("") + "</ul></div>";
        h += '<div class="q-actions"><button class="btn ghost" id="enq-again">Rejouer</button><a class="btn" href="#" style="text-decoration:none">Enquête suivante →</a></div>';
      }
      el.innerHTML = h;
      K.highlight(el);
      bind();
    }
    function bind() {
      el.querySelectorAll(".opt[data-j]").forEach(function (b) { b.onclick = function () { choose(+b.getAttribute("data-j")); }; });
      var again = el.querySelector("#enq-again"); if (again) again.onclick = function () { play(e); };
      var next = el.querySelector('.q-actions a.btn');
      if (next) {
        var i = E.indexOf(e), nx = E[i + 1];
        next.setAttribute("href", nx ? "#e=" + nx.id : "#");
        if (!nx) next.textContent = "Toutes les enquêtes";
      }
    }
    function choose(j) {
      var s = e.etapes[step], c = s.ch[j];
      minutes += c.m || (c.ok ? 2 : 10);
      if (c.ok) {
        log.push('<div class="enq-done"><div class="enq-num">Étape ' + (step + 1) + " · " + md(s.q) + "</div>" +
          '<div class="enq-choice ok">✔ ' + md(c.t) + "</div>" + evHTML(c.ev) + '<div class="feedback good">' + md(c.fb) + "</div></div>");
        step++;
        if (e.etapes[step]) prepare(e.etapes[step]);
        render();
        var last = el.querySelector(".enq-step, .enq-end");
        if (last) last.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        errors++;
        s.tried = s.tried || {}; s.tried[j] = true;
        s.lastFb = '<div class="feedback bad"><span class="verdict">❌ Fausse piste · +' + (c.m || 10) + " min</span>" + md(c.fb) + "</div>" + evHTML(c.ev);
        render();
        var fb = el.querySelector(".enq-fb"); if (fb) fb.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }
    function prepare(s) { s.order = shuffle(s.ch.map(function (_, i) { return i; })); s.tried = {}; s.lastFb = ""; }
    prepare(e.etapes[0]);
    render();
    window.scrollTo({ top: 0 });
  }

  function route() {
    var m = location.hash.match(/e=([\w-]+)/), e = m && E.filter(function (x) { return x.id === m[1]; })[0];
    var intro = document.getElementById("enq-intro");
    if (intro) intro.style.display = e ? "none" : "";
    if (e) play(e); else { list(); }
  }
  document.addEventListener("DOMContentLoaded", function () {
    el = document.querySelector("[data-enquetes]");
    if (!el) return;
    route();
    window.addEventListener("hashchange", function () { route(); window.scrollTo({ top: 0 }); });
  });
})();
