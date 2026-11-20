/* =========================================================
   quiz.js — moteur des quiz, de l'examen blanc et de
   la révision des erreurs.

   Format d'une banque (assets/js/questions/<cours>/<code>.js) :
     (window.KQB = window.KQB || []).push({ bank: "kcna-1.1", qs: [
       { q: "Question ?", o: ["bonne réponse", "mauvaise", "mauvaise", "mauvaise"],
         x: ["pourquoi c'est juste", "pourquoi c'est faux", "…", "…"],   // une explication par choix
         e: "Explication.", p: "07-pod" },
       { q: "Question à 2 réponses ?", k: 2, o: ["bonne", "bonne", "mauvaise", "mauvaise"], e: "...", p: "..." }
     ]});
   - les k premières options (k = 1 par défaut) sont les bonnes ;
     l'ordre est mélangé à l'affichage.
   - p = nom du fichier de la page de cours (sans .html) dans le sous-domaine.
   - questions « à lire » (atelier) : c = bloc de code affiché sous la question,
     cl = langage ("yaml", "sh" ou "txt", défaut "yaml"), cf = nom du fichier (facultatif),
     t = "yaml" (lire un manifeste) ou "sortie" (lire une sortie de commande).
   - commande à taper : t = "cmd", r = [commandes acceptées] (pas de o ni de x) ;
     la comparaison tolère l'alias k, les abréviations de ressources, les options
     courtes ou longues, « --opt valeur » ou « --opt=valeur », et l'ordre des options.
     Ces questions sont exclues de l'examen blanc (QCM).
   ========================================================= */
