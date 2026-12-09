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
  var fmt = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " "); };

  /* nav */
  var nav = $("#nav"), burger = $("#burger"), links = $("#links");
  var onScroll = function () { nav.classList.toggle("scrolled", window.scrollY > 10); };
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  burger.addEventListener("click", function () {
    var open = burger.getAttribute("aria-expanded") !== "true";
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Menyuni yopish" : "Menyuni ochish");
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
  var byCount = ["Ilova sekin ishlaydi", "Karta kechikmoqda", "SMS-kod kelmaydi", "Pul qaytmayapti", "Operator javob bermaydi"];
  var byImpact = ["Pul qaytmayapti", "SMS-kod kelmaydi", "Operator javob bermaydi", "Ilova sekin ishlaydi", "Karta kechikmoqda"];
  var li = function (arr) {
    return arr.map(function (t, i) {
      return '<li tabindex="0" data-k="' + esc(t) + '" class="' + (t === "Pul qaytmayapti" ? "hot" : "") + '"><span>' + (i + 1) + "</span>" + esc(t) + "</li>";
    }).join("");
  };
  $("#byCount").innerHTML = li(byCount);
  $("#byImpact").innerHTML = li(byImpact);
  var rank = $("#rank");
  var lite = function (k) { rank.querySelectorAll("li").forEach(function (x) { x.classList.toggle("lit", !!k && x.dataset.k === k); }); };
  rank.addEventListener("mouseover", function (e) { var t = e.target.closest("li"); lite(t && t.dataset.k); });
  rank.addEventListener("mouseleave", function () { lite(null); });
  rank.addEventListener("focusin", function (e) { var t = e.target.closest("li"); lite(t && t.dataset.k); });
  rank.addEventListener("focusout", function () { lite(null); });

  /* how it works examples */
  var examples = [
    { tab: "SMS-kod", name: "SMS-kod kelmayapti", count: 540, score: 74, msgs: [
      ["white", "kod kelmayapti, ilovaga kira olmayman", "Google Play"],
      ["tg", "Кодни 5 марта сўрадим, келмади", "Telegram"],
      ["dark", "код не приходит уже второй день", "Call-markaz"]] },
    { tab: "O‘tkazma", name: "pul yechildi, o‘tkazma bormadi", count: 312, score: 87, msgs: [
      ["white", "pul yechildi lekin o‘tkazma bormadi", "App Store"],
      ["tg", "Пул ечилди, лекин бормади", "Telegram"],
      ["dark", "деньги списали, перевод не дошёл", "Markaziy bank"]] },
    { tab: "Operator", name: "operator javob bermaydi", count: 188, score: 61, msgs: [
      ["white", "operatorni 40 daqiqa kutdim", "Google Play"],
      ["tg", "Операторга ўтолмадим, алоқа узилди", "Telegram"],
      ["dark", "до оператора не дозвониться", "Call-markaz"]] }
  ];
  var exTabs = $("#exTabs");
  exTabs.innerHTML = examples.map(function (x, i) {
    return '<button role="tab" aria-selected="' + (i === 0) + '" data-i="' + i + '">' + esc(x.tab) + "</button>";
  }).join("");
  var showEx = function (i) {
    var x = examples[i];
    exTabs.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-selected", String(+b.dataset.i === i)); });
    $("#exMsgs").innerHTML = x.msgs.map(function (m) {
      return '<div class="msg ' + m[0] + '">' + esc(m[1]) + "<small>" + esc(m[2]) + "</small></div>";
    }).join("");
    $("#exName").textContent = x.name;
    $("#exCount").textContent = fmt(x.count);
    $("#exScore").textContent = x.score;
    $("#exBar").style.width = "0%";
    requestAnimationFrame(function () { requestAnimationFrame(function () { $("#exBar").style.width = x.score + "%"; }); });
  };
  exTabs.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) showEx(+b.dataset.i); });
  showEx(0);

  /* dashboard */
  var base = [
    { t: "Pul yechildi, lekin o‘tkazma bormadi", q: ["Деньги списали, перевод не дошёл", "pul yechildi, 3 kundan beri qaytmadi"], ch: ["Ilova", "Telegram", "Markaziy bank"] },
    { t: "SMS-kod kelmaydi", q: ["Кодни сўрадим, келмади", "kod kelmayapti, kira olmayman"], ch: ["Ilova", "Call-markaz"] },
    { t: "Kredit bo‘yicha operator javob bermaydi", q: ["Operatorni 40 daqiqa kutdim", "до оператора не дозвониться"], ch: ["Call-markaz", "Markaziy bank"] },
    { t: "Yangilanishdan keyin ilova sekin", q: ["после обновления всё тормозит", "ilova juda sekin ochiladi"], ch: ["Ilova"] },
    { t: "Karta yetkazish kechikmoqda", q: ["karta 2 haftadan beri kelmadi", "картани қачон олиб келасизлар?"], ch: ["Telegram", "Call-markaz"] }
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
      var x = base[r[0]];
      return '<div class="item' + (i === 0 ? " top" : "") + '">' +
        '<button class="trow" aria-expanded="false"><span class="rk">' + (i + 1) + "</span>" +
        '<span><span class="iname">' + esc(x.t) + '</span><span class="iq">«' + esc(x.q[0]) + "»</span></span>" +
        '<span class="tc">' + fmt(r[1]) + "</span>" +
        '<span class="meter"><span class="track"><i style="width:0%" data-w="' + r[2] + '"></i></span><b>' + r[2] + "</b></span></button>" +
        '<div class="more"><div><div class="more-in"><div><h4>Mijozlar yozganlari</h4>' +
        x.q.map(function (q) { return "<q>" + esc(q) + "</q>"; }).join("") +
        '</div><div><h4>Qayerdan kelyapti</h4><div class="chs">' +
        x.ch.map(function (c) { return "<span>" + esc(c) + "</span>"; }).join("") +
        "</div><h4 style=\"margin-top:14px\">Xabarlar soni</h4><div>" + fmt(r[1]) + "</div></div></div></div></div></div>";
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
  var per = $("#periods");
  per.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    per.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-selected", String(x === b)); });
    renderRows(b.dataset.p);
  });
  renderRows("week");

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
    if (bad) { say("Iltimos, barcha maydonlarni to‘ldiring.", "err"); return; }
    var data = { name: $("#fName").value.trim(), bank: $("#fBank").value.trim(), contact: $("#fContact").value.trim() };
    if (!cfg.formEndpoint) {
      var alt = cfg.telegram ? " Hozircha Telegram orqali yozing: @" + cfg.telegram : (cfg.email ? " Hozircha shu manzilga yozing: " + cfg.email : "");
      say("Forma hali ulanmagan, so‘rov yuborilmadi." + alt, "err");
      return;
    }
    btn.disabled = true; btn.textContent = "Yuborilmoqda…";
    fetch(cfg.formEndpoint, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(data) })
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        form.reset(); say("Rahmat! So‘rovingiz qabul qilindi, tez orada bog‘lanamiz.", "ok");
      })
      .catch(function () { say("Yuborib bo‘lmadi. Iltimos, keyinroq qayta urinib ko‘ring.", "err"); })
      .then(function () { btn.disabled = false; btn.textContent = "Bepul tekshiruv so‘rash"; });
  });
  form.querySelectorAll("input").forEach(function (i) { i.addEventListener("input", function () { i.classList.remove("bad"); }); });
})();
