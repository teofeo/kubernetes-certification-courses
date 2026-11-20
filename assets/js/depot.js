/* =========================================================
   depot.js — visualiseur du dépôt Git de CloudPizza
   (données : assets/js/cloudpizza-repo.js)
   Lien direct vers un fichier : depot.html#f=base/livraison/rbac.yaml&e=diff
   ========================================================= */
(function () {
  "use strict";
  var STAGE_KEY = "k8scours.depot.stage";
  var R = window.CPREPO, K = window.K8S;
  var order = R.stages.map(function (s) { return s.id; });

  function esc(s) { return K.esc(s); }
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  /* contenu d'un fichier à une étape : la dernière version définie jusqu'à cette étape */
  function content(f, stage) {
    var idx = order.indexOf(stage), v = null;
    for (var i = 0; i <= idx; i++) if (f.s[order[i]] != null) v = f.s[order[i]];
    return v;
  }
  function note(f, stage) { return (f.n && f.n[stage]) || []; }
  function status(f) { // par rapport à l'étape précédente, pour la dernière étape
    var last = order[order.length - 1], prev = order[order.length - 2];
    var a = content(f, prev), b = content(f, last);
    if (a == null && b != null) return "new";
    if (a != null && b != null && a !== b) return "mod";
    return "same";
  }
  function lang(f) { return f.lang || "yaml"; }

  /* ---------- diff ligne à ligne (LCS) ---------- */
  function diff(a, b) {
    var A = a ? a.split("\n") : [], B = b ? b.split("\n") : [], n = A.length, m = B.length;
    var T = []; for (var i = 0; i <= n; i++) { T.push(new Array(m + 1).fill(0)); }
    for (i = n - 1; i >= 0; i--) for (var j = m - 1; j >= 0; j--)
      T[i][j] = A[i] === B[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
    var out = []; i = 0; j = 0;
    while (i < n && j < m) {
      if (A[i] === B[j]) { out.push([" ", A[i]]); i++; j++; }
      else if (T[i + 1][j] >= T[i][j + 1]) { out.push(["-", A[i]]); i++; }
      else { out.push(["+", B[j]]); j++; }
    }
    while (i < n) out.push(["-", A[i++]]);
    while (j < m) out.push(["+", B[j++]]);
    return out;
  }

  /* ---------- arborescence ---------- */
  function tree() {
    var root = { dirs: {}, files: [] };
    R.files.forEach(function (f) {
      var parts = f.path.split("/"), node = root;
      for (var i = 0; i < parts.length - 1; i++) { node = node.dirs[parts[i]] = node.dirs[parts[i]] || { dirs: {}, files: [] }; }
      node.files.push(f);
    });
    return root;
  }
  var TREE = tree();

  var state = { file: R.files[0].path, stage: get(STAGE_KEY) || order[0], open: {} };
  if (state.stage !== "diff" && order.indexOf(state.stage) < 0) state.stage = order[0];

  function readHash() {
    var h = location.hash.replace(/^#/, ""), p = {};
    h.split("&").forEach(function (kv) { var x = kv.split("="); if (x[0]) p[x[0]] = decodeURIComponent(x[1] || ""); });
    if (p.f && byPath(p.f)) state.file = p.f;
    if (p.e && (p.e === "diff" || order.indexOf(p.e) >= 0)) state.stage = p.e;
  }
  function writeHash() { history.replaceState(null, "", "#f=" + encodeURIComponent(state.file).replace(/%2F/g, "/") + "&e=" + state.stage); }
  function byPath(p) { return R.files.filter(function (f) { return f.path === p; })[0]; }

  function visibleStage() { return state.stage === "diff" ? order[order.length - 1] : state.stage; }

  function treeHTML(node, depth, prefix) {
    var h = "";
    Object.keys(node.dirs).sort().forEach(function (d) {
      var path = prefix + d + "/";
      if (state.open[path] == null && (state.file.indexOf(path) === 0 || depth === 0)) state.open[path] = true;
      var open = !!state.open[path];
      h += '<details class="rt-dir" data-dir="' + esc(path) + '"' + (open ? " open" : "") + "><summary>📁 " + esc(d) + "</summary>" + treeHTML(node.dirs[d], depth + 1, path) + "</details>";
    });
    node.files.slice().sort(function (a, b) { return a.path < b.path ? -1 : 1; }).forEach(function (f) {
      var st = status(f), absent = content(f, visibleStage()) == null;
      var name = f.path.split("/").pop();
      var tag = "";
      if (state.stage === "diff" || state.stage === order[order.length - 1]) {
        if (st === "new") tag = '<span class="rt-tag new" title="Ajouté à la dernière étape">nouveau</span>';
        else if (st === "mod") tag = '<span class="rt-tag mod" title="Modifié à la dernière étape">modifié</span>';
      }
      h += '<button class="rt-file' + (f.path === state.file ? " on" : "") + (absent ? " absent" : "") + '" data-f="' + esc(f.path) + '">' +
        '<span class="rt-ico">' + (lang(f) === "yaml" ? "📄" : "📝") + "</span>" + esc(name) + tag + "</button>";
    });
    return h;
  }

  function codeHTML(f) {
    var st = visibleStage();
    if (state.stage === "diff") {
      var prev = order[order.length - 2];
      var a = content(f, prev), b = content(f, st);
      var lastLab = R.stages[R.stages.length - 1].label.replace(/^Fin de la /, "");
      if (a === b) return '<p class="notice">Aucun changement pendant la ' + esc(lastLab) + ' : ce fichier est identique aux deux dernières étapes.</p><pre class="repo-code"><code>' + K.hl(b || "", lang(f)) + "</code></pre>";
      var d = diff(a, b), add = 0, del = 0;
      var lines = d.map(function (x) {
        if (x[0] === "+") add++; else if (x[0] === "-") del++;
        var cls = x[0] === "+" ? "add" : x[0] === "-" ? "del" : "ctx";
        return '<span class="dl ' + cls + '"><span class="dm">' + (x[0] === " " ? " " : x[0]) + "</span>" + (K.hl(x[1] || " ", lang(f)) || " ") + "</span>";
      }).join("");
      return '<p class="notice">' + (a == null ? "Fichier <strong>créé</strong> pendant la " + esc(lastLab) + "." : "Ce que la " + esc(lastLab) + " a changé : ") +
        ' <span class="d-add">+' + add + '</span> <span class="d-del">−' + del + "</span></p>" +
        '<pre class="repo-code diff"><code>' + lines + "</code></pre>";
    }
    var c = content(f, st);
    if (c == null) {
      var first = order.filter(function (s) { return f.s[s] != null; })[0];
      var lab = R.stages.filter(function (s) { return s.id === first; })[0];
      return '<div class="repo-absent">🕰️ Ce fichier n\'existe pas encore à cette étape. Il apparaît à la <strong>' + esc(lab ? lab.label.toLowerCase() : first) + "</strong>." +
        ' <button class="btn ghost" data-stage="' + first + '">Le voir</button></div>';
    }
    return '<pre class="repo-code"><code>' + K.hl(c, lang(f)) + "</code></pre>";
  }

  function notesHTML(f) {
    var list;
    if (state.stage === "diff") {
      list = [];
      order.forEach(function (s) { note(f, s).forEach(function (n) { list.push([s, n]); }); });
    } else list = note(f, state.stage).map(function (n) { return [state.stage, n]; });
    if (!list.length) return "";
    return '<div class="box idea repo-notes"><span class="box-title">💡 Ce qu\'il faut remarquer</span><ul>' +
      list.map(function (x) { return "<li>" + (state.stage === "diff" ? '<span class="badge muted">' + x[0].toUpperCase() + "</span> " : "") + mdInline(x[1]) + "</li>"; }).join("") + "</ul></div>";
  }
  function mdInline(s) { return esc(s).replace(/`([^`]+)`/g, "<code>$1</code>"); }

  function refsHTML(f) {
    var refs = (f.r || []).filter(function (id) { return K.byId[id]; });
    if (!refs.length) return "";
    return '<div class="repo-refs"><span class="oe-title">📖 Expliqué dans le cours</span><ul>' + refs.map(function (id) {
      var p = K.byId[id];
      return '<li><a href="' + K.href(id) + '"><span class="badge muted">' + p.course.title + (p.sub ? " " + p.sub.code : "") + "</span> " + esc(p.title) + "</a></li>";
    }).join("") + "</ul></div>";
  }

  function stats() {
    var n = 0, m = 0;
    R.files.forEach(function (f) { var s = status(f); if (s === "new") n++; if (s === "mod") m++; });
    return { total: R.files.length, nw: n, mod: m };
  }

  var el;
  function render(scrollFile) {
    var f = byPath(state.file);
    var st = stats();
    var tabs = R.stages.map(function (s) {
      return '<button class="seg' + (state.stage === s.id ? " on" : "") + '" data-stage="' + s.id + '"><strong>' + esc(s.label) + "</strong><small>" + esc(s.sub) + "</small></button>";
    }).join("") + '<button class="seg' + (state.stage === "diff" ? " on" : "") + '" data-stage="diff"><strong>± Différences</strong><small>' + st.mod + " modifiés · " + st.nw + " nouveaux</small></button>";
    el.innerHTML =
      '<div class="repo-head"><span class="repo-url">🔗 ' + esc(R.url) + '</span><span class="notice">' + st.total + " fichiers</span></div>" +
      '<div class="segs">' + tabs + "</div>" +
      '<div class="repo">' +
      '<nav class="repo-tree" aria-label="Fichiers du dépôt"><div class="rt-root">📦 ' + esc(R.name) + "/</div>" + treeHTML(TREE, 0, "") + "</nav>" +
      '<section class="repo-file">' +
      '<div class="rf-head"><code class="rf-path">' + esc(f.path) + '</code><button class="icon-btn" id="rf-copy" title="Copier le contenu">📋 Copier</button></div>' +
      notesHTML(f) + codeHTML(f) + refsHTML(f) + "</section></div>";

    el.querySelectorAll("[data-stage]").forEach(function (b) {
      b.onclick = function () { state.stage = b.getAttribute("data-stage"); set(STAGE_KEY, state.stage); writeHash(); render(); };
    });
    el.querySelectorAll("details.rt-dir").forEach(function (d) {
      d.addEventListener("toggle", function () { state.open[d.getAttribute("data-dir")] = d.open; });
    });
    el.querySelectorAll("[data-f]").forEach(function (b) {
      b.onclick = function () {
        state.file = b.getAttribute("data-f"); writeHash(); render(true);
        if (window.innerWidth < 900) el.querySelector(".repo-file").scrollIntoView({ behavior: "smooth", block: "start" });
      };
    });
    el.querySelector("#rf-copy").onclick = function () {
      var c = content(f, visibleStage()) || "";
      var btn = this;
      (navigator.clipboard ? navigator.clipboard.writeText(c) : Promise.reject()).then(function () { btn.textContent = "✓ Copié"; }, function () { btn.textContent = "Copie impossible"; });
      setTimeout(function () { btn.textContent = "📋 Copier"; }, 1500);
    };
    if (scrollFile) { var on = el.querySelector(".rt-file.on"); if (on && on.scrollIntoView) on.scrollIntoView({ block: "nearest" }); }
  }

  document.addEventListener("DOMContentLoaded", function () {
    el = document.querySelector("[data-depot]");
    if (!el || !R) return;
    readHash();
    render();
    window.addEventListener("hashchange", function () { readHash(); render(true); });
  });
})();
