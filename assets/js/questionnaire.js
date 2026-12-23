/* =========================================================
   questionnaire.js — questionnaires autonomes, en français ou en anglais.
   Uniquement les questions, les réponses et leurs explications :
   pas de cours, pas de liens vers les pages.

   Page : <main class="content" id="qz" data-course="kcna"></main>
   Banques :
     FR : assets/js/questions/<cours>/<fichier>.js     → window.KQB
     EN : assets/js/questions-en/<cours>/<fichier>.js  → window.KQB_EN
   Les fichiers EN reprennent les fichiers FR à l'identique (mêmes blocs,
   mêmes questions dans le même ordre, mêmes k) : tools/check-questions-en.js
   le vérifie. L'identifiant d'une question est donc commun aux deux langues
   (fichier#rang), et la mémoire des erreurs aussi.
   ========================================================= */
(function () {
  "use strict";

  /* ---------- catalogue ---------- */
  var COURSES = {
    kcna: {
      title: "KCNA", full: "Kubernetes and Cloud Native Associate",
      exam: { total: 60, minutes: 90, pass: 75, split: { 1: 26, 2: 17, 3: 10, 4: 7 } },
      files: ["1-1-core-concepts", "1-2-administration", "1-3-scheduling", "1-4-containerization",
        "2-1-networking", "2-2-security", "2-3-troubleshooting", "2-4-storage",
        "3-1-application-delivery", "3-2-debugging",
        "4-1-observability", "4-2-ecosystem-principles", "4-3-community-collaboration", "lecture"],
      domains: [
        { num: 1, title: "Kubernetes Fundamentals", weight: 44, subs: [["1.1", "Kubernetes Core Concepts"], ["1.2", "Administration"], ["1.3", "Scheduling"], ["1.4", "Containerization"]] },
        { num: 2, title: "Container Orchestration", weight: 28, subs: [["2.1", "Networking"], ["2.2", "Security"], ["2.3", "Troubleshooting"], ["2.4", "Storage"]] },
        { num: 3, title: "Cloud Native Application Delivery", weight: 16, subs: [["3.1", "Application Delivery"], ["3.2", "Debugging"]] },
        { num: 4, title: "Cloud Native Architecture", weight: 12, subs: [["4.1", "Observability"], ["4.2", "Cloud Native Ecosystem and Principles"], ["4.3", "Cloud Native Community and Collaboration"]] }
      ]
    }
  };

  /* ---------- textes de l'interface ---------- */
  var T = {
    fr: {
      chooseLang: "Choisis la langue des questions", langNote: "Tu pourras en changer à chaque nouveau lancement.",
      loading: "Chargement des questions…", loadErr: "Impossible de charger les questions.",
      changeLang: "← Changer de langue", mode: "Mode", train: "Entraînement", trainSub: "Correction après chaque question",
      exam: "Examen blanc", examSub: "Conditions réelles, correction à la fin",
      scope: "Questions sur", all: "Tout le programme", domain: "Domaine", howMany: "Nombre de questions", allQ: "Toutes",
      questions: "questions", toRework: "à retravailler", start: "Lancer", question: "Question", score: "Score", col: " : ", pct: " %",
      oneAnswer: "Une seule bonne réponse.", nAnswers: function (k) { return "Choisis " + k + " réponses."; },
      validate: "Valider", next: "Question suivante →", seeScore: "Voir mon score", stop: "Arrêter",
      good: "✅ Bonne réponse", bad: "❌ Pas tout à fait", eachChoice: "Chaque choix expliqué",
      right: "✔ bonne", wrong: "✘ fausse", yourChoice: " · ton choix",
      result: "Résultat", again: "Nouveau tirage", menu: "Menu", mistakes: "Mes erreurs à revoir",
      verdict: function (p) { return p >= 90 ? "Excellent ! 🎉" : p >= 75 ? "Au-dessus du seuil de l'examen (75 %). Revois les erreurs ci-dessous." : "En dessous de 75 % : revois les explications ci-dessous puis relance un tirage."; },
      examRules: function (c, n) { return ["<strong>" + c.total + " questions</strong> en <strong>" + c.minutes + " minutes</strong>, réussite à <strong>" + c.pass + " %</strong>.",
        "Répartition officielle : " + Object.keys(c.split).map(function (d) { return "D" + d + " = " + c.split[d]; }).join(" · ") + ", tirées parmi " + n + " questions.",
        "Pas de correction avant la fin. Tu peux naviguer, changer d'avis et marquer 🚩 les questions à revoir.",
        "⚠️ Ne recharge pas la page pendant l'examen : il serait perdu."]; },
      answered: "répondues", prev: "← Précédente", nextShort: "Suivante →", finish: "Terminer", flag: "🚩 À revoir", flagged: "🚩 Marquée",
      legend: "🚩 = marquée · bleu = répondue", submit: "Terminer l'examen",
      confirm: function (l, f) { return "Terminer l'examen ?" + (l ? "\n• " + l + " question(s) sans réponse complète." : "") + (f ? "\n• " + f + " question(s) marquée(s) 🚩." : ""); },
      leave: "L'examen en cours sera perdu.", timeout: "<strong>⏱ Temps écoulé !</strong> L'examen a été envoyé automatiquement.",
      passed: function (p) { return "✅ Réussi (seuil " + p + " %)"; }, failed: function (p) { return "❌ Pas encore (seuil " + p + " %)"; },
      perDomain: "Résultat par domaine", newExam: "Nouvel examen blanc", showAll: "Afficher toutes les questions", showErr: "Afficher seulement mes erreurs",
      correction: "Correction", noErr: "Aucune erreur, bravo ! 🎉", history: "Mes dernières tentatives", noHistory: "Aucune tentative pour l'instant.",
      date: "Date", locale: "fr-FR", keys: "Clavier : 1…4 ou A…D pour répondre, Entrée pour valider."
    },
    en: {
      chooseLang: "Choose the language of the questions", langNote: "You can switch every time you start a new run.",
      loading: "Loading questions…", loadErr: "Could not load the questions.",
      changeLang: "← Change language", mode: "Mode", train: "Practice", trainSub: "Answer revealed after each question",
      exam: "Mock exam", examSub: "Real conditions, answers at the end",
      scope: "Questions on", all: "The whole curriculum", domain: "Domain", howMany: "Number of questions", allQ: "All",
      questions: "questions", toRework: "to rework", start: "Start", question: "Question", score: "Score", col: ": ", pct: "%",
      oneAnswer: "One correct answer.", nAnswers: function (k) { return "Choose " + k + " answers."; },
      validate: "Submit", next: "Next question →", seeScore: "See my score", stop: "Stop",
      good: "✅ Correct", bad: "❌ Not quite", eachChoice: "Every choice explained",
      right: "✔ correct", wrong: "✘ wrong", yourChoice: " · your choice",
      result: "Result", again: "New draw", menu: "Menu", mistakes: "Mistakes to review",
      verdict: function (p) { return p >= 90 ? "Excellent! 🎉" : p >= 75 ? "Above the exam pass mark (75%). Review the mistakes below." : "Below 75%: go through the explanations below, then start a new draw."; },
      examRules: function (c, n) { return ["<strong>" + c.total + " questions</strong> in <strong>" + c.minutes + " minutes</strong>, pass mark <strong>" + c.pass + "%</strong>.",
        "Official split: " + Object.keys(c.split).map(function (d) { return "D" + d + " = " + c.split[d]; }).join(" · ") + ", drawn from " + n + " questions.",
        "No answers until the end. You can move around, change your mind and flag 🚩 questions to come back to.",
        "⚠️ Don't reload the page during the exam: it would be lost."]; },
      answered: "answered", prev: "← Previous", nextShort: "Next →", finish: "Finish", flag: "🚩 Flag", flagged: "🚩 Flagged",
      legend: "🚩 = flagged · blue = answered", submit: "Finish the exam",
      confirm: function (l, f) { return "Finish the exam?" + (l ? "\n• " + l + " question(s) not fully answered." : "") + (f ? "\n• " + f + " flagged question(s) 🚩." : ""); },
      leave: "The exam in progress will be lost.", timeout: "<strong>⏱ Time's up!</strong> The exam was submitted automatically.",
      passed: function (p) { return "✅ Passed (pass mark " + p + "%)"; }, failed: function (p) { return "❌ Not yet (pass mark " + p + "%)"; },
      perDomain: "Score per domain", newExam: "New mock exam", showAll: "Show all questions", showErr: "Show only my mistakes",
      correction: "Answers", noErr: "No mistakes, well done! 🎉", history: "My last attempts", noHistory: "No attempts yet.",
      date: "Date", locale: "en-GB", keys: "Keyboard: 1…4 or A…D to answer, Enter to submit."
    }
  };

  var KEY = "k8scours.questionnaire.v1", LANG_KEY = "k8scours.questionnaire.lang";
  var root = document.currentScript ? document.currentScript.src.replace(/assets\/js\/questionnaire\.js.*$/, "") : "../";
  var el, course, courseId, lang = "fr", L = T.fr, ALL = [], cleanup = null;

  /* ---------- stockage ---------- */
  function safeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function safeSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var DB = (function () { try { var d = JSON.parse(safeGet(KEY) || "null"); if (d && d.q && d.h) return d; } catch (e) {} return { q: {}, h: {} }; })();
  function save() { safeSet(KEY, JSON.stringify(DB)); }
  function record(id, ok) { var s = DB.q[id] || { s: 0, w: 0, st: 0 }; s.s++; if (ok) s.st++; else { s.w++; s.st = 0; } DB.q[id] = s; }
  function isError(id) { var s = DB.q[id]; return !!(s && s.w > 0 && s.st < 3); }
  function pushHistory(key, score, total) {
    (DB.h[key] = DB.h[key] || []).push({ d: Date.now(), s: score, t: total, l: lang });
    if (DB.h[key].length > 30) DB.h[key].shift();
    save();
  }

  /* ---------- utilitaires ---------- */
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function md(s) { return esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>"); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function weight(q) { var s = DB.q[q.id]; if (s && s.w > 0 && s.st < 3) return 4; if (!s || !s.s) return 2; return 1; }
  function pick(pool, n) {
    return pool.map(function (q) { return { q: q, k: Math.pow(Math.random(), 1 / weight(q)) }; })
      .sort(function (a, b) { return b.k - a.k; }).slice(0, n).map(function (x) { return x.q; });
  }
  function letters(i) { return "ABCDEFGH"[i]; }
  function fmtDate(t) { var d = new Date(t); return d.toLocaleDateString(L.locale) + " " + d.toLocaleTimeString(L.locale, { hour: "2-digit", minute: "2-digit" }); }
  function top() { window.scrollTo({ top: 0 }); }

  /* coloration simple (même rendu que nav.js) */
  function strs(s) { return esc(s).replace(/(&quot;[^&]*?&quot;)/g, '<span class="s">$1</span>'); }
  function hlLine(line, lg) {
    var out = "", rest = line, comment = "", ci = -1;
    if (/^\s*#/.test(rest)) ci = rest.indexOf("#"); else { var m = rest.match(/\s#\s/); if (m) ci = m.index + 1; }
    if (ci >= 0) { comment = rest.slice(ci); rest = rest.slice(0, ci); }
    if (lg === "sh") {
      if (/^\$ /.test(rest)) out = '<span class="p">$ </span>' + esc(rest.slice(2));
      else if (rest.trim() === "") out = esc(rest); else out = '<span class="o">' + esc(rest) + "</span>";
    } else if (lg === "yaml") {
      var km = rest.match(/^(\s*(?:- )?)([A-Za-z0-9_.\/\-]+)(:)(?=\s|$)(.*)$/);
      out = km ? esc(km[1]) + '<span class="k">' + esc(km[2]) + "</span>" + esc(km[3]) + strs(km[4]) : strs(rest);
    } else out = esc(rest);
    if (comment) out += '<span class="c">' + esc(comment) + "</span>";
    return out;
  }
  function hl(txt, lg) { return String(txt).replace(/^\n/, "").replace(/\s+$/, "").split("\n").map(function (l) { return hlLine(l, lg); }).join("\n"); }
  function codeHTML(q) {
    if (!q.c) return "";
    return (q.cf ? '<div class="code-label">' + esc(q.cf) + "</div>" : "") + '<pre class="q-code"><code>' + hl(q.c, q.cl) + "</code></pre>";
  }

  /* ---------- clavier ---------- */
  var keyH = null;
  document.addEventListener("keydown", function (e) {
    var h = keyH; if (!h || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    var k = e.key, j = -1, done = false;
    if (/^[1-8]$/.test(k)) j = +k - 1; else if (/^[a-hA-H]$/.test(k)) j = k.toLowerCase().charCodeAt(0) - 97;
    if (j >= 0 && h.pick) done = h.pick(j) !== false;
    else if (k === "Enter" && h.enter) { h.enter(); done = true; }
    else if (k === "ArrowLeft" && h.left) { h.left(); done = true; }
    else if (k === "ArrowRight" && h.right) { h.right(); done = true; }
    else if ((k === "m" || k === "M") && h.flag) { h.flag(); done = true; }
    if (done) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  /* ---------- chargement d'une langue ---------- */
  var cache = {};
  function loadScript(src) {
    return new Promise(function (ok, ko) {
      var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = function () { ko(new Error(src)); };
      document.head.appendChild(s);
    });
  }
  function loadLang(lg) {
    if (cache[lg]) return Promise.resolve(cache[lg]);
    var dir = lg === "en" ? "questions-en/" : "questions/", g = lg === "en" ? "KQB_EN" : "KQB", out = [];
    window[g] = window[g] || [];
    // un fichier après l'autre, pour savoir de quel fichier vient chaque bloc
    return course.files.reduce(function (p, f) {
      return p.then(function () {
        var before = window[g].length;
        return loadScript(root + "assets/js/" + dir + courseId + "/" + f + ".js").then(function () {
          var n = 0;
          window[g].slice(before).forEach(function (b) {
            var code = b.bank.replace(/^[a-z]+-/, ""), d = +code.split(".")[0];
            b.qs.forEach(function (raw) {
              var id = courseId + "/" + f + "#" + (n++);
              if (raw.t === "cmd") return; // commandes à taper : pas dans les questionnaires (QCM)
              var k = raw.k || 1;
              out.push({ id: id, sub: code, domain: d, q: raw.q, k: k, e: raw.e || "", c: raw.c || "", cl: raw.cl || "yaml", cf: raw.cf || "",
                opts: (raw.o || []).map(function (t, i) { return { t: t, ok: i < k, x: (raw.x && raw.x[i]) || "" }; }) });
            });
          });
        });
      });
    }, Promise.resolve()).then(function () { cache[lg] = out; return out; });
  }

  function subTitle(code) {
    var r = code;
    course.domains.forEach(function (d) { d.subs.forEach(function (s) { if (s[0] === code) r = s[0] + " " + s[1]; }); });
    return r;
  }
  function domainTitle(n) { var d = course.domains.filter(function (x) { return x.num === n; })[0]; return d ? d.title : ""; }
  function historyHTML(key) {
    var h = (DB.h[key] || []).slice(-6).reverse();
    if (!h.length) return '<p class="history">' + L.noHistory + "</p>";
    return '<div class="history"><div class="table-wrap"><table><tr><th>' + L.date + "</th><th>" + L.score + "</th></tr>" +
      h.map(function (x) { return "<tr><td>" + fmtDate(x.d) + (x.l ? " · " + x.l.toUpperCase() : "") + "</td><td>" + x.s + "/" + x.t + " (" + Math.round(100 * x.s / x.t) + L.pct + ")</td></tr>"; }).join("") +
      "</table></div></div>";
  }
  function stopAll() { keyH = null; if (cleanup) { cleanup(); cleanup = null; } }

  /* =========================================================
     1. Choix de la langue
     ========================================================= */
  function langScreen() {
    stopAll();
    document.documentElement.lang = "fr";
    var last = safeGet(LANG_KEY);
    el.innerHTML = '<div class="badges"><span class="badge">' + course.title + "</span></div>" +
      "<h1>" + course.title + " · Questionnaires / Quizzes</h1>" +
      '<p class="lead">' + course.full + "</p>" +
      '<div class="quiz"><h3 style="margin-top:0">Choisis la langue · Choose your language</h3>' +
      '<div class="segs">' +
      '<button class="seg' + (last === "fr" ? " on" : "") + '" data-lang="fr"><strong>🇫🇷 Français</strong><small>Questions, réponses et explications en français</small></button>' +
      '<button class="seg' + (last === "en" ? " on" : "") + '" data-lang="en"><strong>🇬🇧 English</strong><small>Questions, answers and explanations in English</small></button>' +
      "</div></div>";
    el.querySelectorAll("[data-lang]").forEach(function (b) {
      b.onclick = function () { chooseLang(b.getAttribute("data-lang")); };
    });
    keyH = { pick: function (j) { if (j > 1) return false; chooseLang(j ? "en" : "fr"); } };
  }
  function chooseLang(lg) {
    lang = lg; L = T[lg]; safeSet(LANG_KEY, lg);
    document.documentElement.lang = lg;
    stopAll();
    el.innerHTML = '<div class="quiz"><p>' + L.loading + "</p></div>";
    loadLang(lg).then(function (qs) { ALL = qs; setup(); }, function (e) {
      el.innerHTML = '<div class="quiz"><p>' + L.loadErr + " (" + esc(e.message) + ')</p><button class="btn ghost" id="back">' + L.changeLang + "</button></div>";
      el.querySelector("#back").onclick = langScreen;
    });
  }

  /* =========================================================
     2. Réglages : mode, périmètre, nombre de questions
     ========================================================= */
  var state = { mode: "train", scope: "all", n: 20 };
  function setup() {
    stopAll();
    function pool() {
      if (state.scope === "all") return ALL;
      if (/^d\d$/.test(state.scope)) return ALL.filter(function (q) { return q.domain === +state.scope.slice(1); });
      return ALL.filter(function (q) { return q.sub === state.scope; });
    }
    function seg(attr, val, on, title, sub) {
      return '<button class="seg' + (on ? " on" : "") + '" data-' + attr + '="' + val + '"><strong>' + title + "</strong>" + (sub != null ? "<small>" + sub + "</small>" : "") + "</button>";
    }
    function count(list) { var e = list.filter(function (q) { return isError(q.id); }).length; return list.length + " " + L.questions + (e ? " · " + e + " " + L.toRework : ""); }
    function render() {
      var p = pool(), h = '<div class="badges"><span class="badge">' + course.title + "</span><span class=\"badge muted\">" + (lang === "fr" ? "🇫🇷 Français" : "🇬🇧 English") + "</span></div>" +
        "<h1>" + course.title + " · " + (lang === "fr" ? "Questionnaires" : "Quizzes") + "</h1>" +
        '<div class="quiz"><h3 style="margin-top:0">' + L.mode + "</h3><div class=\"segs\">" +
        seg("mode", "train", state.mode === "train", "🎯 " + L.train, L.trainSub) +
        seg("mode", "exam", state.mode === "exam", "🎓 " + L.exam, L.examSub) + "</div>";
      if (state.mode === "train") {
        h += "<h3>" + L.scope + '</h3><div class="segs">' + seg("scope", "all", state.scope === "all", L.all, count(ALL)) + "</div>";
        course.domains.forEach(function (d) {
          var dq = ALL.filter(function (q) { return q.domain === d.num; });
          h += '<div class="segs">' + seg("scope", "d" + d.num, state.scope === "d" + d.num, L.domain + " " + d.num + " · " + esc(d.title) + " (" + d.weight + L.pct + ")", count(dq)) + "</div>" +
            '<div class="segs">' + d.subs.map(function (s) {
              return seg("scope", s[0], state.scope === s[0], s[0] + " " + esc(s[1]), count(ALL.filter(function (q) { return q.sub === s[0]; })));
            }).join("") + "</div>";
        });
        var ns = [10, 20, 40].filter(function (n) { return n < p.length; });
        if (ns.indexOf(state.n) < 0 && state.n !== 0) state.n = ns.length ? ns[ns.length > 1 ? 1 : 0] : 0;
        h += "<h3>" + L.howMany + '</h3><div class="segs">' + ns.map(function (n) { return seg("n", n, state.n === n, n + " " + L.questions); }).join("") +
          seg("n", 0, state.n === 0, L.allQ + " (" + p.length + ")") + "</div>" +
          '<p class="notice">' + L.keys + "</p>" +
          '<div class="q-actions"><button class="btn ghost" id="back">' + L.changeLang + '</button><button class="btn" id="go">' + L.start + " →</button></div>" +
          "<h3>" + L.history + "</h3>" + historyHTML(courseId + "-train-" + state.scope);
      } else {
        var pl = ALL.length;
        h += "<ul>" + L.examRules(course.exam, pl).map(function (r) { return "<li>" + r + "</li>"; }).join("") + "</ul>" +
          '<div class="q-actions"><button class="btn ghost" id="back">' + L.changeLang + '</button><button class="btn" id="go">' + L.start + " →</button></div>" +
          "<h3>" + L.history + "</h3>" + historyHTML(courseId + "-exam");
      }
      el.innerHTML = h + "</div>";
      el.querySelectorAll("[data-mode]").forEach(function (b) { b.onclick = function () { state.mode = b.getAttribute("data-mode"); render(); }; });
      el.querySelectorAll("[data-scope]").forEach(function (b) { b.onclick = function () { state.scope = b.getAttribute("data-scope"); render(); }; });
      el.querySelectorAll("[data-n]").forEach(function (b) { b.onclick = function () { state.n = +b.getAttribute("data-n"); render(); }; });
      el.querySelector("#back").onclick = langScreen;
      el.querySelector("#go").onclick = function () {
        if (state.mode === "exam") Exam(); else Train(pool(), state.n || p.length, courseId + "-train-" + state.scope);
      };
      keyH = { enter: function () { el.querySelector("#go").click(); } };
    }
    render();
  }

  /* =========================================================
     3a. Entraînement
     ========================================================= */
  function prepare(q) { return { src: q, opts: shuffle(q.opts), sel: [], flag: false }; }
  function isRight(it) { return it.sel.length === it.src.k && it.sel.every(function (i) { return it.opts[i].ok; }); }
  function explList(it) {
    return '<ul class="opt-expl">' + it.opts.map(function (o, j) {
      var picked = it.sel.indexOf(j) >= 0;
      return '<li class="' + (o.ok ? "c" : "w") + (picked ? " picked" : "") + '"><div class="oe-head"><span class="letter">' + letters(j) + "</span>" +
        '<span class="oe-opt">' + md(o.t) + '</span><span class="oe-tag">' + (o.ok ? L.right : L.wrong) + (picked ? L.yourChoice : "") + "</span></div>" +
        (o.x ? '<div class="oe-x">' + md(o.x) + "</div>" : "") + "</li>";
    }).join("") + "</ul>";
  }
  function reviewItem(it) {
    var ok = isRight(it), q = it.src;
    return '<div class="review-item"><div class="q-text">' + (ok ? "✅ " : "❌ ") + md(q.q) + "</div>" + codeHTML(q) +
      '<div class="feedback ' + (ok ? "good" : "bad") + '">' + md(q.e) + "</div>" + explList(it) + "</div>";
  }
  function optsHTML(it) {
    return '<div class="opts">' + it.opts.map(function (o, j) {
      return '<button class="opt' + (it.sel.indexOf(j) >= 0 ? " selected" : "") + '" data-j="' + j + '"><span class="letter">' + letters(j) + "</span><span>" + md(o.t) + "</span></button>";
    }).join("") + "</div>";
  }

  function Train(pool, n, key) {
    var items = shuffle(pick(pool, n)).map(prepare), i = 0, score = 0, mistakes = [];
    function show() {
      var it = items[i], q = it.src, multi = q.k > 1, done = false;
      el.innerHTML = '<div class="quiz"><div class="quiz-head"><span>' + L.question + " " + (i + 1) + "/" + items.length + " · " + esc(subTitle(q.sub)) + "</span><span>" + L.score + L.col + score + "</span></div>" +
        '<div class="progress"><div style="width:' + (100 * i / items.length) + '%"></div></div>' +
        '<div class="q-text">' + md(q.q) + "</div>" + codeHTML(q) +
        '<div class="q-hint">' + (multi ? L.nAnswers(q.k) : L.oneAnswer) + "</div>" + optsHTML(it) +
        '<div class="fb"></div><div class="q-actions"><button class="btn ghost" id="q-quit">' + L.stop + '</button><button class="btn" id="q-go" disabled>' + L.validate + "</button></div></div>";
      var go = el.querySelector("#q-go");
      el.querySelectorAll(".opt").forEach(function (b) {
        b.onclick = function () {
          if (done) return;
          var j = +b.getAttribute("data-j"), p = it.sel.indexOf(j);
          if (multi) { if (p >= 0) it.sel.splice(p, 1); else if (it.sel.length < q.k) it.sel.push(j); } else it.sel = [j];
          el.querySelectorAll(".opt").forEach(function (x) { x.classList.toggle("selected", it.sel.indexOf(+x.getAttribute("data-j")) >= 0); });
          go.disabled = it.sel.length !== q.k;
        };
      });
      el.querySelector("#q-quit").onclick = function () { if (i > 0 || done) finish(); else setup(); };
      go.onclick = function () {
        if (!done) {
          done = true;
          var ok = isRight(it); if (ok) score++; else mistakes.push(it);
          record(q.id, ok); save();
          el.querySelectorAll(".opt").forEach(function (x) {
            var j = +x.getAttribute("data-j"); x.disabled = true;
            if (it.opts[j].ok) x.classList.add("correct"); else if (it.sel.indexOf(j) >= 0) x.classList.add("wrong");
          });
          el.querySelector(".fb").innerHTML = '<div class="feedback ' + (ok ? "good" : "bad") + '"><span class="verdict">' + (ok ? L.good : L.bad) + "</span>" + md(q.e) + "</div>" +
            '<div class="oe-title">' + L.eachChoice + "</div>" + explList(it);
          go.textContent = i + 1 < items.length ? L.next : L.seeScore;
          el.querySelector(".quiz-head span:last-child").textContent = L.score + L.col + score;
        } else { i++; if (i < items.length) { show(); top(); } else finish(); }
      };
      keyH = {
        pick: function (j) { var b = el.querySelectorAll(".opt")[j]; if (!b || done) return false; b.click(); },
        enter: function () { if (!go.disabled) go.click(); }
      };
    }
    function finish() {
      keyH = null;
      var answered = mistakes.length + score;
      if (answered) pushHistory(key, score, answered);
      var pct = answered ? Math.round(100 * score / answered) : 0;
      el.innerHTML = '<div class="quiz"><div class="quiz-head"><span>' + L.result + "</span></div>" +
        '<div class="score-big ' + (pct >= 75 ? "pass" : "fail") + '">' + score + "/" + answered + " · " + pct + L.pct + "</div><p>" + L.verdict(pct) + "</p>" +
        '<div class="q-actions" style="justify-content:flex-start"><button class="btn" id="q-again">' + L.again + '</button><button class="btn ghost" id="q-menu">' + L.menu + "</button></div>" +
        (mistakes.length ? "<h3>" + L.mistakes + "</h3>" + mistakes.map(reviewItem).join("") : "") + "</div>";
      el.querySelector("#q-again").onclick = function () { Train(pool, n, key); };
      el.querySelector("#q-menu").onclick = setup;
      top();
    }
    show(); top();
  }

  /* =========================================================
     3b. Examen blanc
     ========================================================= */
  function Exam() {
    var cfg = course.exam, key = courseId + "-exam", items = [], i = 0, submitted = false;
    Object.keys(cfg.split).forEach(function (d) { items = items.concat(pick(ALL.filter(function (q) { return q.domain === +d; }), cfg.split[d])); });
    items = shuffle(items).map(prepare);
    var end = Date.now() + cfg.minutes * 60000, timer = setInterval(tick, 1000);
    window.onbeforeunload = function () { return L.leave; };
    cleanup = function () { clearInterval(timer); window.onbeforeunload = null; };
    function remaining() { return Math.max(0, end - Date.now()); }
    function fmt(ms) { var s = Math.floor(ms / 1000); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }
    function tick() {
      var t = el.querySelector(".timer"), r = remaining();
      if (t) { t.textContent = "⏱ " + fmt(r); t.classList.toggle("low", r < 5 * 60000); }
      if (r <= 0) submit(true);
    }
    function show() {
      var it = items[i], q = it.src, multi = q.k > 1, answered = items.filter(function (x) { return x.sel.length; }).length;
      el.innerHTML = '<div class="quiz"><div class="quiz-head"><span>' + L.question + " " + (i + 1) + "/" + items.length + " · " + answered + " " + L.answered + "</span>" +
        '<span class="timer">⏱ ' + fmt(remaining()) + "</span></div>" +
        '<div class="progress"><div style="width:' + (100 * answered / items.length) + '%"></div></div>' +
        '<div class="q-text">' + md(q.q) + "</div>" + codeHTML(q) +
        '<div class="q-hint">' + (multi ? L.nAnswers(q.k) : L.oneAnswer) + "</div>" + optsHTML(it) +
        '<div class="q-actions"><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost" id="ex-prev"' + (i ? "" : " disabled") + ">" + L.prev + "</button>" +
        '<button class="btn ghost flag' + (it.flag ? " on" : "") + '" id="ex-flag">' + (it.flag ? L.flagged : L.flag) + "</button></div>" +
        '<button class="btn" id="ex-next">' + (i + 1 < items.length ? L.nextShort : L.finish) + "</button></div>" +
        '<div class="grid-nav">' + items.map(function (x, j) {
          return '<button data-g="' + j + '" class="' + (x.sel.length ? "answered " : "") + (x.flag ? "flagged " : "") + (j === i ? "cur" : "") + '">' + (j + 1) + "</button>";
        }).join("") + "</div>" +
        '<div class="q-actions"><span class="notice">' + L.legend + '</span><button class="btn danger" id="ex-submit">' + L.submit + "</button></div></div>";
      el.querySelectorAll(".opt").forEach(function (b) {
        b.onclick = function () {
          var j = +b.getAttribute("data-j"), p = it.sel.indexOf(j);
          if (multi) { if (p >= 0) it.sel.splice(p, 1); else if (it.sel.length < q.k) it.sel.push(j); } else it.sel = p >= 0 ? [] : [j];
          show();
        };
      });
      el.querySelector("#ex-prev").onclick = function () { i--; show(); };
      el.querySelector("#ex-next").onclick = function () { if (i + 1 < items.length) { i++; show(); } else confirmSubmit(); };
      el.querySelector("#ex-flag").onclick = function () { it.flag = !it.flag; show(); };
      el.querySelector("#ex-submit").onclick = confirmSubmit;
      el.querySelectorAll("[data-g]").forEach(function (b) { b.onclick = function () { i = +b.getAttribute("data-g"); show(); }; });
      keyH = {
        pick: function (j) { var b = el.querySelectorAll(".opt")[j]; if (!b) return false; b.click(); },
        enter: function () { el.querySelector("#ex-next").click(); },
        left: function () { if (i > 0) { i--; show(); } },
        right: function () { if (i + 1 < items.length) { i++; show(); } },
        flag: function () { it.flag = !it.flag; show(); }
      };
    }
    function confirmSubmit() {
      var left = items.filter(function (x) { return x.sel.length !== x.src.k; }).length, flagged = items.filter(function (x) { return x.flag; }).length;
      if (window.confirm(L.confirm(left, flagged))) submit(false);
    }
    function submit(timeout) {
      if (submitted) return; submitted = true; stopAll();
      var score = 0, perD = {};
      items.forEach(function (it) {
        var ok = isRight(it); if (ok) score++;
        var d = it.src.domain; perD[d] = perD[d] || { ok: 0, n: 0 }; perD[d].n++; if (ok) perD[d].ok++;
        record(it.src.id, ok);
      });
      save(); pushHistory(key, score, items.length);
      var pct = Math.round(100 * score / items.length), pass = pct >= cfg.pass;
      el.innerHTML = '<div class="quiz">' + (timeout ? "<p>" + L.timeout + "</p>" : "") +
        '<div class="score-big ' + (pass ? "pass" : "fail") + '">' + pct + L.pct + "</div><p><strong>" + score + "/" + items.length + "</strong> · " + (pass ? L.passed(cfg.pass) : L.failed(cfg.pass)) + "</p>" +
        "<h3>" + L.perDomain + '</h3><div class="domain-bars">' + Object.keys(perD).sort().map(function (d) {
          var p = Math.round(100 * perD[d].ok / perD[d].n);
          return '<div class="domain-bar">' + L.domain + " " + d + " · " + esc(domainTitle(+d)) + L.col + "<strong>" + perD[d].ok + "/" + perD[d].n + " (" + p + L.pct + ")</strong>" +
            '<div class="bar"><div style="width:' + p + "%;background:" + (p >= cfg.pass ? "var(--ok)" : "var(--warn)") + '"></div></div></div>';
        }).join("") + "</div>" +
        '<div class="q-actions" style="justify-content:flex-start"><button class="btn" id="ex-again">' + L.newExam + '</button><button class="btn ghost" id="ex-menu">' + L.menu + "</button>" +
        '<button class="btn ghost" id="ex-filter"></button></div>' +
        "<h3>" + L.correction + '</h3><div class="grid-nav">' + items.map(function (it, j) { return '<button data-r="' + j + '" class="' + (isRight(it) ? "ok" : "ko") + '">' + (j + 1) + "</button>"; }).join("") + "</div>" +
        '<div id="ex-review"></div></div>';
      var all = false;
      function renderReview() {
        el.querySelector("#ex-review").innerHTML = items.map(function (it, j) {
          if (!all && isRight(it)) return "";
          return '<div id="r' + j + '"><p class="notice" style="margin:12px 0 -8px">' + L.question + " " + (j + 1) + " · " + esc(subTitle(it.src.sub)) + "</p>" + reviewItem(it) + "</div>";
        }).join("") || "<p>" + L.noErr + "</p>";
        el.querySelector("#ex-filter").textContent = all ? L.showErr : L.showAll;
      }
      renderReview();
      el.querySelector("#ex-filter").onclick = function () { all = !all; renderReview(); };
      el.querySelector("#ex-again").onclick = Exam;
      el.querySelector("#ex-menu").onclick = setup;
      el.querySelectorAll("[data-r]").forEach(function (b) {
        b.onclick = function () {
          var j = +b.getAttribute("data-r");
          if (!all && isRight(items[j])) { all = true; renderReview(); }
          var t = document.getElementById("r" + j); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
        };
      });
      top();
    }
    show(); top();
  }

  /* ---------- démarrage ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    el = document.getElementById("qz");
    courseId = el && el.getAttribute("data-course");
    course = COURSES[courseId];
    if (!course) { if (el) el.textContent = "Unknown course: " + courseId; return; }
    langScreen();
  });
})();
