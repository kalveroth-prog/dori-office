/* 돌이 오피스 · Dori Office
   status.json 하나만 갱신하면 화면 전체가 다시 그려집니다. */

(function () {
  "use strict";

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var TABS = ["home", "plan", "check"];
  var DATA = null;

  var ICONS = {
    pen: '<path d="M4 20h4l10-10a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5 17.5 10.5"/>',
    play: '<circle cx="12" cy="12" r="8.5"/><path d="M10.4 8.9 15.6 12l-5.2 3.1z"/>',
    pin: '<path d="M12 21s6.5-5.6 6.5-10.5A6.5 6.5 0 0 0 5.5 10.5C5.5 15.4 12 21 12 21z"/><circle cx="12" cy="10.3" r="2.3"/>',
    box: '<path d="M20 8.2v7.6a1.6 1.6 0 0 1-.9 1.4l-6.3 3.1a1.8 1.8 0 0 1-1.6 0l-6.3-3.1A1.6 1.6 0 0 1 4 15.8V8.2"/><path d="m4.4 7.8 7-3.4a1.4 1.4 0 0 1 1.2 0l7 3.4-7 3.5a1.4 1.4 0 0 1-1.2 0z"/><path d="M12 11.3V20"/>',
    gift: '<rect x="3.8" y="8.4" width="16.4" height="4.2" rx="1.2"/><path d="M5.4 12.6V19a1.6 1.6 0 0 0 1.6 1.6h10a1.6 1.6 0 0 0 1.6-1.6v-6.4"/><path d="M12 8.4V20.6"/><path d="M12 8.4S10.8 4 8.6 4a2.2 2.2 0 0 0 0 4.4zM12 8.4S13.2 4 15.4 4a2.2 2.2 0 0 1 0 4.4z"/>',
    signal: '<path d="M6 19v-4M12 19V9M18 19V5"/>',
    check: '<path d="M4.5 12.5 9.5 17.5 19.5 7"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.6V12l3 1.9"/>',
    shield: '<path d="M12 3.5 5.5 6.2v5.3c0 4.3 2.7 7.4 6.5 9 3.8-1.6 6.5-4.7 6.5-9V6.2z"/><path d="M9.3 12.1 11.3 14l3.4-3.6"/>'
  };

  var TONE = {
    sky:    { bg: "#E3F5FD", fg: "#0E7C9E" },
    violet: { bg: "#EEEBFC", fg: "#6F62D6" },
    green:  { bg: "#E6F6EC", fg: "#2E9663" },
    amber:  { bg: "#FCF1DC", fg: "#C98211" },
    rose:   { bg: "#FCEBF1", fg: "#D95F86" }
  };

  var CH_ICON = { blog: "pen", clip: "play", place: "pin", coupang: "box", prize: "gift" };
  var CH_TONE = { blog: "sky", clip: "violet", place: "green", coupang: "amber", prize: "rose" };

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function svg(name, cls) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"' + (cls ? ' class="' + cls + '"' : "") + ">" + (ICONS[name] || "") + "</svg>";
  }

  /* ── 지표 ───────────────────────────────── */
  function metrics(d) {
    var total = d.channels.length;
    var active = d.channels.filter(function (c) { return c.active !== false; }).length;
    var done = d.routines.filter(function (r) { return r.state === "done"; }).length;
    var pending = d.routines.filter(function (r) { return r.state !== "done"; }).length +
      (d.upcoming || []).filter(function (u) { return u.state !== "done"; }).length;
    var next = (d.upcoming || [])[0];
    var nextLabel = next ? (next.day + " " + next.time + " " + next.title) : "예정된 루틴 없음";

    return [
      { k: "가동 채널", v: active, unit: "개", s: active === total ? total + "개 전부 가동 중" : (total - active) + "개 점검 필요", icon: "signal", tone: "sky" },
      { k: "오늘 완료", v: done, unit: "건", s: "루틴 " + done + "/" + d.routines.length + " 마감", icon: "check", tone: "green" },
      { k: "예정 루틴", v: pending, unit: "건", s: nextLabel, icon: "clock", tone: "violet" },
      { k: "상태", state: d.health.label, s: d.health.detail, icon: "shield", ok: true }
    ];
  }

  function renderSummary(d) {
    var host = $("#summary");
    host.innerHTML = metrics(d).map(function (m) {
      var value = m.state
        ? '<span class="state">' + esc(m.state) + "</span>"
        : '<span data-count="' + m.v + '">' + m.v + "</span><small>" + esc(m.unit) + "</small>";
      return '<div class="metric' + (m.ok ? " ok" : "") + '">' +
        svg(m.icon, "ic") +
        '<div class="k"><i></i>' + esc(m.k) + "</div>" +
        '<div class="v">' + value + "</div>" +
        '<div class="s">' + esc(m.s) + "</div>" +
        "</div>";
    }).join("");
    countUp(host);
  }

  function countUp(host) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    host.querySelectorAll("[data-count]").forEach(function (el) {
      var to = parseInt(el.getAttribute("data-count"), 10) || 0;
      if (to === 0) return;
      var t0 = performance.now(), dur = 420;
      function frame(t) {
        var p = Math.min(1, (t - t0) / dur);
        var e = 1 - Math.pow(1 - p, 3);
        el.textContent = String(Math.round(to * e));
        if (p < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }

  /* ── 채널 ───────────────────────────────── */
  function renderChannels(d) {
    var host = $("#channels");
    host.innerHTML = d.channels.map(function (c) {
      var tone = TONE[CH_TONE[c.id] || "sky"];
      var chipTone = (c.state && c.state.tone) || "info";
      var stats = (c.stats || []).map(function (s) {
        return '<div class="stat"><div class="sl">' + esc(s.label) + '</div><div class="sv">' + esc(s.value) + "</div></div>";
      }).join("");
      return '<article class="ch" data-tone="' + (chipTone === "warn" ? "warn" : "ok") + '">' +
        '<div class="ch-h">' +
          '<span class="ch-ico" style="background:' + tone.bg + ";color:" + tone.fg + '">' + svg(CH_ICON[c.id] || "signal") + "</span>" +
          '<span class="ch-name">' + esc(c.name) + "</span>" +
          '<span class="chip ' + chipTone + '">' + esc(c.state.label) + "</span>" +
        "</div>" +
        '<p class="ch-head">' + esc(c.headline) + "</p>" +
        (stats ? '<div class="ch-stats">' + stats + "</div>" : "") +
        (c.note ? '<p class="ch-note">' + esc(c.note) + "</p>" : "") +
        "</article>";
    }).join("");
    $("#channelCount").textContent = d.channels.length;
  }

  /* ── 루틴 ───────────────────────────────── */
  function renderRoutines(d) {
    var done = d.routines.filter(function (r) { return r.state === "done"; }).length;
    var pct = d.routines.length ? Math.round((done / d.routines.length) * 100) : 0;
    $("#prog").innerHTML =
      '<div class="prog-h"><span>오늘 루틴 진행</span><b>' + done + " / " + d.routines.length + " 완료</b></div>" +
      '<div class="bar"><i style="width:0%"></i></div>';
    requestAnimationFrame(function () {
      var bar = $("#prog .bar i");
      if (bar) bar.style.width = pct + "%";
    });

    $("#routines").innerHTML = d.routines.map(function (r) {
      var st = r.state === "done" ? "done" : (r.state === "next" ? "next" : "");
      return '<div class="tl-item ' + st + '">' +
        '<div class="tl-time">' + esc(r.time) + "</div>" +
        '<div class="tl-rail"><span class="tl-dot">' + svg("check") + "</span></div>" +
        '<div class="tl-body">' +
          "<h3>" + esc(r.title) + "</h3>" +
          "<p>" + esc(r.detail) + "</p>" +
          (r.note ? '<span class="tl-note ' + (r.note_tone || "") + '">' + esc(r.note) + "</span>" : "") +
        "</div>" +
      "</div>";
    }).join("");
    $("#routineCount").textContent = d.routines.length;
    $("#todayLabel").textContent = d.today_label || "";

    $("#upcoming").innerHTML = (d.upcoming || []).map(function (u) {
      return '<div class="next-card">' +
        '<span class="when">' + svg("clock") + esc(u.day) + " " + esc(u.time) + "</span>" +
        "<h3>" + esc(u.title) + "</h3>" +
        "<p>" + esc(u.detail) + "</p>" +
      "</div>";
    }).join("");
  }

  /* ── 체크 ───────────────────────────────── */
  var CK_ICON = {
    wait: '<path d="M12 7.5v5.2"/><path d="M12 16.4h.01"/>',
    plan: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4.2l2.8 1.8"/>',
    info: '<path d="M12 11v5"/><path d="M12 7.6h.01"/>',
    done: '<path d="M5 12.5 10 17.5 19 7.5"/>'
  };

  function renderChecks(d) {
    $("#checks").innerHTML = (d.checks || []).map(function (c) {
      var tone = c.tone || "info";
      return '<div class="ck">' +
        '<span class="ck-ico ' + tone + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + (CK_ICON[tone] || CK_ICON.info) + "</svg></span>" +
        '<div class="ck-body">' +
          '<span class="ck-tag ' + tone + '">' + esc(c.tag) + "</span>" +
          "<h3>" + esc(c.title) + "</h3>" +
          "<p>" + esc(c.detail) + "</p>" +
        "</div>" +
      "</div>";
    }).join("");
    $("#checkCount").textContent = (d.checks || []).length;
  }

  /* ── 전체 렌더 ──────────────────────────── */
  function render(d) {
    DATA = d;
    $("#liveDate").textContent = d.site && d.site.live_date ? d.site.live_date : "";
    $("#bubble").textContent = d.bubble || "";
    $("#updatedAt").textContent = "업데이트 " + (d.updated_label || "");
    $("#footUpdated").textContent = d.updated_label || "";
    renderSummary(d);
    renderChannels(d);
    renderRoutines(d);
    renderChecks(d);
    var err = $(".err");
    if (err) err.remove();
  }

  function skeletons() {
    $("#summary").innerHTML = '<div class="sk sk-metric"></div><div class="sk sk-metric"></div>' +
      '<div class="sk sk-metric"></div><div class="sk sk-metric"></div>';
    $("#channels").innerHTML = '<div class="sk sk-card"></div><div class="sk sk-card"></div><div class="sk sk-card"></div>';
  }

  function showError(msg) {
    var host = $("#panel-home");
    var el = host.querySelector(".err");
    if (!el) {
      el = document.createElement("div");
      el.className = "err";
      host.insertBefore(el, host.firstChild);
    }
    el.innerHTML = "<span>" + esc(msg || "최신 정보를 불러오지 못했어요.") + '</span><button type="button">다시 시도</button>';
    el.querySelector("button").addEventListener("click", function () { load(); });
  }

  /* ── 데이터 ─────────────────────────────── */
  function load() {
    var btn = $("#refreshBtn");
    btn.classList.add("spin");
    $("#bubble").textContent = "현황을 새로 불러오는 중…";
    if (!DATA) skeletons();

    fetch("./status.json?t=" + Date.now(), { cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (d) {
        render(d);
      })
      .catch(function (e) {
        if (!DATA) {
          $("#bubble").textContent = "현황을 불러오지 못했어요.";
          $("#summary").innerHTML = "";
          $("#channels").innerHTML = "";
        }
        showError("최신 정보를 불러오지 못했어요 · 다시 시도해 주세요.");
        console.warn("[dori-office] status.json", e);
      })
      .then(function () {
        setTimeout(function () { btn.classList.remove("spin"); }, 520);
      });
  }

  /* ── 탭 ─────────────────────────────────── */
  function setTab(name, opts) {
    opts = opts || {};
    if (TABS.indexOf(name) === -1) name = "home";
    Array.prototype.forEach.call(document.querySelectorAll(".tab"), function (t) {
      var on = t.dataset.target === name;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
    });
    Array.prototype.forEach.call(document.querySelectorAll(".panel"), function (p) {
      p.hidden = p.id !== "panel-" + name;
    });
    var p = $("#panel-" + name);
    if (p) {
      p.style.animation = "none";
      void p.offsetWidth;
      p.style.animation = "";
    }
    if (opts.scroll !== false) window.scrollTo({ top: 0, behavior: "smooth" });
    if (!opts.silent && window.history.replaceState) {
      history.replaceState(null, "", name === "home" ? location.pathname + location.search : "#" + name);
    }
  }

  function initTabs() {
    var tabs = Array.prototype.slice.call(document.querySelectorAll(".tab"));
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { setTab(t.dataset.target); });
      t.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        var n = tabs[(i + d + tabs.length) % tabs.length];
        n.focus();
        setTab(n.dataset.target);
      });
    });
    var h = (location.hash || "").replace("#", "");
    setTab(TABS.indexOf(h) > -1 ? h : "home", { silent: true, scroll: false });
    window.addEventListener("hashchange", function () {
      var k = (location.hash || "").replace("#", "");
      if ("#" + k !== location.hash) return;
      setTab(k, { silent: true });
    });
  }

  /* ── 시작 ───────────────────────────────── */
  document.addEventListener("DOMContentLoaded", function () {
    initTabs();
    load();
    $("#refreshBtn").addEventListener("click", load);

    if ("serviceWorker" in navigator) {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("./sw.js").catch(function () { /* 오프라인 캐시는 없어도 동작 */ });
      });
    }
  });
})();
