(function () {
  "use strict";
  var D = window.TASIR_DEMO, I18N = window.TASIR_DEMO_I18N;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var LANGS = ["uz", "ru", "en"];
  var store = function (k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };

  var S = { lang: "uz", period: "week", sort: "harm", cat: "all", q: "", route: "home", open: null };
  var saved = store("tasir-demo") || {};
  D.issues.forEach(function (i) { if (saved[i.id]) { i.status = saved[i.id].status || i.status; i.team = saved[i.id].team || i.team; } });
  var persist = function () { var o = {}; D.issues.forEach(function (i) { o[i.id] = { status: i.status, team: i.team }; }); store("tasir-demo", o); };

  var t = function (k, vars) {
    var v = k.split(".").reduce(function (o, p) { return o && o[p]; }, I18N[S.lang]);
    if (v === undefined) v = k;
    if (vars) Object.keys(vars).forEach(function (n) { v = v.replace("{" + n + "}", vars[n]); });
    return v;
  };
  var fmt = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, S.lang === "en" ? "," : " "); };
  var dec = function (n) { return S.lang === "en" ? n.toFixed(1) : n.toFixed(1).replace(".", ","); };
  var MULT = { week: 1, month: 4.1, quarter: 12.3 }, GMULT = { week: 1, month: 0.7, quarter: 0.5 };
  var cnt = function (i) { return Math.round(i.count * MULT[S.period]); };
  var gro = function (i) { return Math.round(i.growth * GMULT[S.period]); };
  var sign = function (g) { return (g > 0 ? "+" : g < 0 ? "−" : "") + Math.abs(g) + "%"; };
  var lv = function (s) { return s >= 60 ? "hi" : s >= 35 ? "mid" : "lo"; };
  var title = function (i) { return i.t[S.lang]; };
  var byHarm = function () { return D.issues.slice().sort(function (a, b) { return b.score - a.score; }); };
  var byId = function (id) { return D.issues.filter(function (i) { return i.id === id; })[0]; };

  var ICO = {
    bolt: '<svg viewBox="0 0 24 24"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>',
    info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    up: '<svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg>',
    down: '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
    warn: '<svg viewBox="0 0 24 24"><path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/></svg>',
    ok: '<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>',
    arrow: '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>',
    dl: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>'
  };

  /* ---------- small parts ---------- */
  var sbar = function (s) { return '<span class="sbar"><span class="tr"><span class="fi lv-' + lv(s) + '" style="width:' + s + '%"></span></span><b>' + s + '</b></span>'; };
  var pill = function (st) { return '<span class="pill st-' + st + '">' + esc(t("st." + st)) + "</span>"; };
  var row = function (i, n, compact) {
    var g = gro(i);
    return '<button class="irow" data-open="' + i.id + '">' +
      '<span class="n">' + n + "</span>" +
      '<span><span class="t">' + esc(title(i)) + '</span><span class="c">' + esc(t("cat." + i.cat)) + " · " + fmt(cnt(i)) + " " + esc(t("msgs")) + "</span></span>" +
      (compact ? "" : '<span class="num ccol">' + fmt(cnt(i)) + '</span><span class="num gcol ' + (g > 10 ? "up" : g < 0 ? "down" : "") + '">' + sign(g) + "</span>") +
      sbar(i.score) +
      (compact ? "" : '<span class="stcol">' + pill(i.status) + "</span>") + "</button>";
  };

  /* ---------- charts (inline SVG) ---------- */
  var tip = $("#tip");
  var showTip = function (html, x, y) { tip.innerHTML = html; tip.hidden = false; tip.style.left = x + "px"; tip.style.top = y + "px"; };
  var hideTip = function () { tip.hidden = true; };
  // series: [{name, color, data:[...], dash:bool}], labels: x labels
  var lineChart = function (series, labels, opt) {
    opt = opt || {};
    var W = 560, H = opt.h || 200, L = 36, R = opt.r || 16, T = 14, B = 26;
    var all = []; series.forEach(function (s) { all = all.concat(s.data.filter(function (v) { return v != null; })); });
    var lo = opt.min != null ? opt.min : 0, hi = Math.max.apply(null, all);
    var step = opt.step || Math.pow(10, Math.floor(Math.log10(hi || 1)));
    hi = Math.ceil(hi / step) * step; if (hi === lo) hi = lo + step;
    var x = function (k) { return L + k * (W - L - R) / (labels.length - 1); };
    var y = function (v) { return T + (H - T - B) * (1 - (v - lo) / (hi - lo)); };
    var g = "", ticks = opt.step ? Math.round((hi - lo) / step) : 4;
    for (var k = 0; k <= ticks; k++) {
      var v = lo + (hi - lo) * k / ticks, yy = y(v);
      g += '<line class="gl" x1="' + L + '" x2="' + (W - R) + '" y1="' + yy + '" y2="' + yy + '"/><text class="ax" x="' + (L - 8) + '" y="' + (yy + 4) + '" text-anchor="end">' + (opt.dec ? dec(v) : fmt(Math.round(v))) + "</text>";
    }
    labels.forEach(function (lb, k) { if (opt.every && ((k % opt.every && k !== labels.length - 1) || (k === labels.length - 2))) return; g += '<text class="ax" x="' + x(k) + '" y="' + (H - 6) + '" text-anchor="' + (k === 0 ? "start" : k === labels.length - 1 ? "end" : "middle") + '">' + esc(lb) + "</text>"; });
    series.forEach(function (s) {
      var pts = s.data.map(function (v, k) { return v == null ? null : [x(k), y(v)]; }).filter(Boolean);
      var d = pts.map(function (p, k) { return (k ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1); }).join("");
      if (s.area) g += '<path d="' + d + "L" + pts[pts.length - 1][0] + " " + y(lo) + "L" + pts[0][0] + " " + y(lo) + 'Z" fill="' + s.color + '" opacity=".10" stroke="none"/>';
      g += '<path d="' + d + '" stroke="' + s.color + '" stroke-width="2" fill="none"' + (s.dash ? ' stroke-dasharray="5 5"' : "") + "/>";
      var lp = pts[pts.length - 1];
      g += '<circle cx="' + lp[0] + '" cy="' + lp[1] + '" r="4.5" fill="' + s.color + '" stroke="#fff" stroke-width="2"/>';
      if (s.label) g += '<text class="ax" x="' + (lp[0] + 8) + '" y="' + (lp[1] + 4) + '" style="fill:#111;font-weight:600">' + esc(s.label) + "</text>";
    });
    if (opt.mark) { var mx = x(opt.mark.k); g += '<line x1="' + mx + '" x2="' + mx + '" y1="' + T + '" y2="' + (H - B) + '" stroke="#0f8a5c" stroke-width="1.5" stroke-dasharray="3 4"/><text class="ax" x="' + (mx + 6) + '" y="' + (T + 10) + '" style="fill:#0f8a5c;font-weight:600">' + esc(opt.mark.label) + "</text>"; }
    g += '<line class="cross" x1="0" x2="0" y1="' + T + '" y2="' + (H - B) + '" stroke="#111" stroke-width="1" opacity="0"/>';
    labels.forEach(function (lb, k) {
      var w = (W - L - R) / (labels.length - 1);
      g += '<rect class="hit" data-k="' + k + '" x="' + (x(k) - w / 2) + '" y="0" width="' + w + '" height="' + H + '"/>';
    });
    var id = "c" + Math.random().toString(36).slice(2, 8);
    setTimeout(function () {
      var el = document.getElementById(id); if (!el) return;
      var cross = el.querySelector(".cross");
      el.addEventListener("mousemove", function (e) {
        var r = e.target.closest(".hit"); if (!r) return;
        var k = +r.dataset.k, xx = x(k);
        cross.setAttribute("x1", xx); cross.setAttribute("x2", xx); cross.setAttribute("opacity", ".25");
        var html = "<b>" + esc(labels[k]) + "</b>" + series.map(function (s) { return s.data[k] == null ? "" : "<br>" + (series.length > 1 ? esc(s.name) + ": " : "") + (opt.dec ? dec(s.data[k]) : fmt(s.data[k])); }).join("");
        var bb = el.getBoundingClientRect();
        var top = Math.min.apply(null, series.map(function (s) { return s.data[k] == null ? H : y(s.data[k]); }));
        showTip(html, bb.left + xx * bb.width / W, bb.top + top * bb.height / H);
      });
      el.addEventListener("mouseleave", function () { cross.setAttribute("opacity", "0"); hideTip(); });
    });
    return '<div class="chart" id="' + id + '"><svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(opt.aria || "") + '">' + g + "</svg></div>";
  };
  var weekLabels = function () { var a = []; for (var k = 7; k >= 0; k--) a.push(k ? t("det.wkAgo", { n: k }) : t("det.thisWk")); return a; };
  var hbars = function (obj) {
    var keys = Object.keys(obj).filter(function (k) { return obj[k] > 0; }).sort(function (a, b) { return obj[b] - obj[a]; });
    var mx = Math.max.apply(null, keys.map(function (k) { return obj[k]; }));
    return '<div class="hbars">' + keys.map(function (k) { return '<div class="hb"><span>' + esc(t("ch." + k)) + '</span><span class="tr"><span class="fi" style="width:' + (obj[k] / mx * 100) + '%"></span></span><b>' + obj[k] + "%</b></div>"; }).join("") + "</div>";
  };

  /* ---------- views ---------- */
  var V = {};
  V.home = function () {
    var list = byHarm(), urgent = list.filter(function (i) { return i.score >= 60; });
    var spike = D.issues.slice().sort(function (a, b) { return b.growth - a.growth; })[0];
    var total = D.issues.reduce(function (s, i) { return s + cnt(i); }, 0);
    var freq = D.issues.slice().sort(function (a, b) { return b.count - a.count; })[0], top = list[0];
    return '<div class="ph"><div><h1>' + esc(t("home.h")) + '</h1><p class="muted">' + esc(t("home.sub", { n: urgent.length })) + "</p></div></div>" +
      '<div class="alert"><span class="ico">' + ICO.bolt + "</span><div><b>" + esc(t("alert.tag")) + "</b><p>" + esc(t("alert.body", { t: title(spike), g: sign(spike.growth), v: spike.ver })) + '</p></div><button class="btn" data-open="' + spike.id + '">' + esc(t("alert.open")) + "</button></div>" +
      '<div class="grid kpis">' +
        kpi(t("kpi.msgs"), fmt(total), '<span class="up">+12%</span> ' + esc(t("kpi.vs"))) +
        kpi(t("kpi.urgent"), urgent.length, esc(t("kpi.urgentNote"))) +
        kpi(t("kpi.rating"), dec(D.rating.now) + " ★", '<span class="up">−' + dec(D.rating.prev - D.rating.now) + "</span> " + esc(t("kpi.vs"))) +
        kpi(t("kpi.cbu"), dec(D.cbu.bank[5]), esc(t("kpi.cbuNote", { m: dec(D.cbu.market[5]) }))) +
      "</div>" +
      '<div class="grid two"><div class="card"><div class="ph" style="margin-bottom:6px"><h2 style="margin:0">' + esc(t("top.h")) + '</h2><a class="btn ghost" href="#issues">' + esc(t("top.all")) + " " + ICO.arrow.replace("<svg", '<svg width="16" height="16"') + "</a></div>" +
        '<div class="list compact">' + list.slice(0, 5).map(function (i, k) { return row(i, k + 1, true); }).join("") + "</div>" +
        '<div class="explain">' + ICO.info + "<span>" + esc(t("explain")) + "</span></div></div>" +
        '<div class="card insight"><h2>' + esc(t("insight.h")) + "</h2><p>" + esc(t("insight.body", { a: title(freq), b: title(top), x: dec(freq.count / top.count) })) + "</p>" +
        '<div class="cmp">' + [top, freq].map(function (i) {
          return "<div><span>" + esc(title(i)) + "</span><span>" + fmt(cnt(i)) + " " + esc(t("msgs")) + '</span><i><span style="width:' + (i.count / freq.count * 100) + '%;background:#8a8a8a"></span></i><span>' + esc(t("score")) + "</span><span><b>" + i.score + '</b></span><i><span class="lv-' + lv(i.score) + '" style="width:' + i.score + '%"></span></i></div>';
        }).join("") + "</div></div></div>";
  };
  var kpi = function (l, v, d) { return '<div class="card kpi"><div class="l">' + esc(l) + '</div><div class="v">' + v + '</div><div class="d">' + d + "</div></div>"; };

  V.issues = function () {
    var cats = ["all"].concat(D.issues.map(function (i) { return i.cat; }).filter(function (c, k, a) { return a.indexOf(c) === k; }));
    return '<div class="ph"><div><h1>' + esc(t("iss.h")) + '</h1><p class="muted">' + esc(t("iss.sub")) + "</p></div></div>" +
      '<div class="filters"><label class="search">' + ICO.search + '<input id="q" type="search" placeholder="' + esc(t("iss.search")) + '" value="' + esc(S.q) + '" aria-label="' + esc(t("iss.search")) + '"></label>' +
      '<div class="chips">' + cats.map(function (c) { return '<button class="chip" data-cat="' + c + '" aria-pressed="' + (S.cat === c) + '">' + esc(c === "all" ? t("iss.all") : t("cat." + c)) + "</button>"; }).join("") + "</div>" +
      '<div class="seg" id="sort"><button data-sort="harm" aria-pressed="' + (S.sort === "harm") + '">' + esc(t("iss.byHarm")) + '</button><button data-sort="count" aria-pressed="' + (S.sort === "count") + '">' + esc(t("iss.byCount")) + "</button></div></div>" +
      '<div class="card" style="padding:12px 12px 8px"><div class="list" id="ilist"></div></div>';
  };
  var fillIssues = function () {
    var el = $("#ilist"); if (!el) return;
    var q = S.q.trim().toLowerCase();
    var list = D.issues.filter(function (i) {
      return (S.cat === "all" || i.cat === S.cat) && (!q || (i.t.uz + i.t.ru + i.t.en + i.q.map(function (x) { return x[2]; }).join(" ")).toLowerCase().indexOf(q) > -1);
    }).sort(function (a, b) { return S.sort === "harm" ? b.score - a.score : b.count - a.count; });
    el.innerHTML = '<div class="irow ihead"><span class="n">#</span><span>' + esc(t("iss.col.issue")) + '</span><span class="num ccol">' + esc(t("iss.col.msgs")) + '</span><span class="num gcol">' + esc(t("iss.col.growth")) + "</span><span>" + esc(t("iss.col.score")) + '</span><span class="stcol">' + esc(t("iss.col.status")) + "</span></div>" +
      (list.length ? list.map(function (i, k) { return row(i, k + 1); }).join("") : '<div class="empty">' + esc(t("iss.empty")) + "</div>");
  };

  V.channels = function () {
    var tot = {}, sum = 0;
    D.channels.forEach(function (c) { tot[c] = 0; });
    D.issues.forEach(function (i) { D.channels.forEach(function (c) { var v = cnt(i) * i.ch[c] / 100; tot[c] += v; sum += v; }); });
    return '<div class="ph"><div><h1>' + esc(t("chn.h")) + '</h1><p class="muted">' + esc(t("chn.sub")) + '</p></div></div><div class="grid chgrid">' +
      D.channels.slice().sort(function (a, b) { return tot[b] - tot[a]; }).map(function (c) {
        var top = D.issues.filter(function (i) { return i.ch[c] >= 10; }).sort(function (a, b) { return b.score * b.ch[c] - a.score * a.ch[c]; }).slice(0, 3).sort(function (a, b) { return b.score - a.score; });
        return '<div class="card chc"><h3>' + esc(t("ch." + c)) + '</h3><div class="big">' + fmt(Math.round(tot[c])) + '</div><div class="muted sm">' + esc(t("chn.share", { x: Math.round(tot[c] / sum * 100) })) + "</div>" +
          '<div class="lbl">' + esc(t("chn.top")) + "</div><ol>" + top.map(function (i) { return '<li><button data-open="' + i.id + '"><span class="t">' + esc(title(i)) + '</span><span class="s s-' + lv(i.score) + '">' + i.score + "</span></button></li>"; }).join("") + "</ol></div>";
      }).join("") + "</div>";
  };

  V.cbu = function () {
    var c = D.cbu, top = D.issues.filter(function (i) { return i.ch.cbu > 0; }).sort(function (a, b) { return b.ch.cbu * b.count - a.ch.cbu * a.count; });
    var sum = top.reduce(function (s, i) { return s + i.ch.cbu * i.count; }, 0);
    var labels = c.quarters.concat(["2027 Q1"]);
    return '<div class="ph"><div><h1>' + esc(t("cbu.h")) + '</h1><p class="muted">' + esc(t("cbu.sub")) + "</p></div></div>" +
      '<div class="grid two" style="margin-top:0"><div class="card" id="cbuChart"><div class="legend"><span><i style="background:#0f8a5c"></i>' + esc(t("cbu.us")) + '</span><span><i style="background:#9a9a9a"></i>' + esc(t("cbu.mkt")) + "</span></div>" +
        lineChart([
          { name: t("cbu.mkt"), color: "#9a9a9a", data: c.market.concat([null]) },
          { name: t("cbu.us"), color: "#0f8a5c", data: c.bank.concat([null]) },
          { name: t("cbu.us"), color: "#0f8a5c", dash: true, data: [null, null, null, null, null, c.bank[5], c.forecast] }
        ], labels, { dec: true, step: 0.5, h: 240, r: 24, aria: t("cbu.h") }) +
        '<div class="warn">' + ICO.warn + "<span>" + esc(t("cbu.warn")) + '</span></div><div class="good">' + ICO.ok + "<span>" + esc(t("cbu.fix", { a: dec(c.bank[5]), b: dec(c.forecast) })) + '</span></div><p class="note">' + esc(t("cbu.note")) + "</p></div>" +
      '<div class="card"><h2>' + esc(t("cbu.list")) + '</h2><div class="list compact">' + top.slice(0, 5).map(function (i, k) {
        return '<button class="irow" data-open="' + i.id + '"><span class="n">' + (k + 1) + '</span><span><span class="t">' + esc(title(i)) + '</span><span class="c">' + esc(t("cbu.share", { x: Math.round(i.ch.cbu * i.count / sum * 100) })) + "</span></span>" + sbar(i.score) + "</button>";
      }).join("") + "</div></div></div>";
  };

  V.sources = function () {
    var ex = D.example, ei = byId(ex.issue), tot = {};
    D.issues.forEach(function (i) { D.channels.forEach(function (c) { tot[c] = (tot[c] || 0) + cnt(i) * i.ch[c] / 100; }); });
    var steps = t("src.steps");
    return '<div class="ph"><div><h1>' + esc(t("src.h")) + '</h1><p class="muted">' + esc(t("src.sub")) + "</p></div></div>" +
      '<div class="card flowcard"><h2>' + esc(t("src.flow")) + '</h2><ol class="flow">' + steps.map(function (st, k) { return '<li><span class="fn">' + (k + 1) + "</span><b>" + esc(st[0]) + "</b><span>" + esc(st[1]) + "</span></li>"; }).join("") + "</ol>" +
        '<div class="exm"><div><div class="lbl">' + esc(t("src.exIn")) + ' · ' + esc(t("ch.cc")) + '</div><p class="raw">' + esc(ex.raw) + '</p></div><div class="exarr">' + ICO.arrow + '</div><div><div class="lbl">' + esc(t("src.exOut")) + '</div><p class="clean">' + esc(ex.clean) + '</p><dl><dt>' + esc(t("src.exTopic")) + '</dt><dd><button class="link" data-open="' + ei.id + '">' + esc(title(ei)) + '</button></dd><dt>' + esc(t("src.exMood")) + '</dt><dd>' + esc(t("src.exMoodV")) + '</dd><dt>' + esc(t("src.exLang")) + '</dt><dd>' + esc(t("src.lang." + ex.lang)) + "</dd></dl></div></div></div>" +
      '<div class="grid two"><div class="card"><h2>' + esc(t("nav2.sources")) + '</h2><div class="srcs">' + D.channels.map(function (c) {
        return '<div class="srow"><span class="dot" aria-hidden="true"></span><div><b>' + esc(t("ch." + c)) + '</b><small>' + esc(t("src.how." + c)) + '</small></div><div class="num"><b>' + fmt(Math.round(tot[c])) + '</b><small>' + esc(t("src.upd", { n: D.sources[c] })) + "</small></div></div>";
      }).join("") + "</div></div>" +
      '<div class="card"><h2>' + esc(t("src.langs")) + '</h2><div class="hbars">' + Object.keys(D.langs).map(function (k) { return '<div class="hb wide"><span>' + esc(t("src.lang." + k)) + '</span><span class="tr"><span class="fi" style="width:' + (D.langs[k] / 44 * 100) + '%"></span></span><b>' + D.langs[k] + "%</b></div>"; }).join("") + "</div>" +
        '<div class="good">' + ICO.lock + "<span>" + esc(t("src.privacy")) + "</span></div></div></div>";
  };

  V.report = function () {
    var list = byHarm(), top = list[0], total = D.issues.reduce(function (s, i) { return s + i.count; }, 0);
    var nWork = D.issues.filter(function (i) { return i.status === "work"; }).length, done = D.issues.filter(function (i) { return i.status === "done"; });
    var teams = Object.keys(I18N.uz.team);
    return '<div class="ph"><div><h1>' + esc(t("rep.h")) + '</h1><p class="muted">' + esc(t("rep.sub")) + '</p></div><button class="btn" id="dlRep">' + ICO.dl.replace("<svg", '<svg width="16" height="16"') + esc(t("rep.dl")) + "</button></div>" +
      '<div class="card"><h2>' + esc(t("rep.sum")) + '</h2><ul class="sum"><li>' + esc(t("rep.s1", { n: fmt(total), g: "+12%" })) + "</li><li>" + esc(t("rep.s2", { t: title(top), s: top.score })) + "</li><li>" + esc(t("rep.s3", { n: nWork, d: done.length })) + "</li></ul></div>" +
      '<div class="grid two"><div class="card fixedbox"><h2>' + esc(t("rep.fixed")) + "</h2>" + (done.length ? done.map(function (i) {
        if (i.fixedWk == null) return '<div class="fx"><b>' + esc(title(i)) + '</b><p class="muted sm">' + esc(t("rep.wait")) + "</p></div>";
        var pre = i.wk.slice(0, i.fixedWk), b = Math.round(pre.reduce(function (s, v) { return s + v; }, 0) / pre.length), a = i.wk[i.wk.length - 1];
        return '<div class="fx"><b>' + esc(title(i)) + '</b><div class="ba"><div><small>' + esc(t("rep.before")) + "</small><span>" + b + '</span></div><div class="arr">' + ICO.arrow + "</div><div><small>" + esc(t("rep.after")) + "</small><span>" + a + '</span></div><div class="delta down">' + sign(Math.round((a - b) / b * 100)) + '</div></div><p class="muted sm">' + esc(t("rep.perWk")) + "</p>" +
          lineChart([{ name: "", color: "#555", area: true, data: i.wk }], weekLabels(), { every: 2, h: 170, mark: { k: i.fixedWk, label: t("rep.fixedAt") }, aria: t("rep.fixed") }) + "</div>";
      }).join("") : '<p class="muted">' + esc(t("rep.none")) + "</p>") + "</div>" +
      '<div class="card"><h2>' + esc(t("rep.teams")) + '</h2><table class="tt"><thead><tr><th>' + esc(t("rep.tcol.team")) + '</th><th class="num">' + esc(t("rep.tcol.open")) + '</th><th class="num">' + esc(t("rep.tcol.work")) + '</th><th class="num">' + esc(t("rep.tcol.done")) + "</th></tr></thead><tbody>" +
        teams.map(function (tm) { var c = function (st) { return D.issues.filter(function (i) { return i.team === tm && i.status === st; }).length; }; return "<tr><td>" + esc(t("team." + tm)) + '</td><td class="num">' + c("new") + '</td><td class="num">' + c("work") + '</td><td class="num">' + c("done") + "</td></tr>"; }).join("") +
      "</tbody></table></div></div>";
  };
  document.addEventListener("click", function (e) { if (e.target.closest("#dlRep")) toast(t("rep.dlNote")); });

  /* ---------- guided tour ---------- */
  var TOUR = [
    { r: "sources", sel: ".flowcard" }, { r: "home", sel: ".alert" }, { r: "home", sel: ".list.compact" },
    { r: "home", open: "transfer", sel: ".scorebox" }, { r: "home", open: "transfer", sel: ".quotes" }, { r: "home", open: "transfer", sel: ".actions" },
    { r: "cbu", sel: "#cbuChart" }, { r: "report", sel: ".fixedbox" }
  ];
  var tourK = -1, spot = null, tcard = null;
  var placeTour = function () {
    if (tourK < 0) return;
    var st = TOUR[tourK], el = (st.open ? drawer : view).querySelector(st.sel);
    if (!el) return;
    var r = el.getBoundingClientRect(), pad = 8;
    var sl = Math.max(4, r.left - pad), sr = Math.min(innerWidth - 4, r.right + pad);
    spot.style.cssText = "top:" + (r.top - pad) + "px;left:" + sl + "px;width:" + (sr - sl) + "px;height:" + (r.height + pad * 2) + "px";
    var cw = tcard.offsetWidth, ch = tcard.offsetHeight, vw = innerWidth, vh = innerHeight;
    if (vw < 820) { tcard.style.cssText = "left:12px;right:12px;bottom:calc(84px + env(safe-area-inset-bottom))"; return; }
    var top = r.bottom + 16 + ch < vh ? r.bottom + 16 : r.top - 16 - ch >= 0 ? r.top - 16 - ch : vh - ch - 16;
    var left = Math.min(Math.max(16, r.left), vw - cw - 16);
    tcard.style.cssText = "top:" + top + "px;left:" + left + "px";
  };
  var tourStep = function (k) {
    if (k < 0 || k >= TOUR.length) return endTour();
    tourK = k; var st = TOUR[k], s = t("tour.steps")[k];
    if (S.route !== st.r) { S.route = st.r; if (!st.open) closeIssue(); render(true); history.replaceState(null, "", "#" + st.r); }
    if (st.open) { if (S.open !== st.open) openIssue(st.open); } else closeIssue();
    tcard.innerHTML = '<div class="tc-n">' + esc(t("tour.of", { a: k + 1, b: TOUR.length })) + '</div><h3 id="tcH">' + esc(s[0]) + "</h3><p>" + esc(s[1]) + '</p><div class="tc-b"><button class="link" data-t="end">' + esc(t("tour.skip")) + '</button><span></span>' + (k ? '<button class="btn ghost" data-t="back">' + esc(t("tour.back")) + "</button>" : "") + '<button class="btn" data-t="next">' + esc(k === TOUR.length - 1 ? t("tour.done") : t("tour.next")) + "</button></div>";
    var el = (st.open ? drawer : view).querySelector(st.sel);
    if (el) { el.style.scrollMarginTop = "84px"; el.scrollIntoView({ block: innerWidth < 820 ? "start" : "center" }); }
    spot.hidden = false; tcard.hidden = false;
    placeTour(); setTimeout(placeTour, 60);
    tcard.querySelector("[data-t=next]").focus();
  };
  var startTour = function () {
    if (!spot) {
      spot = document.createElement("div"); spot.className = "spot"; document.body.appendChild(spot);
      tcard = document.createElement("div"); tcard.className = "tcard"; tcard.setAttribute("role", "dialog"); tcard.setAttribute("aria-labelledby", "tcH"); document.body.appendChild(tcard);
      tcard.addEventListener("click", function (e) { var b = e.target.closest("[data-t]"); if (!b) return; var a = b.dataset.t; if (a === "end") endTour(); else tourStep(tourK + (a === "next" ? 1 : -1)); });
      addEventListener("resize", placeTour); addEventListener("scroll", placeTour, true);
    }
    $("#hint").hidden = true; store("tasir-demo-hint", 1);
    tourStep(0);
  };
  var endTour = function () { tourK = -1; if (spot) { spot.hidden = true; tcard.hidden = true; } };
  document.addEventListener("keydown", function (e) {
    if (tourK < 0) return;
    if (e.key === "Escape") { e.stopImmediatePropagation(); endTour(); }
    if (e.key === "ArrowRight") tourStep(tourK + 1);
    if (e.key === "ArrowLeft" && tourK) tourStep(tourK - 1);
  }, true);
  document.addEventListener("click", function (e) { if (e.target.closest("#tourBtn,#hintTour")) startTour(); });

  /* ---------- issue drawer ---------- */
  var drawer = $("#drawer"), scrim = $("#scrim"), lastFocus = null;
  var stars = function (n) { return n ? '<span class="stars" aria-label="' + n + '/5">' + "★★★★★".slice(0, n) + '<span style="color:#ddd">' + "★★★★★".slice(n) + "</span></span>" : ""; };
  var openIssue = function (id) {
    var i = byId(id); if (!i) return;
    if (!S.open) lastFocus = document.activeElement;
    S.open = id;
    var order = byHarm(), k = order.indexOf(i), C = 2 * Math.PI * 36;
    var ringColor = { hi: "#e0385a", mid: "#f0a020", lo: "#b9b9b2" }[lv(i.score)];
    drawer.innerHTML =
      '<div class="dh"><button class="ib" data-nav="-1" aria-label="' + esc(t("det.prev")) + '"' + (k === 0 ? " disabled" : "") + ">" + ICO.up + '</button><button class="ib" data-nav="1" aria-label="' + esc(t("det.next")) + '"' + (k === order.length - 1 ? " disabled" : "") + ">" + ICO.down + '</button><span class="sp muted sm">' + (k + 1) + " / " + order.length + '</span><button class="ib" id="dClose" aria-label="' + esc(t("det.close")) + '">' + ICO.x + "</button></div>" +
      '<div class="db"><div><h1 class="dtitle" id="dTitle">' + esc(title(i)) + '</h1><div class="meta"><span>' + esc(t("cat." + i.cat)) + "</span><span>" + fmt(cnt(i)) + " " + esc(t("msgs")) + " · " + esc(t("perLong." + S.period)) + "</span><span>" + esc(t("det.since")) + ": " + i.since.split("-").reverse().join(".") + "</span>" + (i.ver !== "—" ? "<span>" + esc(t("det.ver")) + ": " + i.ver + "</span>" : "") + "</div></div>" +
        '<div><h2>' + esc(t("det.why")) + '</h2><div class="scorebox"><div class="ring" aria-label="' + esc(t("score")) + ": " + i.score + '"><svg viewBox="0 0 84 84"><circle cx="42" cy="42" r="36" stroke="#e8e8e3" stroke-width="8"/><circle cx="42" cy="42" r="36" stroke="' + ringColor + '" stroke-width="8" stroke-dasharray="' + (C * i.score / 100) + " " + C + '"/></svg><b>' + i.score + "</b></div>" +
          '<div class="facts"><div><b>' + esc(t("det.f1")) + "</b>" + esc(t("det.f1t", { x: dec(i.stars) })) + "</div><div><b>" + esc(t("det.f2")) + "</b>" + esc(t("det.f2t", { x: i.helpful })) + "</div><div><b>" + esc(t("det.f3")) + "</b>" + esc(t("det.f3t", { x: sign(i.growth) })) + "</div></div></div></div>" +
        '<div class="actions"><div><label for="dSt">' + esc(t("det.status")) + '</label><select id="dSt">' + ["new", "work", "done"].map(function (s) { return '<option value="' + s + '"' + (i.status === s ? " selected" : "") + ">" + esc(t("st." + s)) + "</option>"; }).join("") + '</select></div><div><label for="dTeam">' + esc(t("det.owner")) + '</label><select id="dTeam">' + Object.keys(I18N.uz.team).map(function (s) { return '<option value="' + s + '"' + (i.team === s ? " selected" : "") + ">" + esc(t("team." + s)) + "</option>"; }).join("") + "</select></div></div>" +
        '<div class="quotes"><h2>' + esc(t("det.quotes")) + ' <span class="muted sm" style="font-weight:400">· ' + esc(t("det.orig")) + "</span></h2>" + i.q.map(function (x) { return '<div class="quote"><p>' + esc(x[2]) + "</p><small>" + esc(t("ch." + x[0])) + " " + stars(x[1]) + "</small></div>"; }).join("") + "</div>" +
        '<div><h2>' + esc(t("det.trend")) + "</h2>" + lineChart([{ name: "", color: ringColor === "#b9b9b2" ? "#555" : ringColor, area: true, data: i.wk }], weekLabels(), { every: 2, aria: t("det.trend") }) + "</div>" +
        '<div><h2>' + esc(t("det.channels")) + "</h2>" + hbars(i.ch) + "</div>" +
        '<div><button class="btn" id="dSend">' + esc(t("det.send")) + "</button></div></div>";
    drawer.hidden = false; scrim.hidden = false; document.body.style.overflow = "hidden";
    drawer.scrollTop = 0;
    $("#dClose").focus();
    if (location.hash !== "#issue/" + id) history.replaceState(null, "", "#issue/" + id);
  };
  var closeIssue = function () {
    if (!S.open) return;
    S.open = null; drawer.hidden = true; scrim.hidden = true; document.body.style.overflow = ""; hideTip();
    history.replaceState(null, "", "#" + S.route);
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  };
  drawer.addEventListener("click", function (e) {
    if (e.target.closest("#dClose")) return closeIssue();
    var n = e.target.closest("[data-nav]");
    if (n) { var o = byHarm(), k = o.indexOf(byId(S.open)) + (+n.dataset.nav); if (o[k]) openIssue(o[k].id); return; }
    if (e.target.closest("#dSend")) toast(t("det.sent"));
  });
  drawer.addEventListener("change", function (e) {
    var i = byId(S.open); if (!i) return;
    if (e.target.id === "dSt") i.status = e.target.value;
    if (e.target.id === "dTeam") i.team = e.target.value;
    persist(); toast(t("det.saved")); render(true);
  });
  scrim.addEventListener("click", closeIssue);
  document.addEventListener("keydown", function (e) {
    if (!S.open || tourK >= 0) return;
    if (e.key === "Escape") closeIssue();
    if (e.key === "Tab") { // keep focus inside the drawer
      var f = drawer.querySelectorAll("button:not([disabled]),select"), a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  });

  var tt; var toast = function (m) { var el = $("#toast"); el.textContent = m; el.classList.add("on"); clearTimeout(tt); tt = setTimeout(function () { el.classList.remove("on"); }, 3200); };

  /* ---------- shell ---------- */
  var view = $("#view");
  var render = function (keepDrawer) {
    view.innerHTML = V[S.route]();
    fillIssues();
    document.querySelectorAll("#snav a").forEach(function (a) { if (a.dataset.r === S.route) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    if (S.open && !keepDrawer) openIssue(S.open);
  };
  var paintStatic = function () {
    document.documentElement.lang = S.lang;
    document.title = t("title");
    document.querySelectorAll("[data-k]").forEach(function (el) { if (el.dataset.attr) el.setAttribute(el.dataset.attr, t(el.dataset.k)); else el.textContent = t(el.dataset.k); });
    $("#period").innerHTML = ["week", "month", "quarter"].map(function (p) { return '<button data-p="' + p + '" aria-pressed="' + (S.period === p) + '">' + esc(t("per." + p)) + "</button>"; }).join("");
    document.querySelectorAll("#langs button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.lang === S.lang)); });
  };
  var route = function () {
    var h = location.hash.replace("#", "") || "home";
    if (h.indexOf("issue/") === 0) { if (!S.route || !V[S.route]) S.route = "issues"; render(true); openIssue(h.split("/")[1]); return; }
    if (!V[h]) h = "home";
    var changed = S.route !== h; S.route = h;
    if (S.open) { S.open = null; drawer.hidden = true; scrim.hidden = true; document.body.style.overflow = ""; }
    render(); if (changed) { window.scrollTo(0, 0); view.focus({ preventScroll: true }); }
  };
  window.addEventListener("hashchange", function () { endTour(); route(); });

  document.addEventListener("click", function (e) {
    var o = e.target.closest("[data-open]"); if (o) { openIssue(o.dataset.open); return; }
    var p = e.target.closest("#period button"); if (p) { S.period = p.dataset.p; paintStatic(); render(); return; }
    var l = e.target.closest("#langs button"); if (l) { S.lang = l.dataset.lang; try { localStorage.setItem("tasir-lang", S.lang); } catch (er) {} paintStatic(); render(); if (tourK >= 0) tourStep(tourK); return; }
    var c = e.target.closest("[data-cat]"); if (c) { S.cat = c.dataset.cat; document.querySelectorAll("[data-cat]").forEach(function (b) { b.setAttribute("aria-pressed", String(b === c)); }); fillIssues(); return; }
    var s = e.target.closest("[data-sort]"); if (s) { S.sort = s.dataset.sort; document.querySelectorAll("[data-sort]").forEach(function (b) { b.setAttribute("aria-pressed", String(b === s)); }); fillIssues(); return; }
  });
  document.addEventListener("input", function (e) { if (e.target.id === "q") { S.q = e.target.value; fillIssues(); } });

  // language: ?lang=, then the site's saved choice, then browser
  var q = new URLSearchParams(location.search).get("lang"), sv = null;
  try { sv = localStorage.getItem("tasir-lang"); } catch (e) {}
  var nl = (navigator.language || "").slice(0, 2);
  S.lang = LANGS.indexOf(q) > -1 ? q : LANGS.indexOf(sv) > -1 ? sv : nl === "ru" ? "ru" : nl === "en" ? "en" : "uz";

  if (!store("tasir-demo-hint")) { $("#hint").hidden = false; }
  $("#hintOk").addEventListener("click", function () { $("#hint").hidden = true; store("tasir-demo-hint", 1); });

  paintStatic(); S.route = ""; route();
  document.documentElement.classList.remove("i18n-wait");
})();
