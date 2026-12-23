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

  /* ---------- langue des questions (FR / EN) ----------
     Les banques anglaises (assets/js/questions-en/<cours>/) reprennent les
     françaises à l'identique (tools/check-questions-en.js le vérifie). On les
     charge à la demande, dans le même ordre que les scripts français de la page,
     puis chaque question reçoit sa traduction, banque par banque et dans l'ordre.
     L'identifiant reste celui de la question française : scores, historique et
     mémoire des erreurs sont communs aux deux langues. */
  var EN_COURSES = { kcna: 1 };
  var LANG_KEY = "k8scours.questionnaire.lang"; // partagé avec questionnaire.js
  var lang = "fr", enPromise = null, FR_SRC = [], widgets = [];
  var S = {
    fr: {
      langLabel: "Langue des questions :", loading: "Chargement des questions en anglais…",
      loadErr: "Impossible de charger les questions en anglais.",
      right: "✔ bonne", wrong: "✘ fausse", yourChoice: " · ton choix",
      noHistory: "Aucune tentative pour l'instant.", date: "Date", score: "Score", col: " : ",
      noQ: "Aucune question disponible.", inBank: "dans cette banque", questions: "questions",
      among: function (n) { return " · dont <strong>" + n + "</strong> à retravailler (elles sortiront plus souvent)"; },
      notice: "À chaque tentative : nouveau tirage, questions et réponses mélangées. Correction et explication après chaque réponse.",
      all: "Toutes", history: "Mes dernières tentatives", question: "Question",
      cmdHint: "Tape la commande complète (l'alias <code>k</code> est accepté), puis <kbd>Entrée</kbd>.",
      stop: "Arrêter", dunno: "Je ne sais pas", validate: "Valider", next: "Question suivante →", seeScore: "Voir mon score",
      nAnswers: function (k) { return "Choisis " + k + " réponses."; }, oneAnswer: "Une seule bonne réponse.",
      good: "✅ Bonne réponse", bad: "❌ Pas tout à fait", eachChoice: "Chaque choix expliqué",
      result: "Résultat", again: "Nouveau tirage", mistakes: "Mes erreurs à revoir",
      verdict: function (p) { return p >= 90 ? "Excellent, ce sous-domaine est solide. 🎉" : p >= 75 ? "Bien : au-dessus du seuil de l'examen (75 %). Revois les erreurs ci-dessous." : "En dessous de 75 % : relis les pages indiquées puis retente un tirage."; },
      goodCmd: "✅ Bonne commande", theAnswer: "📖 La réponse", yourCmd: "Ta commande", accepted: "Réponses acceptées", expected: "Réponse attendue",
      review: "📖 Revoir : ", pct: " %",
      examTitle: "Conditions de l'examen",
      examRules: function (c, split, n, byD) { return ["<strong>" + c.total + " questions</strong> en <strong>" + c.minutes + " minutes</strong>, réussite à <strong>" + c.pass + " %</strong>.",
        "Répartition officielle : " + split + " questions.",
        "Tirées parmi <strong>" + n + " questions</strong> (" + byD + "), questions et réponses mélangées.",
        "Pas de correction avant la fin. Tu peux naviguer, changer d'avis et marquer 🚩 les questions à revoir.",
        "⚠️ Ne recharge pas la page pendant l'examen : il serait perdu."]; },
      startExam: "Commencer l'examen", examHistory: "Mes examens précédents", leave: "L'examen en cours sera perdu.",
      answered: "répondues", prev: "← Précédente", nextShort: "Suivante →", finish: "Terminer", flag: "🚩 À revoir", flagged: "🚩 Marquée",
      legend: "🚩 = marquée · bleu = répondue", submit: "Terminer l'examen",
      confirm: function (l, f) { return "Terminer l'examen ?" + (l ? "\n• " + l + " question(s) sans réponse complète." : "") + (f ? "\n• " + f + " question(s) marquée(s) 🚩." : ""); },
      timeout: "<strong>⏱ Temps écoulé !</strong> L'examen a été envoyé automatiquement.",
      passed: function (p) { return "✅ Réussi (seuil " + p + " %)"; }, failed: function (p) { return "❌ Pas encore (seuil " + p + " %)"; },
      perDomain: "Résultat par domaine", domain: "Domaine", newExam: "Nouvel examen blanc", correction: "Correction",
      showAll: "Afficher toutes les questions", showErr: "Afficher seulement mes erreurs", noErr: "Aucune erreur, bravo ! 🎉",
      tagLabel: "à lire dans cet atelier",
      noErrors: '<div class="quiz"><p>🎉 <strong>Aucune erreur à retravailler.</strong></p><p class="notice">Une question ratée apparaît ici jusqu\'à ce que tu y répondes juste 3 fois de suite. Fais quelques quiz ou un examen blanc, puis reviens !</p></div>',
      statsHead: ["Sous-domaine", "Questions", "Déjà vues", "À retravailler"],
      reset: "Réinitialiser toute ma progression", resetConfirm: "Effacer tous les scores, l'historique et la mémoire des erreurs ?",
      locale: "fr-FR"
    },
    en: {
      langLabel: "Question language:", loading: "Loading the English questions…",
      loadErr: "Could not load the English questions.",
      right: "✔ right", wrong: "✘ wrong", yourChoice: " · your choice",
      noHistory: "No attempts yet.", date: "Date", score: "Score", col: ": ",
      noQ: "No questions available.", inBank: "in this bank", questions: "questions",
      among: function (n) { return " · including <strong>" + n + "</strong> to rework (they will come up more often)"; },
      notice: "Every attempt is a new draw, with questions and answers shuffled. Answer and explanation after each question.",
      all: "All", history: "My latest attempts", question: "Question",
      cmdHint: "Type the full command (the <code>k</code> alias is accepted), then press <kbd>Enter</kbd>.",
      stop: "Stop", dunno: "I don't know", validate: "Submit", next: "Next question →", seeScore: "See my score",
      nAnswers: function (k) { return "Choose " + k + " answers."; }, oneAnswer: "Only one correct answer.",
      good: "✅ Correct", bad: "❌ Not quite", eachChoice: "Every choice explained",
      result: "Result", again: "New draw", mistakes: "My mistakes to review",
      verdict: function (p) { return p >= 90 ? "Excellent, this sub-domain is solid. 🎉" : p >= 75 ? "Good: above the exam pass mark (75%). Review the mistakes below." : "Below 75%: reread the linked pages, then try a new draw."; },
      goodCmd: "✅ Correct command", theAnswer: "📖 The answer", yourCmd: "Your command", accepted: "Accepted answers", expected: "Expected answer",
      review: "📖 Review (in French): ", pct: "%",
      examTitle: "Exam conditions",
      examRules: function (c, split, n, byD) { return ["<strong>" + c.total + " questions</strong> in <strong>" + c.minutes + " minutes</strong>, pass mark <strong>" + c.pass + "%</strong>.",
        "Official split: " + split + " questions.",
        "Drawn from <strong>" + n + " questions</strong> (" + byD + "), questions and answers shuffled.",
        "No answers until the end. You can move around, change your mind and flag 🚩 questions to review.",
        "⚠️ Don't reload the page during the exam: it would be lost."]; },
      startExam: "Start the exam", examHistory: "My previous exams", leave: "The exam in progress will be lost.",
      answered: "answered", prev: "← Previous", nextShort: "Next →", finish: "Finish", flag: "🚩 Review later", flagged: "🚩 Flagged",
      legend: "🚩 = flagged · blue = answered", submit: "Finish the exam",
      confirm: function (l, f) { return "Finish the exam?" + (l ? "\n• " + l + " question(s) not fully answered." : "") + (f ? "\n• " + f + " question(s) flagged 🚩." : ""); },
      timeout: "<strong>⏱ Time's up!</strong> The exam was submitted automatically.",
      passed: function (p) { return "✅ Passed (pass mark " + p + "%)"; }, failed: function (p) { return "❌ Not yet (pass mark " + p + "%)"; },
      perDomain: "Score by domain", domain: "Domain", newExam: "New mock exam", correction: "Answers",
      showAll: "Show all questions", showErr: "Show only my mistakes", noErr: "No mistakes, well done! 🎉",
      tagLabel: "to read in this workshop",
      noErrors: '<div class="quiz"><p>🎉 <strong>No mistakes to rework.</strong></p><p class="notice">A missed question shows up here until you answer it right 3 times in a row. Do a few quizzes or a mock exam, then come back!</p></div>',
      statsHead: ["Sub-domain", "Questions", "Seen", "To rework"],
      reset: "Reset all my progress", resetConfirm: "Erase all scores, history and the memory of mistakes?",
      locale: "en-GB"
    }
  };
  function t() { return S[lang]; }
  function tx(q) { return lang === "en" && q.en ? q.en : q.fr; } // textes de la question dans la langue choisie

  function loadScript(src) {
    return new Promise(function (ok, ko) {
      var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = function () { ko(new Error(src)); };
      document.head.appendChild(s);
    });
  }
  function loadEN() {
    if (enPromise) return enPromise;
    window.KQB_EN = [];
    enPromise = FR_SRC.reduce(function (p, src) { // un fichier après l'autre : même ordre que les banques françaises
      return p.then(function () { return loadScript(src.replace("/questions/", "/questions-en/")); });
    }, Promise.resolve()).then(attachEN, function (e) { enPromise = null; throw e; });
    return enPromise;
  }
  function attachEN() {
    var en = {}, fr = {};
    window.KQB_EN.forEach(function (b) { en[b.bank] = (en[b.bank] || []).concat(b.qs); });
    ALL.forEach(function (q) { (fr[q.bank] = fr[q.bank] || []).push(q); });
    Object.keys(fr).forEach(function (bank) {
      var list = en[bank];
      if (!EN_COURSES[fr[bank][0].course]) return;
      if (!list || list.length !== fr[bank].length) { console.warn("Traduction incomplète :", bank); return; }
      fr[bank].forEach(function (q, i) {
        var r = list[i];
        if ((r.o || []).length !== q.fr.o.length) { console.warn("Traduction différente :", bank, i + 1); return; }
        q.en = { q: r.q, e: r.e || "", c: r.c || "", o: r.o || [], x: r.x || [] };
      });
    });
  }
  function setLang(lg, btn) {
    if (lg === lang) return;
    var go = function () {
      lang = lg;
      try { localStorage.setItem(LANG_KEY, lg); } catch (e) {}
      document.documentElement.lang = lg;
      widgets.forEach(function (w) { w(); });
    };
    if (lg === "fr") return go();
    if (btn) { btn.disabled = true; btn.textContent = S.en.loading; }
    loadEN().then(go, function () { window.alert(S.fr.loadErr + "\n" + S.en.loadErr); widgets.forEach(function (w) { w(); }); });
  }
  function langBar(courseId) {
    if (!FR_SRC.length || (courseId && !EN_COURSES[courseId])) return "";
    return '<div class="lang-switch"><span>' + t().langLabel + "</span>" +
      '<button class="btn' + (lang === "fr" ? "" : " ghost") + '" data-lang="fr">🇫🇷 Français</button>' +
      '<button class="btn' + (lang === "en" ? "" : " ghost") + '" data-lang="en">🇬🇧 English</button></div>';
  }
  function bindLang(el) {
    el.querySelectorAll("[data-lang]").forEach(function (b) { b.onclick = function () { setLang(b.getAttribute("data-lang"), b); }; });
  }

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
  function fmtDate(ts) { var d = new Date(ts), loc = t().locale; return d.toLocaleDateString(loc) + " " + d.toLocaleTimeString(loc, { hour: "2-digit", minute: "2-digit" }); }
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
          k: k, cl: raw.cl || "yaml", cf: raw.cf || "", t: raw.t || "",
          fr: { q: raw.q, e: raw.e || "", c: raw.c || "", o: raw.o || [], x: raw.x || [] }, en: null,
          opts: (raw.o || []).map(function (o, i) { return { i: i, ok: i < k }; }),
          r: raw.r || null,
          page: raw.p ? sub.part.dir + sub.dir + raw.p : null
        });
      });
    });
  }
  function explList(it) { // explication de chaque choix, dans l'ordre affiché
    var tq = tx(it.src);
    return '<ul class="opt-expl">' + it.opts.map(function (o, j) {
      var picked = it.sel.indexOf(j) >= 0, x = tq.x[o.i] || "";
      return '<li class="' + (o.ok ? "c" : "w") + (picked ? " picked" : "") + '"><div class="oe-head"><span class="letter">' + letters(j) + "</span>" +
        '<span class="oe-opt">' + md(tq.o[o.i]) + "</span>" +
        '<span class="oe-tag">' + (o.ok ? t().right : t().wrong) + (picked ? t().yourChoice : "") + "</span></div>" +
        (x ? '<div class="oe-x">' + md(x) + "</div>" : "") + "</li>";
    }).join("") + "</ul>";
  }
  function codeHTML(q) {
    var c = tx(q).c;
    if (!c) return "";
    return (q.cf ? '<div class="code-label">' + esc(q.cf) + "</div>" : "") +
      '<pre class="q-code"><code>' + window.K8S.hl(c, q.cl) + "</code></pre>";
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
    return '<a class="more" href="' + window.K8S.href(q.page) + '">' + t().review + esc(p ? p.title : q.page) + "</a>";
  }
  function historyHTML(key) {
    var h = (DB.h[key] || []).slice(-6).reverse();
    if (!h.length) return '<p class="history">' + t().noHistory + "</p>";
    return '<div class="history"><div class="table-wrap"><table><tr><th>' + t().date + "</th><th>" + t().score + "</th></tr>" +
      h.map(function (x) { return "<tr><td>" + fmtDate(x.d) + "</td><td>" + x.s + "/" + x.t + " (" + Math.round(100 * x.s / x.t) + t().pct + ")</td></tr>"; }).join("") +
      "</table></div></div>";
  }

  /* =========================================================
     MODE ENTRAÎNEMENT (quiz de sous-domaine et « mes erreurs »)
     ========================================================= */
  function Train(el, pool, key, opts) {
    var items = [], i = 0, score = 0, mistakes = [], atIntro = true;
    var courseId = opts.course || (pool[0] && pool[0].course);
    // changement de langue : l'écran d'accueil est redessiné, une série en cours continue dans la nouvelle langue
    widgets.push(function () { if (atIntro) intro(); });

    function start(n) {
      items = pick(pool, n).map(prepare); i = 0; score = 0; mistakes = []; atIntro = false;
      // ordre final mélangé (le tirage pondéré a déjà fait le choix des questions)
      items = shuffle(items);
      show();
    }
    function intro() {
      release(el); atIntro = true;
      var L = t();
      if (!pool.length) { el.innerHTML = langBar(courseId) + (opts.empty ? opts.empty() : "<p>" + L.noQ + "</p>"); bindLang(el); return; }
      var errs = pool.filter(function (q) { return isError(q.id); }).length;
      var counts = [10, 20].filter(function (n) { return n < pool.length; });
      var h = '<div class="quiz">' + langBar(courseId) + "<p><strong>" + pool.length + " " + L.questions + "</strong> " + (opts.label ? opts.label() : L.inBank) +
        (errs ? L.among(errs) : "") + ".</p>" +
        '<p class="notice">' + L.notice + "</p>" +
        '<div class="q-actions" style="justify-content:flex-start">' +
        counts.map(function (n) { return '<button class="btn" data-n="' + n + '">' + n + " " + L.questions + "</button>"; }).join("") +
        '<button class="btn ghost" data-n="' + pool.length + '">' + L.all + " (" + pool.length + ")</button></div>" +
        "<h3>" + L.history + "</h3>" + historyHTML(key) + "</div>";
      el.innerHTML = h;
      bindLang(el);
      el.querySelectorAll("[data-n]").forEach(function (b) { b.onclick = function () { start(+b.getAttribute("data-n")); }; });
    }
    function head(q) {
      var L = t();
      return '<div class="quiz-head"><span>' + L.question + " " + (i + 1) + "/" + items.length + " · " + esc(q.sub.title) + "</span><span>" + L.score + L.col + score + "</span></div>" +
        '<div class="progress"><div style="width:' + (100 * i / items.length) + '%"></div></div>';
    }
    function showCmd() {
      var it = items[i], q = it.src, done = false, L = t();
      el.innerHTML = '<div class="quiz">' + head(q) +
        '<div class="q-text">⌨️ ' + md(tx(q).q) + "</div>" + codeHTML(q) +
        '<div class="q-hint">' + L.cmdHint + "</div>" +
        '<div class="cmd-row"><span class="cmd-prompt">$</span><input class="cmd-in" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="kubectl …"></div>' +
        '<div class="fb"></div><div class="q-actions"><button class="btn ghost" id="q-quit">' + L.stop + "</button>" +
        '<span style="display:flex;gap:8px"><button class="btn ghost" id="q-skip">' + L.dunno + '</button><button class="btn" id="q-go" disabled>' + L.validate + "</button></span></div></div>";
      var inp = el.querySelector(".cmd-in"), go = el.querySelector("#q-go"), skip = el.querySelector("#q-skip");
      inp.focus();
      inp.addEventListener("input", function () { go.disabled = done ? false : !inp.value.trim(); });
      function check(giveUp) {
        done = true; it.typed = giveUp ? "" : inp.value.trim(); it.ok = !giveUp && cmdMatch(it.typed, q.r);
        if (it.ok) score++; else mistakes.push(it);
        record(q.id, it.ok); save(DB);
        inp.disabled = true; inp.classList.add(it.ok ? "good" : "bad"); skip.style.display = "none";
        el.querySelector(".fb").innerHTML = cmdFeedback(it);
        go.disabled = false; go.textContent = i + 1 < items.length ? L.next : L.seeScore;
        el.querySelector(".quiz-head span:last-child").textContent = L.score + L.col + score;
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
      var it = items[i], q = it.src, multi = q.k > 1, L = t(), tq = tx(q);
      if (q.t === "cmd") return showCmd();
      var h = '<div class="quiz">' + head(q) +
        '<div class="q-text">' + md(tq.q) + "</div>" + codeHTML(q) +
        '<div class="q-hint">' + (multi ? L.nAnswers(q.k) : L.oneAnswer) + "</div>" +
        '<div class="opts">' + it.opts.map(function (o, j) {
          return '<button class="opt" data-j="' + j + '"><span class="letter">' + letters(j) + "</span><span>" + md(tq.o[o.i]) + "</span></button>";
        }).join("") + "</div>" +
        '<div class="fb"></div><div class="q-actions"><button class="btn ghost" id="q-quit">' + L.stop + '</button><button class="btn" id="q-go" disabled>' + L.validate + "</button></div></div>";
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
            (ok ? L.good : L.bad) + "</span>" + md(tq.e) + "</div>" +
            '<div class="oe-title">' + L.eachChoice + "</div>" + explList(it) + pageLink(q);
          go.textContent = i + 1 < items.length ? L.next : L.seeScore;
          el.querySelector(".quiz-head span:last-child").textContent = L.score + L.col + score;
        } else {
          i++; if (i < items.length) { show(); window.scrollTo({ top: el.offsetTop - 70 }); } else finish();
        }
      };
    }
    function finish() {
      release(el);
      var L = t(), answered = mistakes.length + score;
      if (answered) pushHistory(key, score, answered);
      var pct = answered ? Math.round(100 * score / answered) : 0;
      var h = '<div class="quiz"><div class="quiz-head"><span>' + L.result + "</span></div>" +
        '<div class="score-big ' + (pct >= 75 ? "pass" : "fail") + '">' + score + "/" + answered + " · " + pct + L.pct + "</div>" +
        "<p>" + L.verdict(pct) + "</p>" +
        '<div class="q-actions" style="justify-content:flex-start"><button class="btn" id="q-again">' + L.again + "</button></div>";
      if (mistakes.length) {
        h += "<h3>" + L.mistakes + "</h3>" + mistakes.map(reviewItem).join("");
      }
      h += "</div>";
      el.innerHTML = h;
      el.querySelector("#q-again").onclick = intro;
      window.scrollTo({ top: el.offsetTop - 70 });
    }
    intro();
  }

  function cmdFeedback(it) {
    var q = it.src, L = t();
    return '<div class="feedback ' + (it.ok ? "good" : "bad") + '"><span class="verdict">' + (it.ok ? L.goodCmd : it.typed ? L.bad : L.theAnswer) + "</span>" +
      (it.typed && !it.ok ? '<div class="oe-title">' + L.yourCmd + '</div><pre class="q-code"><code>' + window.K8S.hl("$ " + it.typed, "sh") + "</code></pre>" : "") +
      '<div class="oe-title">' + (q.r.length > 1 ? L.accepted : L.expected) + '</div><pre class="q-code"><code>' +
      window.K8S.hl(q.r.map(function (r) { return "$ " + r; }).join("\n"), "sh") + "</code></pre>" + md(tx(q).e) + "</div>" + pageLink(q);
  }
  function reviewItem(it) {
    var q = it.src, ok = isRight(it), tq = tx(q);
    if (q.t === "cmd") return '<div class="review-item"><div class="q-text">' + (ok ? "✅ ⌨️ " : "❌ ⌨️ ") + md(tq.q) + "</div>" + codeHTML(q) + cmdFeedback(it) + "</div>";
    return '<div class="review-item"><div class="q-text">' + (ok ? "✅ " : "❌ ") + md(tq.q) + "</div>" + codeHTML(q) +
      '<div class="feedback ' + (ok ? "good" : "bad") + '">' + md(tq.e) + "</div>" + explList(it) + pageLink(q) + "</div>";
  }


  /* =========================================================
     MODE EXAMEN BLANC
     ========================================================= */
  function Exam(el, courseId) {
    var cfg = EXAM[courseId], pool = ALL.filter(function (q) { return q.course === courseId && q.t !== "cmd"; });
    var items = [], i = 0, end = 0, timer = null, submitted = false, atIntro = true;
    var key = courseId + "-exam";
    widgets.push(function () { if (atIntro) intro(); });

    function intro() {
      release(el); atIntro = true;
      var L = t(), byD = {}; pool.forEach(function (q) { byD[q.domain] = (byD[q.domain] || 0) + 1; });
      var split = Object.keys(cfg.split).map(function (d) { return "D" + d + " = " + cfg.split[d]; }).join(" · ");
      var counts = Object.keys(byD).map(function (d) { return "D" + d + L.col + byD[d]; }).join(", ");
      el.innerHTML = '<div class="quiz">' + langBar(courseId) + '<h3 style="margin-top:0">' + L.examTitle + "</h3><ul>" +
        L.examRules(cfg, split, pool.length, counts).map(function (r) { return "<li>" + r + "</li>"; }).join("") + "</ul>" +
        '<div class="q-actions" style="justify-content:flex-start"><button class="btn" id="ex-start">' + L.startExam + "</button></div>" +
        "<h3>" + L.examHistory + "</h3>" + historyHTML(key) + "</div>";
      bindLang(el);
      el.querySelector("#ex-start").onclick = start;
    }
    function start() {
      items = []; atIntro = false;
      Object.keys(cfg.split).forEach(function (d) {
        items = items.concat(pick(pool.filter(function (q) { return q.domain === +d; }), cfg.split[d]));
      });
      items = shuffle(items).map(function (q) { var it = prepare(q); it.flag = false; return it; });
      i = 0; submitted = false; end = Date.now() + cfg.minutes * 60000;
      timer = setInterval(tick, 1000);
      window.onbeforeunload = function () { return t().leave; };
      show();
    }
    function remaining() { return Math.max(0, end - Date.now()); }
    function fmt(ms) { var s = Math.floor(ms / 1000); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }
    function tick() {
      var tm = el.querySelector(".timer"); var r = remaining();
      if (tm) { tm.textContent = "⏱ " + fmt(r); tm.classList.toggle("low", r < 5 * 60000); }
      if (r <= 0) submit(true);
    }
    function show() {
      var it = items[i], q = it.src, multi = q.k > 1, L = t(), tq = tx(q);
      var answered = items.filter(function (x) { return x.sel.length; }).length;
      el.innerHTML = '<div class="quiz"><div class="quiz-head"><span>' + L.question + " " + (i + 1) + "/" + items.length + " · " + answered + " " + L.answered + "</span>" +
        '<span class="timer">⏱ ' + fmt(remaining()) + "</span></div>" +
        '<div class="progress"><div style="width:' + (100 * answered / items.length) + '%"></div></div>' +
        '<div class="q-text">' + md(tq.q) + "</div>" + codeHTML(q) +
        '<div class="q-hint">' + (multi ? L.nAnswers(q.k) : L.oneAnswer) + "</div>" +
        '<div class="opts">' + it.opts.map(function (o, j) {
          return '<button class="opt' + (it.sel.indexOf(j) >= 0 ? " selected" : "") + '" data-j="' + j + '"><span class="letter">' + letters(j) + "</span><span>" + md(tq.o[o.i]) + "</span></button>";
        }).join("") + "</div>" +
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
      if (window.confirm(t().confirm(left, flagged))) submit(false);
    }
    function submit(timeout) {
      if (submitted) return; submitted = true; release(el);
      clearInterval(timer); window.onbeforeunload = null;
      var L = t(), score = 0, perD = {};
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
      var h = '<div class="quiz">' + (timeout ? "<p>" + L.timeout + "</p>" : "") +
        '<div class="score-big ' + (pass ? "pass" : "fail") + '">' + pct + L.pct + "</div><p><strong>" + score + "/" + items.length + "</strong> · " +
        (pass ? L.passed(cfg.pass) : L.failed(cfg.pass)) + "</p>" +
        "<h3>" + L.perDomain + '</h3><div class="domain-bars">' + Object.keys(perD).sort().map(function (d) {
          var p = Math.round(100 * perD[d].ok / perD[d].n);
          return '<div class="domain-bar">' + L.domain + " " + d + " · " + esc(names[d] || "") + L.col + "<strong>" + perD[d].ok + "/" + perD[d].n + " (" + p + L.pct + ")</strong>" +
            '<div class="bar"><div style="width:' + p + "%;background:" + (p >= cfg.pass ? "var(--ok)" : "var(--warn)") + '"></div></div></div>';
        }).join("") + "</div>" +
        '<div class="q-actions" style="justify-content:flex-start"><button class="btn" id="ex-again">' + L.newExam + "</button>" +
        '<button class="btn ghost" id="ex-filter">' + L.showAll + "</button></div>" +
        "<h3>" + L.correction + '</h3><div class="grid-nav">' + items.map(function (it, j) { return '<button data-r="' + j + '" class="' + (isRight(it) ? "ok" : "ko") + '">' + (j + 1) + "</button>"; }).join("") + "</div>" +
        '<div id="ex-review"></div></div>';
      el.innerHTML = h;
      var all = false;
      function renderReview() {
        el.querySelector("#ex-review").innerHTML = items.map(function (it, j) {
          if (!all && isRight(it)) return "";
          return '<div id="r' + j + '"><p class="notice" style="margin:12px 0 -8px">' + L.question + " " + (j + 1) + " · " + esc(it.src.sub.code + " " + it.src.sub.title) + "</p>" + reviewItem(it) + "</div>";
        }).join("") || "<p>" + L.noErr + "</p>";
        el.querySelector("#ex-filter").textContent = all ? L.showErr : L.showAll;
      }
      renderReview();
      el.querySelector("#ex-filter").onclick = function () { all = !all; renderReview(); };
      el.querySelector("#ex-again").onclick = intro;
      el.querySelectorAll("[data-r]").forEach(function (b) {
        b.onclick = function () {
          var j = +b.getAttribute("data-r");
          if (!all && isRight(items[j])) { all = true; renderReview(); }
          var tg = document.getElementById("r" + j); if (tg) tg.scrollIntoView({ behavior: "smooth", block: "start" });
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
    el.innerHTML = '<div class="table-wrap"><table><tr>' + t().statsHead.map(function (x) { return "<th>" + x + "</th>"; }).join("") + "</tr>" +
      subsOrder.map(function (p) {
        var r = rows[p.sub.bank]; if (!r) return "";
        return '<tr><td><a href="' + window.K8S.href(p.id) + '">' + esc(p.sub.code + " " + p.sub.title) + "</a></td><td>" + r.n + "</td><td>" + r.seen + "</td><td>" + (r.err ? "<strong>" + r.err + "</strong>" : "0") + "</td></tr>";
      }).join("") + "</table></div>";
  }

  /* ---------- démarrage ---------- */
  function init() {
    document.querySelectorAll("[data-quiz]").forEach(function (el) {
      var mode = el.getAttribute("data-quiz");
      if (mode === "train") {
        var bank = el.getAttribute("data-bank");
        Train(el, ALL.filter(function (q) { return q.bank === bank; }), bank, {});
      } else if (mode === "tag") {
        var tc = el.getAttribute("data-course"), tags = (el.getAttribute("data-tag") || "").split(",");
        var tpool = ALL.filter(function (q) { return (!tc || q.course === tc) && tags.indexOf(q.t) >= 0; });
        Train(el, tpool, (tc || "all") + "-tag-" + tags.join("+"), { course: tc, label: function () { return t().tagLabel; } });
      } else if (mode === "count") {
        var cc = el.getAttribute("data-course"), ct = el.getAttribute("data-tag");
        el.textContent = ALL.filter(function (q) { return (!cc || q.course === cc) && (!ct || q.t === ct); }).length;
      } else if (mode === "exam") {
        Exam(el, el.getAttribute("data-course"));
      } else if (mode === "errors") {
        var c = el.getAttribute("data-course");
        var pool = ALL.filter(function (q) { return q.course === c && isError(q.id); });
        Train(el, pool, c + "-errors", { course: c, empty: function () { return t().noErrors; } });
      } else if (mode === "stats") {
        var sc = el.getAttribute("data-course");
        var drawStats = function () { statsTable(el, sc); };
        widgets.push(drawStats); drawStats();
      } else if (mode === "reset") {
        var drawReset = function () {
          el.innerHTML = '<button class="btn danger">' + t().reset + "</button>";
          el.querySelector("button").onclick = function () {
            if (window.confirm(t().resetConfirm)) {
              DB = { q: {}, h: {} }; save(DB);
              try { localStorage.removeItem("k8scours.seen"); } catch (e) {}
              location.reload();
            }
          };
        };
        widgets.push(drawReset); drawReset();
      }
    });
  }
  document.addEventListener("DOMContentLoaded", function () {
    loadBanks();
    // banques françaises de la page qui existent aussi en anglais, dans l'ordre d'exécution
    document.querySelectorAll("script[src]").forEach(function (s) {
      var src = s.getAttribute("src"), m = src.match(/\/questions\/([a-z]+)\/[^/]+\.js$/);
      if (m && EN_COURSES[m[1]]) FR_SRC.push(src);
    });
    var saved = null;
    try { saved = localStorage.getItem(LANG_KEY); } catch (e) {}
    if (saved === "en" && FR_SRC.length) {
      loadEN().then(function () { lang = "en"; document.documentElement.lang = "en"; init(); }, init);
    } else init();
  });
})();
