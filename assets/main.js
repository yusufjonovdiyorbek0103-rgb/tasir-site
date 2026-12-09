(function () {
  "use strict";
  document.documentElement.classList.add("js");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var fmt = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, lang === "en" ? "," : " "); };

  /* i18n */
  var DICT = window.TASIR_I18N || {};
  var LANGS = ["uz", "ru", "en"];
  var lang = "uz";
  var t = function (k) {
    var d = DICT[lang] || DICT.uz;
    if (d[k] !== undefined) return d[k];
    return k.split(".").reduce(function (o, p) { return o && o[p]; }, d);
  };
  var pickLang = function () {
    var q = new URLSearchParams(location.search).get("lang");
    if (LANGS.indexOf(q) > -1) return q;
    try { var s = localStorage.getItem("tasir-lang"); if (LANGS.indexOf(s) > -1) return s; } catch (e) {}
    var n = (navigator.language || "").slice(0, 2);
    return n === "ru" ? "ru" : (n === "en" ? "en" : "uz");
  };
  var renders = [];
  var applyLang = function (l) {
    lang = l;
    document.documentElement.lang = l;
    document.title = t("meta.title");
    var md = document.querySelector('meta[name="description"]'); if (md) md.setAttribute("content", t("meta.desc"));
    document.querySelectorAll("[data-i18n]").forEach(function (el) { var v = t(el.dataset.i18n); if (typeof v === "string") el.innerHTML = v; });
    document.querySelectorAll("[data-i18n-ph]").forEach(function (el) { el.placeholder = t(el.dataset.i18nPh); });
    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
    document.querySelectorAll("#langs button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.lang === l)); });
    try { localStorage.setItem("tasir-lang", l); } catch (e) {}
    var u = new URL(location.href); if (l === "uz") u.searchParams.delete("lang"); else u.searchParams.set("lang", l);
    history.replaceState(null, "", u.pathname + u.search + u.hash);
    renders.forEach(function (f) { f(); });
  };
  $("#langs").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b || b.dataset.lang === lang) return;
    // Keep what the reader is looking at in the same place on screen.
    var anchor = null, top = 0;
    document.querySelectorAll("main > section, footer").forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (!anchor && r.bottom > 80) { anchor = el; top = r.top; }
    });
    var html = document.documentElement, prev = html.style.scrollBehavior;
    html.style.scrollBehavior = "auto";
    applyLang(b.dataset.lang);
    if (anchor && window.scrollY > 0) window.scrollBy(0, anchor.getBoundingClientRect().top - top);
    html.style.scrollBehavior = prev;
  });

  /* nav */
  var nav = $("#nav"), burger = $("#burger"), links = $("#links");
  var onScroll = function () { nav.classList.toggle("scrolled", window.scrollY > 10); };
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  burger.addEventListener("click", function () {
    var open = burger.getAttribute("aria-expanded") !== "true";
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", t(open ? "nav.close" : "nav.open"));
    links.classList.toggle("open", open);
  });
  links.addEventListener("click", function (e) {
    if (e.target.tagName === "A") { links.classList.remove("open"); burger.setAttribute("aria-expanded", "false"); }
  });

  /* hero parallax */
  var floats = $("#floats");
  if (floats && !reduce && window.matchMedia("(pointer: fine)").matches) {
    var cards = floats.querySelectorAll(".fc"), raf = 0, mx = 0, my = 0;
    window.addEventListener("mousemove", function (e) {
      mx = e.clientX / window.innerWidth - 0.5; my = e.clientY / window.innerHeight - 0.5;
      if (!raf) raf = requestAnimationFrame(function () {
        raf = 0;
        cards.forEach(function (c) { var d = +c.dataset.d || 10; c.style.transform = "translate(" + (-mx * d) + "px," + (-my * d) + "px)"; });
      });
    }, { passive: true });
  }

  /* reveal + count-up */
  var counted = function (el) {
    var to = +el.dataset.count, t0 = 0, dur = 1100;
    if (reduce) return;
    var step = function (t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(to * e));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.remove("pre");
        en.target.querySelectorAll("[data-count]").forEach(counted);
        io.unobserve(en.target);
      });
    }, { threshold: 0.15 });
    document.querySelectorAll(".reveal").forEach(function (el) {
      if (el.getBoundingClientRect().top > window.innerHeight) { el.classList.add("pre"); io.observe(el); }
    });
  }

  /* rank lists */
  var li = function (order) {
    var names = t("issues");
    return order.map(function (k, i) {
      return '<li tabindex="0" data-k="' + k + '" class="' + (k === 3 ? "hot" : "") + '"><span>' + (i + 1) + "</span>" + esc(names[k]) + "</li>";
    }).join("");
  };
  var renderRank = function () { $("#byCount").innerHTML = li([0, 1, 2, 3, 4]); $("#byImpact").innerHTML = li([3, 2, 4, 0, 1]); };
  renders.push(renderRank);
  var rank = $("#rank");
  var lite = function (k) { rank.querySelectorAll("li").forEach(function (x) { x.classList.toggle("lit", !!k && x.dataset.k === k); }); };
  rank.addEventListener("mouseover", function (e) { var t = e.target.closest("li"); lite(t && t.dataset.k); });
  rank.addEventListener("mouseleave", function () { lite(null); });
  rank.addEventListener("focusin", function (e) { var t = e.target.closest("li"); lite(t && t.dataset.k); });
  rank.addEventListener("focusout", function () { lite(null); });

  /* how it works examples */
  var examples = [
    { count: 540, score: 74, msgs: [
      ["white", "kod kelmayapti, ilovaga kira olmayman", "Google Play"],
      ["tg", "Кодни 5 марта сўрадим, келмади", "Telegram"],
      ["dark", "код не приходит уже второй день", "@cc"]] },
    { count: 312, score: 87, msgs: [
      ["white", "pul yechildi lekin o‘tkazma bormadi", "App Store"],
      ["tg", "Пул ечилди, лекин бормади", "Telegram"],
      ["dark", "деньги списали, перевод не дошёл", "@mb"]] },
    { count: 188, score: 61, msgs: [
      ["white", "operatorni 40 daqiqa kutdim", "Google Play"],
      ["tg", "Операторга ўтолмадим, алоқа узилди", "Telegram"],
      ["dark", "до оператора не дозвониться", "@cc"]] }
  ];
  var exTabs = $("#exTabs"), exI = 0;
  var chName = function (c) { return c.charAt(0) === "@" ? t("ch." + c.slice(1)) : c; };
  var showEx = function (i, animate) {
    exI = i;
    var x = examples[i], tabs = t("h.tabs");
    exTabs.innerHTML = tabs.map(function (n, j) {
      return '<button role="tab" aria-selected="' + (j === i) + '" data-i="' + j + '">' + esc(n) + "</button>";
    }).join("");
    $("#exMsgs").innerHTML = x.msgs.map(function (m) {
      return '<div class="msg ' + m[0] + '">' + esc(m[1]) + "<small>" + esc(chName(m[2])) + "</small></div>";
    }).join("");
    $("#exName").textContent = t("h.names")[i];
    $("#exCount").textContent = fmt(x.count);
    $("#exScore").textContent = x.score;
    var bar = $("#exBar");
    if (animate) { bar.style.width = "0%"; requestAnimationFrame(function () { requestAnimationFrame(function () { bar.style.width = x.score + "%"; }); }); }
    else bar.style.width = x.score + "%";
  };
  exTabs.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) { showEx(+b.dataset.i, true); var nb = exTabs.querySelector('[data-i="' + b.dataset.i + '"]'); if (nb) nb.focus(); } });
  renders.push(function () { showEx(exI, false); });

  /* dashboard */
  var base = [
    { q: ["Деньги списали, перевод не дошёл", "pul yechildi, 3 kundan beri qaytmadi"], ch: ["app", "tg", "mb"] },
    { q: ["Кодни сўрадим, келмади", "kod kelmayapti, kira olmayman"], ch: ["app", "cc"] },
    { q: ["Operatorni 40 daqiqa kutdim", "до оператора не дозвониться"], ch: ["cc", "mb"] },
    { q: ["после обновления всё тормозит", "ilova juda sekin ochiladi"], ch: ["app"] },
    { q: ["karta 2 haftadan beri kelmadi", "картани қачон олиб келасизлар?"], ch: ["tg", "cc"] }
  ];
  var periods = {
    week:    [[0, 312, 87], [1, 540, 74], [2, 188, 61], [3, 1240, 38], [4, 860, 29]],
    month:   [[1, 2130, 81], [0, 1105, 79], [3, 4870, 44], [2, 690, 52], [4, 3010, 26]],
    quarter: [[1, 6420, 78], [3, 13900, 57], [0, 3080, 71], [2, 2210, 49], [4, 8740, 31]]
  };
  var rows = $("#rows");
  var renderRows = function (p) {
    var d = periods[p].slice().sort(function (a, b) { return b[2] - a[2]; });
    rows.innerHTML = d.map(function (r, i) {
      var x = base[r[0]], nm = t("d.rows")[r[0]];
      return '<div class="item' + (i === 0 ? " top" : "") + '">' +
        '<button class="trow" aria-expanded="false"><span class="rk">' + (i + 1) + "</span>" +
        '<span><span class="iname">' + esc(nm) + '</span><span class="iq">«' + esc(x.q[0]) + "»</span></span>" +
        '<span class="tc">' + fmt(r[1]) + "</span>" +
        '<span class="meter"><span class="track"><i style="width:0%" data-w="' + r[2] + '"></i></span><b>' + r[2] + "</b></span></button>" +
        '<div class="more"><div><div class="more-in"><div><h4>' + esc(t("d.q")) + '</h4>' +
        x.q.map(function (q) { return "<q>" + esc(q) + "</q>"; }).join("") +
        '</div><div><h4>' + esc(t("d.ch")) + '</h4><div class="chs">' +
        x.ch.map(function (c) { return "<span>" + esc(t("ch." + c)) + "</span>"; }).join("") +
        "</div><h4 style=\"margin-top:14px\">" + esc(t("d.n")) + "</h4><div>" + fmt(r[1]) + "</div></div></div></div></div></div>";
    }).join("");
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      rows.querySelectorAll(".track i").forEach(function (i) { i.style.width = i.dataset.w + "%"; });
    }); });
  };
  rows.addEventListener("click", function (e) {
    var b = e.target.closest(".item > button"); if (!b) return;
    var it = b.parentNode, open = !it.classList.contains("open");
    it.classList.toggle("open", open); b.setAttribute("aria-expanded", String(open));
  });
  var curP = "week";
  var per = $("#periods");
  per.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    per.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-selected", String(x === b)); });
    curP = b.dataset.p; renderRows(curP);
  });
  renders.push(function () { renderRows(curP); });

  /* contacts + form */
  var cfg = window.TASIR_CONFIG || {};
  var contacts = [];
  if (cfg.telegram) contacts.push('<a href="https://t.me/' + encodeURIComponent(cfg.telegram) + '" target="_blank" rel="noopener">Telegram: @' + esc(cfg.telegram) + "</a>");
  if (cfg.phone) contacts.push('<a href="tel:' + esc(cfg.phone.replace(/\s/g, "")) + '">' + esc(cfg.phone) + "</a>");
  if (cfg.email) contacts.push('<a href="mailto:' + esc(cfg.email) + '">' + esc(cfg.email) + "</a>");
  $("#contacts").innerHTML = contacts.join("");

  var form = $("#form"), msg = $("#fMsg"), btn = $("#fBtn");
  var say = function (t, cls) { msg.textContent = t; msg.className = "fmsg " + (cls || ""); };
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var bad = false;
    form.querySelectorAll("input[required]").forEach(function (i) {
      var empty = !i.value.trim(); i.classList.toggle("bad", empty); if (empty) bad = true;
    });
    if (bad) { say(t("m.req"), "err"); return; }
    var data = { name: $("#fName").value.trim(), bank: $("#fBank").value.trim(), contact: $("#fContact").value.trim() };
    if (!cfg.formEndpoint) {
      var alt = cfg.telegram ? " " + t("m.tg") + cfg.telegram : (cfg.email ? " " + t("m.mail") + cfg.email : "");
      say(t("m.off") + alt, "err");
      return;
    }
    btn.disabled = true; btn.textContent = t("m.sending");
    fetch(cfg.formEndpoint, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(data) })
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        form.reset(); say(t("m.ok"), "ok");
      })
      .catch(function () { say(t("m.err"), "err"); })
      .then(function () { btn.disabled = false; btn.textContent = t("c.btn"); });
  });
  form.querySelectorAll("input").forEach(function (i) { i.addEventListener("input", function () { i.classList.remove("bad"); }); });
  renders.push(function () { if (msg.textContent) say("", ""); });

  renders.push(function () { document.querySelectorAll("[data-count]").forEach(function (el) { if (!el.closest(".pre")) el.textContent = fmt(+el.dataset.count); }); });
  applyLang(pickLang());
  document.documentElement.classList.remove("i18n-wait");
})();