(function () {
  "use strict";
  var KEY = "k8scours.quiz.v1";
  var EXAM = {
    kcna: { total: 60, minutes: 90, pass: 75, split: { 1: 26, 2: 17, 3: 10, 4: 7 } },
    kcsa: { total: 60, minutes: 90, pass: 75, split: { 1: 8, 2: 13, 3: 13, 4: 10, 5: 10, 6: 6 } },
    ckad: { total: 60, minutes: 90, pass: 66, split: { 1: 12, 2: 12, 3: 9, 4: 15, 5: 12 } }
  };

  /* ---------- stockage ---------- */
  function load() {
    try { var d = JSON.parse(localStorage.getItem(KEY) || "null"); if (d && d.q && d.h) return d; } catch (e) {}
    return { q: {}, h: {} };
  }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  var DB = load();

  function stat(id) { return DB.q[id] || { s: 0, w: 0, st: 0 }; }
  function record(id, ok) {
    var s = stat(id);
    s.s++; if (ok) s.st++; else { s.w++; s.st = 0; }
    DB.q[id] = s;
  }
  function isError(id) { var s = DB.q[id]; return !!(s && s.w > 0 && s.st < 3); }
  function pushHistory(key, score, total) {
    (DB.h[key] = DB.h[key] || []).push({ d: Date.now(), s: score, t: total });
    if (DB.h[key].length > 30) DB.h[key].shift();
    save(DB);
  }

  /* ---------- utilitaires ---------- */
  function esc(s) { return window.K8S.esc(s); }
  function md(s) { // `code` et **gras** dans les questions et explications
    return esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  }
  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function weight(q) { var s = DB.q[q.id]; if (s && s.w > 0 && s.st < 3) return 4; if (!s || !s.s) return 2; return 1; }
  function pick(pool, n) { // tirage pondéré sans remise : les erreurs et les questions jamais vues sortent plus souvent
    return pool.map(function (q) { return { q: q, k: Math.pow(Math.random(), 1 / weight(q)) }; })
      .sort(function (a, b) { return b.k - a.k; }).slice(0, n).map(function (x) { return x.q; });
  }
  function fmtDate(t) { var d = new Date(t); return d.toLocaleDateString("fr-FR") + " " + d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }); }
  function letters(i) { return "ABCDEFGH"[i]; }

  /* ---------- chargement des banques ---------- */
  var ALL = [];
  function loadBanks() {
    (window.KQB || []).forEach(function (b) {
      var sub = window.K8S.subs[b.bank];
      if (!sub) { console.warn("Banque inconnue :", b.bank); return; }
      b.qs.forEach(function (raw) {
        var k = raw.k || 1;
        ALL.push({
          id: b.bank + ":" + hash(raw.c ? raw.q + "\n" + raw.c : raw.q), bank: b.bank, sub: sub, domain: sub.part.num, course: sub.course.id,
          q: raw.q, k: k, e: raw.e || "", c: raw.c || "", cl: raw.cl || "yaml", cf: raw.cf || "", t: raw.t || "",
          opts: (raw.o || []).map(function (t, i) { return { t: t, ok: i < k, x: (raw.x && raw.x[i]) || "" }; }),
          r: raw.r || null,
          page: raw.p ? sub.part.dir + sub.dir + raw.p : null
        });
      });
    });
  }
  function explList(it) { // explication de chaque choix, dans l'ordre affiché
    return '<ul class="opt-expl">' + it.opts.map(function (o, j) {
      var picked = it.sel.indexOf(j) >= 0;
      return '<li class="' + (o.ok ? "c" : "w") + (picked ? " picked" : "") + '"><div class="oe-head"><span class="letter">' + letters(j) + "</span>" +
        '<span class="oe-opt">' + md(o.t) + "</span>" +
        '<span class="oe-tag">' + (o.ok ? "✔ bonne" : "✘ fausse") + (picked ? " · ton choix" : "") + "</span></div>" +
        (o.x ? '<div class="oe-x">' + md(o.x) + "</div>" : "") + "</li>";
    }).join("") + "</ul>";
  }
  function codeHTML(q) {
    if (!q.c) return "";
    return (q.cf ? '<div class="code-label">' + esc(q.cf) + "</div>" : "") +
      '<pre class="q-code"><code>' + window.K8S.hl(q.c, q.cl) + "</code></pre>";
  }

  /* ---------- clavier : un seul « propriétaire » à la fois (la question affichée) ---------- */
  var keyOwner = null; // { el, pick(j), enter(), left(), right(), flag() }
  function own(el, h) {
    if (keyOwner && keyOwner.el !== el) keyOwner.el.removeAttribute("data-keys-owner");
    keyOwner = h ? (h.el = el, h) : null;
    if (h) el.setAttribute("data-keys-owner", "1"); else el.removeAttribute("data-keys-owner");
  }
  function release(el) { if (keyOwner && keyOwner.el === el) keyOwner = null; el.removeAttribute("data-keys-owner"); }
  document.addEventListener("keydown", function (e) {
    var h = keyOwner;
    if (!h || !document.body.contains(h.el) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (document.querySelector(".overlay.open")) return;
    var t = e.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    var k = e.key, j = -1;
    if (/^[1-8]$/.test(k)) j = +k - 1;
    else if (/^[a-hA-H]$/.test(k) && k.toLowerCase() !== "m") j = k.toLowerCase().charCodeAt(0) - 97;
    var done = false;
    if (j >= 0 && h.pick) done = h.pick(j) !== false;
    else if (k === "Enter" && h.enter) { h.enter(); done = true; }
    else if (k === "ArrowLeft" && h.left) { h.left(); done = true; }
    else if (k === "ArrowRight" && h.right) { h.right(); done = true; }
    else if ((k === "m" || k === "M") && h.flag) { h.flag(); done = true; }
    if (done) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  /* ---------- commandes à taper ---------- */
  var RES = { po: "pods", pod: "pods", pods: "pods", deploy: "deployments", deployment: "deployments", deployments: "deployments",
    svc: "services", service: "services", services: "services", cm: "configmaps", configmap: "configmaps", configmaps: "configmaps",
    ns: "namespaces", namespace: "namespaces", namespaces: "namespaces", sa: "serviceaccounts", serviceaccount: "serviceaccounts", serviceaccounts: "serviceaccounts",
    rs: "replicasets", replicaset: "replicasets", replicasets: "replicasets", ds: "daemonsets", daemonset: "daemonsets", daemonsets: "daemonsets",
    sts: "statefulsets", statefulset: "statefulsets", statefulsets: "statefulsets", cj: "cronjobs", cronjob: "cronjobs", cronjobs: "cronjobs",
    job: "jobs", jobs: "jobs", ing: "ingresses", ingress: "ingresses", ingresses: "ingresses", netpol: "networkpolicies", networkpolicy: "networkpolicies", networkpolicies: "networkpolicies",
    pvc: "persistentvolumeclaims", persistentvolumeclaim: "persistentvolumeclaims", persistentvolumeclaims: "persistentvolumeclaims",
    pv: "persistentvolumes", persistentvolume: "persistentvolumes", persistentvolumes: "persistentvolumes",
    hpa: "horizontalpodautoscalers", horizontalpodautoscaler: "horizontalpodautoscalers", horizontalpodautoscalers: "horizontalpodautoscalers",
    secret: "secrets", secrets: "secrets", no: "nodes", node: "nodes", nodes: "nodes", ep: "endpoints", endpoints: "endpoints",
    role: "roles", roles: "roles", rolebinding: "rolebindings", rolebindings: "rolebindings", quota: "resourcequotas", resourcequota: "resourcequotas", resourcequotas: "resourcequotas",
    limits: "limitranges", limitrange: "limitranges", limitranges: "limitranges", crd: "customresourcedefinitions", crds: "customresourcedefinitions",
    customresourcedefinition: "customresourcedefinitions", customresourcedefinitions: "customresourcedefinitions", ev: "events", event: "events", events: "events" };
  var SHORT = { n: "namespace", o: "output", l: "selector", c: "container", i: "stdin", t: "tty", A: "all-namespaces", w: "watch", L: "label-columns", R: "recursive", k: "kustomize" };
  var BOOL = ["stdin", "tty", "all-namespaces", "watch", "rm", "previous", "show-labels", "overwrite", "all", "force", "prefix", "all-containers", "follow", "recursive", "list", "create-namespace", "wait", "atomic", "no-headers", "timestamps", "dry-run", "command", "export", "no-hooks", "debug", "reuse-values", "include-crds"];
  function tokens(cmd) {
    var out = [], m, re = /"([^"]*)"|'([^']*)'|(\S+)/g;
    while ((m = re.exec(cmd))) out.push(m[1] != null ? m[1] : m[2] != null ? m[2] : m[3]);
    return out;
  }
  function normCmd(cmd) {
    var tk = tokens(String(cmd).trim().replace(/^\$\s*/, "")), pos = [], flags = [], tail = [], i, sub = "";
    if (tk[0] === "k") tk[0] = "kubectl";
    var dd = tk.indexOf("--");
    if (dd >= 0) { tail = tk.slice(dd + 1); tk = tk.slice(0, dd); }
    for (i = 0; i < tk.length; i++) {
      var t = tk[i], name = null, val = null;
      if (/^--[^=]+=/.test(t)) { name = t.slice(2, t.indexOf("=")); val = t.slice(t.indexOf("=") + 1); }
      else if (/^--/.test(t)) name = t.slice(2);
      else if (/^-[A-Za-z]{2,}$/.test(t) && !/^-o/.test(t)) { // -it, -ti
        t.slice(1).split("").forEach(function (ch) { flags.push((SHORT[ch] || ch) + "="); });
        continue;
      } else if (/^-o./.test(t)) { name = "output"; val = t.slice(2).replace(/^=/, ""); }
      else if (/^-[A-Za-z]=/.test(t)) { name = SHORT[t[1]] || t[1]; val = t.slice(3); }
      else if (/^-[A-Za-z]$/.test(t)) {
        var ch = t[1];
        name = SHORT[ch] || ch;
        if (sub === "logs" && ch === "f") name = "follow";
        else if (sub === "logs" && ch === "p") name = "previous";
        else if (ch === "f") name = "filename";
      }
      if (name != null) {
        if (val == null && BOOL.indexOf(name) < 0 && i + 1 < tk.length && !/^-/.test(tk[i + 1])) val = tk[++i];
        if (name === "dry-run" && val == null) val = "client";
        if (BOOL.indexOf(name) >= 0 && name !== "dry-run" && val === "true") val = null;
        flags.push(name + "=" + (val == null ? "" : val));
        continue;
      }
      // positionnel : type/nom → type nom, alias de ressources
      if (pos.length >= 1 && !sub) sub = t;
      var parts = t.indexOf("/") > 0 && RES[t.split("/")[0].toLowerCase()] ? [t.split("/")[0], t.split("/").slice(1).join("/")] : [t];
      parts.forEach(function (p, j) {
        var low = p.toLowerCase();
        if (j === 0 && RES[low] && pos.length >= 1) p = RES[low];
        if (j === 0 && low.indexOf(",") > 0 && low.split(",").every(function (x) { return RES[x]; })) p = low.split(",").map(function (x) { return RES[x]; }).sort().join(",");
        pos.push(p);
      });
    }
    return pos.join(" ") + " | " + flags.sort().join(" ") + (tail.length ? " -- " + tail.join(" ") : "");
  }
  function cmdMatch(typed, answers) {
    var n = normCmd(typed);
    return (answers || []).some(function (a) { return normCmd(a) === n; });
  }
  window.K8S_normCmd = normCmd; // utilisé par tools/check-questions.js

  function prepare(q) { return { src: q, opts: shuffle(q.opts), sel: [], typed: "", ok: false }; }
  function isRight(it) {
    if (it.src.t === "cmd") return it.ok;
    if (it.sel.length !== it.src.k) return false;
    return it.sel.every(function (i) { return it.opts[i].ok; });
  }
  function pageLink(q) {
    if (!q.page) return "";
    var p = window.K8S.byId[q.page];
    return '<a class="more" href="' + window.K8S.href(q.page) + '">📖 Revoir : ' + esc(p ? p.title : q.page) + "</a>";
  }
  function historyHTML(key) {
    var h = (DB.h[key] || []).slice(-6).reverse();
    if (!h.length) return '<p class="history">Aucune tentative pour l\'instant.</p>';
    return '<div class="history"><div class="table-wrap"><table><tr><th>Date</th><th>Score</th></tr>' +
      h.map(function (x) { return "<tr><td>" + fmtDate(x.d) + "</td><td>" + x.s + "/" + x.t + " (" + Math.round(100 * x.s / x.t) + " %)</td></tr>"; }).join("") +
      "</table></div></div>";
  }

  /* =========================================================
     MODE ENTRAÎNEMENT (quiz de sous-domaine et « mes erreurs »)
     ========================================================= */
  function Train(el, pool, key, opts) {
    var items = [], i = 0, score = 0, mistakes = [];

    function start(n) {
      items = pick(pool, n).map(prepare); i = 0; score = 0; mistakes = [];
      // ordre final mélangé (le tirage pondéré a déjà fait le choix des questions)
      items = shuffle(items);
      show();
    }
    function intro() {
      release(el);
      if (!pool.length) { el.innerHTML = opts.empty || "<p>Aucune question disponible.</p>"; return; }
      var errs = pool.filter(function (q) { return isError(q.id); }).length;
      var counts = [10, 20].filter(function (n) { return n < pool.length; });
      var h = '<div class="quiz"><p><strong>' + pool.length + " questions</strong> " + (opts.label || "dans cette banque") +
        (errs ? " · dont <strong>" + errs + "</strong> à retravailler (elles sortiront plus souvent)" : "") + ".</p>" +
        "<p class=\"notice\">À chaque tentative : nouveau tirage, questions et réponses mélangées. Correction et explication après chaque réponse.</p>" +
        '<div class="q-actions" style="justify-content:flex-start">' +
        counts.map(function (n) { return '<button class="btn" data-n="' + n + '">' + n + " questions</button>"; }).join("") +
        '<button class="btn ghost" data-n="' + pool.length + '">Toutes (' + pool.length + ")</button></div>" +
        "<h3>Mes dernières tentatives</h3>" + historyHTML(key) + "</div>";
      el.innerHTML = h;
      el.querySelectorAll("[data-n]").forEach(function (b) { b.onclick = function () { start(+b.getAttribute("data-n")); }; });
    }
    function showCmd() {
      var it = items[i], q = it.src, done = false;
      el.innerHTML = '<div class="quiz"><div class="quiz-head"><span>Question ' + (i + 1) + "/" + items.length + " · " + esc(q.sub.title) + "</span><span>Score : " + score + "</span></div>" +
        '<div class="progress"><div style="width:' + (100 * i / items.length) + '%"></div></div>' +
        '<div class="q-text">⌨️ ' + md(q.q) + "</div>" + codeHTML(q) +
        '<div class="q-hint">Tape la commande complète (l\'alias <code>k</code> est accepté), puis <kbd>Entrée</kbd>.</div>' +
        '<div class="cmd-row"><span class="cmd-prompt">$</span><input class="cmd-in" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="kubectl …"></div>' +
        '<div class="fb"></div><div class="q-actions"><button class="btn ghost" id="q-quit">Arrêter</button>' +
        '<span style="display:flex;gap:8px"><button class="btn ghost" id="q-skip">Je ne sais pas</button><button class="btn" id="q-go" disabled>Valider</button></span></div></div>';
      var inp = el.querySelector(".cmd-in"), go = el.querySelector("#q-go"), skip = el.querySelector("#q-skip");
      inp.focus();
      inp.addEventListener("input", function () { go.disabled = done ? false : !inp.value.trim(); });
      function check(giveUp) {
        done = true; it.typed = giveUp ? "" : inp.value.trim(); it.ok = !giveUp && cmdMatch(it.typed, q.r);
        if (it.ok) score++; else mistakes.push(it);
        record(q.id, it.ok); save(DB);
        inp.disabled = true; inp.classList.add(it.ok ? "good" : "bad"); skip.style.display = "none";
        el.querySelector(".fb").innerHTML = cmdFeedback(it);
        go.disabled = false; go.textContent = i + 1 < items.length ? "Question suivante →" : "Voir mon score";
        el.querySelector(".quiz-head span:last-child").textContent = "Score : " + score;
        go.focus();
      }
      inp.addEventListener("keydown", function (e) { if (e.key === "Enter" && !done && inp.value.trim()) { e.preventDefault(); check(false); } });
      skip.onclick = function () { if (!done) check(true); };
      el.querySelector("#q-quit").onclick = function () { if (i > 0 || done) finish(); else intro(); };
      go.onclick = function () {
        if (!done) { check(false); return; }
        i++; if (i < items.length) { show(); window.scrollTo({ top: el.offsetTop - 70 }); } else finish();
      };
      own(el, { enter: function () { if (done) go.click(); } });
    }
    function show() {
      var it = items[i], q = it.src, multi = q.k > 1;
      if (q.t === "cmd") return showCmd();
      var h = '<div class="quiz"><div class="quiz-head"><span>Question ' + (i + 1) + "/" + items.length + " · " + esc(q.sub.title) + "</span><span>Score : " + score + "</span></div>" +
        '<div class="progress"><div style="width:' + (100 * i / items.length) + '%"></div></div>' +
        '<div class="q-text">' + md(q.q) + "</div>" + codeHTML(q) +
        (multi ? '<div class="q-hint">Choisis ' + q.k + " réponses.</div>" : '<div class="q-hint">Une seule bonne réponse.</div>') +
        '<div class="opts">' + it.opts.map(function (o, j) {
          return '<button class="opt" data-j="' + j + '"><span class="letter">' + letters(j) + "</span><span>" + md(o.t) + "</span></button>";
        }).join("") + "</div>" +
        '<div class="fb"></div><div class="q-actions"><button class="btn ghost" id="q-quit">Arrêter</button><button class="btn" id="q-go" disabled>Valider</button></div></div>';
      el.innerHTML = h;
      var go = el.querySelector("#q-go"), done = false;
      el.querySelectorAll(".opt").forEach(function (b) {
        b.onclick = function () {
          if (done) return;
          var j = +b.getAttribute("data-j"), p = it.sel.indexOf(j);
          if (multi) { if (p >= 0) it.sel.splice(p, 1); else if (it.sel.length < q.k) it.sel.push(j); }
          else it.sel = [j];
          el.querySelectorAll(".opt").forEach(function (x) { x.classList.toggle("selected", it.sel.indexOf(+x.getAttribute("data-j")) >= 0); });
          go.disabled = it.sel.length !== q.k;
        };
      });
      el.querySelector("#q-quit").onclick = function () { if (i > 0 || done) finish(); else intro(); };
      own(el, {
        pick: function (j) { var b = el.querySelectorAll(".opt")[j]; if (!b || done) return false; b.click(); },
        enter: function () { if (!go.disabled) go.click(); }
      });
      go.onclick = function () {
        if (!done) {
          done = true;
          var ok = isRight(it);
          if (ok) score++; else mistakes.push(it);
          record(q.id, ok); save(DB);
          el.querySelectorAll(".opt").forEach(function (x) {
            var j = +x.getAttribute("data-j"); x.disabled = true;
            if (it.opts[j].ok) x.classList.add("correct");
            else if (it.sel.indexOf(j) >= 0) x.classList.add("wrong");
          });
          el.querySelector(".fb").innerHTML = '<div class="feedback ' + (ok ? "good" : "bad") + '"><span class="verdict">' +
            (ok ? "✅ Bonne réponse" : "❌ Pas tout à fait") + "</span>" + md(q.e) + "</div>" +
            '<div class="oe-title">Chaque choix expliqué</div>' + explList(it) + pageLink(q);
          go.textContent = i + 1 < items.length ? "Question suivante →" : "Voir mon score";
          el.querySelector(".quiz-head span:last-child").textContent = "Score : " + score;
        } else {
          i++; if (i < items.length) { show(); window.scrollTo({ top: el.offsetTop - 70 }); } else finish();
        }
      };
    }
    function finish() {
      release(el);
      var answered = mistakes.length + score;
      if (answered) pushHistory(key, score, answered);
      var pct = answered ? Math.round(100 * score / answered) : 0;
      var h = '<div class="quiz"><div class="quiz-head"><span>Résultat</span></div>' +
        '<div class="score-big ' + (pct >= 75 ? "pass" : "fail") + '">' + score + "/" + answered + " · " + pct + " %</div>" +
        "<p>" + (pct >= 90 ? "Excellent, ce sous-domaine est solide. 🎉" : pct >= 75 ? "Bien : au-dessus du seuil de l'examen (75 %). Revois les erreurs ci-dessous." : "En dessous de 75 % : relis les pages indiquées puis retente un tirage.") + "</p>" +
        '<div class="q-actions" style="justify-content:flex-start"><button class="btn" id="q-again">Nouveau tirage</button></div>';
      if (mistakes.length) {
        h += "<h3>Mes erreurs à revoir</h3>" + mistakes.map(reviewItem).join("");
      }
      h += "</div>";
      el.innerHTML = h;
      el.querySelector("#q-again").onclick = intro;
      window.scrollTo({ top: el.offsetTop - 70 });
    }
    intro();
  }

  function cmdFeedback(it) {
    var q = it.src;
    return '<div class="feedback ' + (it.ok ? "good" : "bad") + '"><span class="verdict">' + (it.ok ? "✅ Bonne commande" : it.typed ? "❌ Pas tout à fait" : "📖 La réponse") + "</span>" +
      (it.typed && !it.ok ? '<div class="oe-title">Ta commande</div><pre class="q-code"><code>' + window.K8S.hl("$ " + it.typed, "sh") + "</code></pre>" : "") +
      '<div class="oe-title">' + (q.r.length > 1 ? "Réponses acceptées" : "Réponse attendue") + '</div><pre class="q-code"><code>' +
      window.K8S.hl(q.r.map(function (r) { return "$ " + r; }).join("\n"), "sh") + "</code></pre>" + md(q.e) + "</div>" + pageLink(q);
  }
  function reviewItem(it) {
    var q = it.src, ok = isRight(it);
    if (q.t === "cmd") return '<div class="review-item"><div class="q-text">' + (ok ? "✅ ⌨️ " : "❌ ⌨️ ") + md(q.q) + "</div>" + codeHTML(q) + cmdFeedback(it) + "</div>";
    return '<div class="review-item"><div class="q-text">' + (ok ? "✅ " : "❌ ") + md(q.q) + "</div>" + codeHTML(q) +
      '<div class="feedback ' + (ok ? "good" : "bad") + '">' + md(q.e) + "</div>" + explList(it) + pageLink(q) + "</div>";
  }


  /* =========================================================
     MODE EXAMEN BLANC
     ========================================================= */
  function Exam(el, courseId) {
    var cfg = EXAM[courseId], pool = ALL.filter(function (q) { return q.course === courseId && q.t !== "cmd"; });
    var items = [], i = 0, end = 0, timer = null, submitted = false;
    var key = courseId + "-exam";

    function intro() {
      release(el);
      var byD = {}; pool.forEach(function (q) { byD[q.domain] = (byD[q.domain] || 0) + 1; });
      el.innerHTML = '<div class="quiz"><h3 style="margin-top:0">Conditions de l\'examen</h3><ul>' +
        "<li><strong>" + cfg.total + " questions</strong> en <strong>" + cfg.minutes + " minutes</strong>, réussite à <strong>" + cfg.pass + " %</strong>.</li>" +
        "<li>Répartition officielle : " + Object.keys(cfg.split).map(function (d) { return "D" + d + " = " + cfg.split[d]; }).join(" · ") + " questions.</li>" +
        "<li>Tirées parmi <strong>" + pool.length + " questions</strong> (" + Object.keys(byD).map(function (d) { return "D" + d + " : " + byD[d]; }).join(", ") + "), questions et réponses mélangées.</li>" +
        "<li>Pas de correction avant la fin. Tu peux naviguer, changer d'avis et marquer 🚩 les questions à revoir.</li>" +
        "<li>⚠️ Ne recharge pas la page pendant l'examen : il serait perdu.</li></ul>" +
        '<div class="q-actions" style="justify-content:flex-start"><button class="btn" id="ex-start">Commencer l\'examen</button></div>' +
        "<h3>Mes examens précédents</h3>" + historyHTML(key) + "</div>";
      el.querySelector("#ex-start").onclick = start;
    }
    function start() {
      items = [];
      Object.keys(cfg.split).forEach(function (d) {
        items = items.concat(pick(pool.filter(function (q) { return q.domain === +d; }), cfg.split[d]));
      });
      items = shuffle(items).map(function (q) { var it = prepare(q); it.flag = false; return it; });
      i = 0; submitted = false; end = Date.now() + cfg.minutes * 60000;
      timer = setInterval(tick, 1000);
      window.onbeforeunload = function () { return "L'examen en cours sera perdu."; };
      show();
    }
    function remaining() { return Math.max(0, end - Date.now()); }
    function fmt(ms) { var s = Math.floor(ms / 1000); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }
    function tick() {
      var t = el.querySelector(".timer"); var r = remaining();
      if (t) { t.textContent = "⏱ " + fmt(r); t.classList.toggle("low", r < 5 * 60000); }
      if (r <= 0) submit(true);
    }
    function show() {
      var it = items[i], q = it.src, multi = q.k > 1;
      var answered = items.filter(function (x) { return x.sel.length; }).length;
      el.innerHTML = '<div class="quiz"><div class="quiz-head"><span>Question ' + (i + 1) + "/" + items.length + " · " + answered + " répondues</span>" +
        '<span class="timer">⏱ ' + fmt(remaining()) + "</span></div>" +
        '<div class="progress"><div style="width:' + (100 * answered / items.length) + '%"></div></div>' +
        '<div class="q-text">' + md(q.q) + "</div>" + codeHTML(q) +
        '<div class="q-hint">' + (multi ? "Choisis " + q.k + " réponses." : "Une seule bonne réponse.") + "</div>" +
        '<div class="opts">' + it.opts.map(function (o, j) {
          return '<button class="opt' + (it.sel.indexOf(j) >= 0 ? " selected" : "") + '" data-j="' + j + '"><span class="letter">' + letters(j) + "</span><span>" + md(o.t) + "</span></button>";
        }).join("") + "</div>" +
        '<div class="q-actions"><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost" id="ex-prev"' + (i ? "" : " disabled") + '>← Précédente</button>' +
        '<button class="btn ghost flag' + (it.flag ? " on" : "") + '" id="ex-flag">🚩 ' + (it.flag ? "Marquée" : "À revoir") + "</button></div>" +
        '<button class="btn" id="ex-next">' + (i + 1 < items.length ? "Suivante →" : "Terminer") + "</button></div>" +
        '<div class="grid-nav">' + items.map(function (x, j) {
          return '<button data-g="' + j + '" class="' + (x.sel.length ? "answered " : "") + (x.flag ? "flagged " : "") + (j === i ? "cur" : "") + '">' + (j + 1) + "</button>";
        }).join("") + "</div>" +
        '<div class="q-actions"><span class="notice">🚩 = marquée · bleu = répondue</span><button class="btn danger" id="ex-submit">Terminer l\'examen</button></div></div>';
      el.querySelectorAll(".opt").forEach(function (b) {
        b.onclick = function () {
          var j = +b.getAttribute("data-j"), p = it.sel.indexOf(j);
          if (multi) { if (p >= 0) it.sel.splice(p, 1); else if (it.sel.length < q.k) it.sel.push(j); }
          else it.sel = p >= 0 ? [] : [j];
          show();
        };
      });
      el.querySelector("#ex-prev").onclick = function () { i--; show(); };
      el.querySelector("#ex-next").onclick = function () { if (i + 1 < items.length) { i++; show(); } else confirmSubmit(); };
      el.querySelector("#ex-flag").onclick = function () { it.flag = !it.flag; show(); };
      el.querySelector("#ex-submit").onclick = confirmSubmit;
      el.querySelectorAll("[data-g]").forEach(function (b) { b.onclick = function () { i = +b.getAttribute("data-g"); show(); }; });
      own(el, {
        pick: function (j) { var b = el.querySelectorAll(".opt")[j]; if (!b) return false; b.click(); },
        enter: function () { el.querySelector("#ex-next").click(); },
        left: function () { if (i > 0) { i--; show(); } },
        right: function () { if (i + 1 < items.length) { i++; show(); } },
        flag: function () { it.flag = !it.flag; show(); }
      });
    }
    function confirmSubmit() {
      var left = items.filter(function (x) { return x.sel.length !== x.src.k; }).length;
      var flagged = items.filter(function (x) { return x.flag; }).length;
      var msg = "Terminer l'examen ?" + (left ? "\n• " + left + " question(s) sans réponse complète." : "") + (flagged ? "\n• " + flagged + " question(s) marquée(s) 🚩." : "");
      if (window.confirm(msg)) submit(false);
    }
    function submit(timeout) {
      if (submitted) return; submitted = true; release(el);
      clearInterval(timer); window.onbeforeunload = null;
      var score = 0, perD = {};
      items.forEach(function (it) {
        var ok = isRight(it); if (ok) score++;
        var d = it.src.domain; perD[d] = perD[d] || { ok: 0, n: 0 }; perD[d].n++; if (ok) perD[d].ok++;
        record(it.src.id, ok);
      });
      save(DB);
      pushHistory(key, score, items.length);
      var pct = Math.round(100 * score / items.length), pass = pct >= cfg.pass;
      var parts = window.K8S.courses.filter(function (c) { return c.id === courseId; })[0].parts;
      var names = {}; parts.forEach(function (p) { if (p.num) names[p.num] = p.title; });
      var h = '<div class="quiz">' + (timeout ? '<p><strong>⏱ Temps écoulé !</strong> L\'examen a été envoyé automatiquement.</p>' : "") +
        '<div class="score-big ' + (pass ? "pass" : "fail") + '">' + pct + " %</div><p><strong>" + score + "/" + items.length + "</strong> · " +
        (pass ? "✅ Réussi (seuil " + cfg.pass + " %)" : "❌ Pas encore (seuil " + cfg.pass + " %)") + "</p>" +
        '<h3>Résultat par domaine</h3><div class="domain-bars">' + Object.keys(perD).sort().map(function (d) {
          var p = Math.round(100 * perD[d].ok / perD[d].n);
          return '<div class="domain-bar">Domaine ' + d + " · " + esc(names[d] || "") + " : <strong>" + perD[d].ok + "/" + perD[d].n + " (" + p + " %)</strong>" +
            '<div class="bar"><div style="width:' + p + "%;background:" + (p >= cfg.pass ? "var(--ok)" : "var(--warn)") + '"></div></div></div>';
        }).join("") + "</div>" +
        '<div class="q-actions" style="justify-content:flex-start"><button class="btn" id="ex-again">Nouvel examen blanc</button>' +
        '<button class="btn ghost" id="ex-filter">Afficher toutes les questions</button></div>' +
        '<h3>Correction</h3><div class="grid-nav">' + items.map(function (it, j) { return '<button data-r="' + j + '" class="' + (isRight(it) ? "ok" : "ko") + '">' + (j + 1) + "</button>"; }).join("") + "</div>" +
        '<div id="ex-review"></div></div>';
      el.innerHTML = h;
      var all = false;
      function renderReview() {
        el.querySelector("#ex-review").innerHTML = items.map(function (it, j) {
          if (!all && isRight(it)) return "";
          return '<div id="r' + j + '"><p class="notice" style="margin:12px 0 -8px">Question ' + (j + 1) + " · " + esc(it.src.sub.code + " " + it.src.sub.title) + "</p>" + reviewItem(it) + "</div>";
        }).join("") || "<p>Aucune erreur, bravo ! 🎉</p>";
        el.querySelector("#ex-filter").textContent = all ? "Afficher seulement mes erreurs" : "Afficher toutes les questions";
      }
      renderReview();
      el.querySelector("#ex-filter").onclick = function () { all = !all; renderReview(); };
      el.querySelector("#ex-again").onclick = intro;
      el.querySelectorAll("[data-r]").forEach(function (b) {
        b.onclick = function () {
          var j = +b.getAttribute("data-r");
          if (!all && isRight(items[j])) { all = true; renderReview(); }
          var t = document.getElementById("r" + j); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
        };
      });
      window.scrollTo({ top: el.offsetTop - 70 });
    }
    intro();
  }

  /* =========================================================
     Statistiques globales (page « Mes erreurs »)
     ========================================================= */
  function statsTable(el, courseId) {
    var rows = {};
    ALL.filter(function (q) { return q.course === courseId; }).forEach(function (q) {
      var r = rows[q.bank] = rows[q.bank] || { sub: q.sub, n: 0, seen: 0, err: 0 };
      r.n++; var s = DB.q[q.id]; if (s && s.s) r.seen++; if (isError(q.id)) r.err++;
    });
    var subsOrder = window.K8S.flat.filter(function (p) { return p.kind === "quiz" && p.course.id === courseId; });
    el.innerHTML = '<div class="table-wrap"><table><tr><th>Sous-domaine</th><th>Questions</th><th>Déjà vues</th><th>À retravailler</th></tr>' +
      subsOrder.map(function (p) {
        var r = rows[p.sub.bank]; if (!r) return "";
        return '<tr><td><a href="' + window.K8S.href(p.id) + '">' + esc(p.sub.code + " " + p.sub.title) + "</a></td><td>" + r.n + "</td><td>" + r.seen + "</td><td>" + (r.err ? "<strong>" + r.err + "</strong>" : "0") + "</td></tr>";
      }).join("") + "</table></div>";
  }

  /* ---------- démarrage ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    loadBanks();
    document.querySelectorAll("[data-quiz]").forEach(function (el) {
      var mode = el.getAttribute("data-quiz");
      if (mode === "train") {
        var bank = el.getAttribute("data-bank");
        Train(el, ALL.filter(function (q) { return q.bank === bank; }), bank, {});
      } else if (mode === "tag") {
        var tc = el.getAttribute("data-course"), tags = (el.getAttribute("data-tag") || "").split(",");
        var tpool = ALL.filter(function (q) { return (!tc || q.course === tc) && tags.indexOf(q.t) >= 0; });
        Train(el, tpool, (tc || "all") + "-tag-" + tags.join("+"), { label: "à lire dans cet atelier" });
      } else if (mode === "count") {
        var cc = el.getAttribute("data-course"), ct = el.getAttribute("data-tag");
        el.textContent = ALL.filter(function (q) { return (!cc || q.course === cc) && (!ct || q.t === ct); }).length;
      } else if (mode === "exam") {
        Exam(el, el.getAttribute("data-course"));
      } else if (mode === "errors") {
        var c = el.getAttribute("data-course");
        var pool = ALL.filter(function (q) { return q.course === c && isError(q.id); });
        Train(el, pool, c + "-errors", { empty: '<div class="quiz"><p>🎉 <strong>Aucune erreur à retravailler.</strong></p><p class="notice">Une question ratée apparaît ici jusqu\'à ce que tu y répondes juste 3 fois de suite. Fais quelques quiz ou un examen blanc, puis reviens !</p></div>' });
      } else if (mode === "stats") {
        statsTable(el, el.getAttribute("data-course"));
      } else if (mode === "reset") {
        el.innerHTML = '<button class="btn danger">Réinitialiser toute ma progression</button>';
        el.querySelector("button").onclick = function () {
          if (window.confirm("Effacer tous les scores, l'historique et la mémoire des erreurs ?")) {
            DB = { q: {}, h: {} }; save(DB);
            try { localStorage.removeItem("k8scours.seen"); } catch (e) {}
            location.reload();
          }
        };
      }
    });
  });
})();
