/* Student Case Dashboard — static renderer.
   Reads window.DASHBOARD_DATA (single student object, an array, or {students:[...]}).
   Use "Load data" to pick a local JSON exported by tools/xlsx_to_json.py. */
(function () {
  "use strict";

  var MONTHS = ["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec 2027"];
  var layoutObserver = null;
  var layoutTimer = null;

  function $(id) { return document.getElementById(id); }
  function tr(s) { return window.i18nT ? window.i18nT(s) : s; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function parseMilestoneDate(s, now) {
    var str = String(s || "");
    var abbr = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var mi = -1;
    var m = str.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/);
    if (!m) return null;
    mi = abbr.indexOf(m[1]);
    var y = str.match(/\b(20\d{2})\b/);
    var year = y ? Number(y[1]) : now.getFullYear();
    var d = str.match(new RegExp(m[1] + "[^0-9]{0,4}(\\d{1,2})(?!\\d)"));
    var day = d ? Number(d[1]) : 1;
    var dt = new Date(year, mi, day);
    if (!y && dt < now) dt = new Date(year + 1, mi, day);
    return dt;
  }

  function milestoneIsDone(m) {
    return !!(m && (String(m.status || "").toLowerCase() === "completed" || (!m.status && m.completed_on)));
  }

  function formatCompletedDate(s) {
    var iso = String(s || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!iso) return String(s || "");
    var mon = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var d = new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    if (isNaN(d.getTime())) return String(s || "");
    return mon[d.getMonth()] + " " + d.getDate() + ", " + d.getFullYear();
  }

  function nextMilestone(ms) {
    var now = new Date();
    now.setHours(0, 0, 0, 0);
    var best = null, bestDate = null;
    var pending = (ms || []).filter(function (m) { return !milestoneIsDone(m); });
    pending.forEach(function (m) {
      var d = parseMilestoneDate(m.date, now);
      if (!d) return;
      if (d < now) return;
      if (!bestDate || d < bestDate) { bestDate = d; best = m; }
    });
    if (!best && pending.length) {
      var last = pending[pending.length - 1];
      return { date: last.date, label: last.label, dateObj: parseMilestoneDate(last.date, now) };
    }
    if (!best) return null;
    return { date: best.date, label: best.label, dateObj: bestDate };
  }

  function render(data) {
    var p = data.profile || {};
    $("student-name").textContent = (p.name || "—") + (p.name_zh ? " " + p.name_zh : "");
    $("student-subline").textContent = [p.grade, p.school, p.major, p.season, p.degree, p.manager ? "Case manager: " + p.manager : ""]
      .filter(Boolean).join(" · ");
    $("next-deadline").textContent = p.next_deadline || "—";
    $("days-out").textContent = p.days_out || "—";
    if ($("tracks-active")) $("tracks-active").textContent = (data.tracks || []).length;
    var nm = nextMilestone(data.milestones || []);
    if ($("next-milestone")) $("next-milestone").textContent = nm ? nm.date : "—";
    if ($("next-milestone-label")) $("next-milestone-label").textContent = nm ? nm.label : "";

    renderKpis(data.kpis || []);
    renderTracks(data.tracks || []);
    renderMilestones(data.milestones || []);
    renderPastMilestones(data);
    renderRisks(data.risks || [], data);
    renderActions(data.actions || []);
    renderGantt(data.plan || [], data.blackouts || [], Array.isArray(data.ganttActs) ? data.ganttActs : null);
    renderWeeks(data.weekly || [], p);
    renderSummer(data);

    $("foot-left").textContent = "Prepared by the case-management team" +
      (p.report_date ? " · data as of " + p.report_date : "");
    document.title = (p.name ? p.name + " · " : "") + "Student Case Dashboard";
    applyDashboardLayout();
  }

  function renderKpis(kpis) {
    $("kpis").innerHTML = kpis.map(function (k) {
      var pct = Math.max(0, Math.min(1, Number(k.progress) || 0));
      return '<div class="kpi" style="border-left-color: var(--' + esc(k.color || "blue") + ')">' +
        '<div class="k-label">' + esc(k.label) + '</div>' +
        '<div class="k-value">' + esc(k.value) + '<span class="k-sub">' + esc(k.sub) + '</span></div>' +
        '<div class="bar"><div class="bar-fill ' + esc(k.color || "blue") + '" style="width:' + (pct * 100).toFixed(0) + '%"></div></div>' +
        '</div>';
    }).join("");
  }

  function renderTracks(tracks) {
    $("tracks").innerHTML = tracks.map(function (t) {
      var pct = Math.max(0, Math.min(1, Number(t.progress) || 0));
      return '<div class="track">' +
        '<div class="track-head">' +
        '<div><span class="track-name">' + esc(t.name) + '</span> <span class="track-detail">' + esc(t.detail) + '</span></div>' +
        (t.next ? '<span class="pill ' + esc(t.color || "blue") + '">' + esc(t.next) + '</span>' : "") +
        '</div>' +
        '<div class="track-bar-row"><div class="bar"><div class="bar-fill ' + esc(t.color || "blue") +
        '" style="width:' + (pct * 100).toFixed(0) + '%"></div></div><span class="pct">' + (pct * 100).toFixed(0) + '%</span></div>' +
        (t.latest ? '<div class="track-latest">' + esc(t.latest) + '</div>' : "") +
        '</div>';
    }).join("");
  }

  function renderMilestones(ms) {
    var pending = (ms || []).filter(function (m) { return !milestoneIsDone(m); });
    $("milestones").innerHTML = pending.length ? pending.map(function (m) {
      return '<li><span class="dot ' + esc(m.color || "amber") + '"></span><span><span class="m-date">' +
        esc(m.date) + '</span> ' + esc(m.label) + '</span></li>';
    }).join("") : '<li>No upcoming key dates.</li>';
  }

  function renderPastMilestones(data) {
    var mode = window.AUTH_MODE || "";
    var old = $("past-milestones-card");
    if (mode === "admin") { if (old) old.remove(); return; }
    var main = document.querySelector("main.page");
    if (!main) return;
    var list = (data.milestones || []).map(function (m, i) { return { m: m, i: i }; }).filter(function (x) { return milestoneIsDone(x.m); });
    list.sort(function (a, b) {
      var da = String(a.m.completed_on || ""), db = String(b.m.completed_on || "");
      if (da !== db) return da < db ? 1 : -1;
      return a.i - b.i;
    });
    var card = old;
    if (!card) {
      card = document.createElement("section");
      card.className = "card";
      card.id = "past-milestones-card";
      main.appendChild(card);
    }
    var h = '<div class="card-head"><h2>Past milestones</h2><span class="legend-note">completed milestones · your record</span></div>';
    if (!list.length) {
      h += '<div class="hours-total">No completed milestones yet.</div>';
    } else {
      h += '<ul class="milestones past-milestones">' + list.map(function (x) {
        var m = x.m;
        return '<li><span class="dot green"></span><span><span class="m-date">' + esc(m.date || "") + '</span> ' + esc(m.label || "") +
          '<span class="pm-completed">Completed on <span>' + esc(formatCompletedDate(m.completed_on || "")) + '</span></span></span></li>';
      }).join("") + '</ul>';
    }
    card.innerHTML = h;
  }

  function riskNum(v) { return Math.round((Number(v) || 0) * 10) / 10; }

  /* Auto risk rules. All thresholds can be overridden in data.riskRules (admin: Risk rules card). */
  function riskSettings(data) {
    var r = (data && data.riskRules) || {};
    return {
      hoursMin: Number(r.hoursMin) || 85,
      activityMin: Number(r.activityMin) || 60,
      heavyMultiple: Number(r.heavyMultiple) || 1.25,
      shortfallMultiple: Number(r.shortfallMultiple) || 1.2,
      deadlineDays: Number(r.deadlineDays) || 21,
      actionDays: Number(r.actionDays) || 14,
      reflectionMissing: Number(r.reflectionMissing) || 2,
      gpaDrop: (r.gpaDrop != null && r.gpaDrop !== "") ? Number(r.gpaDrop) : 0.10,
      lookaheadDays: Number(r.lookaheadDays) || 21,
      milestoneMax: Number(r.milestoneMax) || 2
    };
  }

  function shortText(s, n) {
    s = String(s == null ? "" : s).trim();
    return s.length > n ? s.slice(0, n - 1) + "…" : s;
  }

  /* Auto risk rules. All thresholds can be overridden in data.riskRules (admin: Risk rules card). */
  function buildAutoRisks(data) {
    var out = [];
    var rl = riskSettings(data);
    var weekLog = data.weekLog || [];
    if (!weekLog.length) return null;
    var today = new Date(); today.setHours(0, 0, 0, 0);
    function dayDiff(str) {
      var d = parseMilestoneDate(str, today);
      if (!d) return null;
      return Math.round((d.getTime() - today.getTime()) / 86400000);
    }
    var refWeek = 0;
    weekLog.forEach(function (w) { if (w.logged > 0) refWeek = w.week; });

    if (refWeek > 0) {
      /* R1 — hours coverage over weeks that have been started */
      var sumL = 0, sumT = 0, nW = 0;
      weekLog.forEach(function (w) {
        if (w.week <= refWeek && w.logged > 0) { sumL += w.logged; sumT += w.target; nW += 1; }
      });
      if (sumT > 0) {
        var hp = sumL / sumT * 100;
        if (hp < rl.hoursMin) {
          out.push({
            level: hp < 65 ? "high" : "medium",
            title: "Hours coverage — " + Math.round(hp) + "%",
            detail: "Logged " + riskNum(sumL) + " of " + riskNum(sumT) + " h in the " + nW + " week" + (nW === 1 ? "" : "s") + " started so far.",
            formula: "Σ logged ÷ Σ planned = " + riskNum(sumL) + " ÷ " + riskNum(sumT) + " = " + Math.round(hp) + "% < " + rl.hoursMin + "%"
          });
        }
      }
      /* R2 — each active activity's pace (logged ÷ planned through refWeek) */
      (data.ganttActs || []).forEach(function (a) {
        if (a.status !== "active") return;
        var planned = 0, logged = 0;
        for (var w = 1; w <= refWeek; w++) {
          planned += Number(a.targets && a.targets[w - 1]) || 0;
          var lv = a.logged ? a.logged[w - 1] : null;
          if (lv) logged += Number(lv) || 0;
        }
        if (planned < 2) return;
        var ap = logged / planned * 100;
        if (ap < rl.activityMin) {
          out.push({
            level: ap < 25 ? "high" : "medium",
            title: a.name + " — " + (logged > 0 ? Math.round(ap) + "% of planned hours" : "no hours logged yet"),
            detail: "Logged " + riskNum(logged) + " of " + riskNum(planned) + " h planned through week " + refWeek + ".",
            formula: "logged ÷ planned = " + riskNum(logged) + " ÷ " + riskNum(planned) + " = " + Math.round(ap) + "% < " + rl.activityMin + "%"
          });
        }
      });
      /* R3 — projected shortfall: needed weekly rate to catch up vs the remaining plan's own rate */
      (data.ganttActs || []).forEach(function (a) {
        if (a.status !== "active") return;
        var ptd = 0, ltd = 0, prem = 0, wl = 0;
        for (var w = 1; w <= 53; w++) {
          var tt = Number(a.targets && a.targets[w - 1]) || 0;
          var lv = a.logged ? a.logged[w - 1] : null;
          if (w <= refWeek) { ptd += tt; if (lv) ltd += Number(lv) || 0; }
          else if (tt > 0) { prem += tt; wl += 1; }
        }
        var shortfall = ptd - ltd;
        if (shortfall <= 0 || wl <= 0) return;
        var base = prem / wl;
        if (base <= 0) return;
        var need = (prem + shortfall) / wl;
        if (need > base * rl.shortfallMultiple) {
          out.push({
            level: (need / base) > 1.5 ? "high" : "medium",
            title: a.name + " — projected to fall short",
            detail: "Behind by " + riskNum(shortfall) + " h. Catching up needs " + riskNum(need) + " h/wk over the " + wl + " weeks left (plan " + riskNum(base) + " h/wk).",
            formula: "(planned remaining + shortfall) ÷ weeks left = (" + riskNum(prem) + " + " + riskNum(shortfall) + ") ÷ " + wl + " = " + riskNum(need) + " > " + riskNum(base) + " × " + rl.shortfallMultiple
          });
        }
      });
    }

    /* R4 — heavy week: a week target above the median by the multiple */
    var tv = weekLog.filter(function (w) { return w.target > 0; }).map(function (w) { return w.target; }).sort(function (a, b) { return a - b; });
    if (tv.length) {
      var med = tv.length % 2 ? tv[(tv.length - 1) / 2] : (tv[tv.length / 2 - 1] + tv[tv.length / 2]) / 2;
      var cut = med * rl.heavyMultiple;
      var heavy = weekLog.filter(function (w) { return w.target > cut; }).sort(function (a, b) { return b.target - a.target; })[0];
      if (heavy) {
        out.push({
          level: "medium",
          title: "Heavy week — Week " + heavy.week + " (" + riskNum(heavy.target) + " h)",
          detail: "Week " + heavy.week + " is the heaviest target: " + riskNum(heavy.target) + " h against a median of " + riskNum(med) + " h/week.",
          formula: "target ÷ median = " + riskNum(heavy.target) + " ÷ " + riskNum(med) + " = " + (heavy.target / med).toFixed(2) + "× > " + rl.heavyMultiple + "×"
        });
      }
    }

    /* R5 — milestones inside the look-ahead window (nearest few) */
    var soon = [];
    (data.milestones || []).forEach(function (m) {
      var d = parseMilestoneDate(m.date, today);
      if (!d) return;
      var days = Math.round((d.getTime() - today.getTime()) / 86400000);
      if (days >= 0 && days <= rl.lookaheadDays) soon.push({ m: m, d: d, days: days });
    });
    soon.sort(function (a, b) { return a.d - b.d; });
    soon.slice(0, rl.milestoneMax).forEach(function (x) {
      var lab = shortText(x.m.label || "", 74);
      out.push({
        level: x.days <= 7 ? "medium" : "info",
        title: "Coming up — " + (x.m.date || "") + (x.days === 0 ? " (today)" : " (in " + x.days + " day" + (x.days === 1 ? "" : "s") + ")"),
        detail: lab,
        formula: "days until = " + x.days + " ≤ " + rl.lookaheadDays + " days"
      });
    });

    /* R6 — next deadline from the profile */
    var nd = dayDiff((data.profile || {}).next_deadline || "");
    if (nd !== null) {
      if (nd < 0) {
        out.push({ level: "high", title: "Next deadline has passed — " + data.profile.next_deadline, detail: "The deadline on the plan is in the past — confirm or update it.", formula: "days until = " + nd + " < 0" });
      } else if (nd <= rl.deadlineDays) {
        out.push({ level: nd <= 7 ? "high" : "info", title: "Next deadline — " + data.profile.next_deadline + " (in " + nd + " day" + (nd === 1 ? "" : "s") + ")", detail: "The nearest deadline on the plan.", formula: "days until = " + nd + " ≤ " + rl.deadlineDays + " days" });
      }
    }

    /* R7 — actions: overdue, and ones due soon */
    var od = [], actSoon = [];
    (data.actions || []).forEach(function (a) {
      var st = String(a.status || "").toLowerCase();
      if (st.indexOf("done") >= 0 || st.indexOf("complete") >= 0) return;
      var da = dayDiff(a.due || "");
      if (da === null) return;
      if (da < 0) od.push({ a: a, da: da });
      else if (da <= rl.actionDays) actSoon.push({ a: a, da: da });
    });
    od.slice(0, 3).forEach(function (x) {
      out.push({
        level: "high",
        title: "Overdue action — " + shortText(x.a.action, 54),
        detail: "Due " + x.a.due + " (" + Math.abs(x.da) + " day" + (Math.abs(x.da) === 1 ? "" : "s") + " overdue) · " + (x.a.owner || "") + " · " + (x.a.status || ""),
        formula: "due date < today AND status ≠ Done"
      });
    });
    if (actSoon.length) {
      actSoon.sort(function (a, b) { return a.da - b.da; });
      out.push({
        level: actSoon[0].da <= 3 ? "medium" : "info",
        title: actSoon.length + " action" + (actSoon.length === 1 ? "" : "s") + " due within " + rl.actionDays + " days",
        detail: actSoon.slice(0, 4).map(function (x) { return shortText(x.a.action, 46) + " — " + x.a.due + " (" + x.da + "d)"; }).join(" · "),
        formula: "due − today = " + actSoon[0].da + "…" + actSoon[actSoon.length - 1].da + " days ≤ " + rl.actionDays + " days AND status ≠ Done"
      });
    }

    /* R8 — missing reflection / evidence for weeks with logged hours */
    if (refWeek > 0 && data.weeklyNotes) {
      var byWeek = {};
      (data.weeklyNotes || []).forEach(function (n) { byWeek[Number(n.week)] = n; });
      var missing = 0, missWeeks = [];
      weekLog.forEach(function (w) {
        if (w.week <= refWeek && w.logged > 0) {
          var n = byWeek[w.week];
          var has = n && ((String(n.note || "").trim().length > 0) || (String(n.evidence || "").trim().length > 0));
          if (!has) { missing += 1; missWeeks.push(w.week); }
        }
      });
      if (missing >= rl.reflectionMissing) {
        out.push({
          level: missing >= 3 ? "medium" : "info",
          title: "Reflection / evidence missing — " + missing + " week" + (missing === 1 ? "" : "s"),
          detail: "Hours are logged for week" + (missWeeks.length > 1 ? "s " : " ") + missWeeks.join(", ") + " but there is no note or evidence.",
          formula: "weeks with logged hours & no note/evidence = " + missing + " ≥ " + rl.reflectionMissing
        });
      }
    }

    /* R9 — score card below its numeric target */
    (data.kpis || []).forEach(function (kp) {
      if (!kp || kp.target === undefined || kp.target === null || kp.target === "") return;
      var v = parseFloat(String(kp.value == null ? "" : kp.value).replace(/[^\d.]/g, ""));
      var t = Number(kp.target);
      if (!isFinite(v) || !isFinite(t) || t <= 0) return;
      if (v < t) {
        var ratio = v / t;
        out.push({
          level: ratio < 0.7 ? "high" : "medium",
          title: (kp.label || "Score") + " — " + kp.value + " vs target " + kp.target,
          detail: "Gap " + riskNum(t - v) + " (" + Math.round((1 - ratio) * 100) + "% below target).",
          formula: "value ÷ target = " + v + " ÷ " + t + " = " + Math.round(ratio * 100) + "% < 100%"
        });
      }
    });

    /* R10 — GPA trend: latest term below the previous term */
    if (data.gpaTrend && data.gpaTrend.latest && data.gpaTrend.prev) {
      var gd = data.gpaTrend.latest.gpa - data.gpaTrend.prev.gpa;
      if (gd <= -rl.gpaDrop) {
        out.push({
          level: gd <= -2 * rl.gpaDrop ? "high" : "medium",
          title: "GPA slipped — " + data.gpaTrend.prev.term + " " + data.gpaTrend.prev.gpa.toFixed(2) + " → " + data.gpaTrend.latest.term + " " + data.gpaTrend.latest.gpa.toFixed(2),
          detail: "Latest term is " + Math.abs(gd).toFixed(2) + " below the previous term.",
          formula: "latest − previous = " + data.gpaTrend.latest.gpa.toFixed(2) + " − " + data.gpaTrend.prev.gpa.toFixed(2) + " = " + gd.toFixed(2) + " ≤ −" + rl.gpaDrop
        });
      }
    }

    var order = { high: 0, medium: 1, info: 2 };
    out.sort(function (a, b) { return (order[a.level] == null ? 9 : order[a.level]) - (order[b.level] == null ? 9 : order[b.level]); });
    return out;
  }

  function renderRisks(risks, data) {
    var box = $("risks");
    if (!box) return;
    var card = box.closest ? box.closest(".card") : null;
    if (card) card.classList.add("risk-band");
    var auto = buildAutoRisks(data || {});
    var rl = riskSettings(data || {});
    if (auto === null) auto = [];
    var h = '<div class="rf-list">';
    if (!auto.length) h += '<div class="rf-empty">No auto risk flags triggered — hours coverage, activity pace, shortfall, heavy weeks, reflections, scores, GPA and milestones are all clear.</div>';
    auto.forEach(function (f) {
      h += '<div class="rf rf-' + esc(f.level) + '">' +
        '<div class="rf-top"><span class="rf-badge">' + esc(f.level) + '</span><span class="rf-title">' + esc(f.title) + '</span></div>' +
        '<div class="rf-detail">' + esc(f.detail) + '</div>' +
        '<div class="rf-formula"><b>formula</b>' + esc(f.formula) + '</div>' +
        '</div>';
    });
    h += '</div>';
    if ((risks || []).length) {
      h += '<div class="rf-notes"><div class="rf-notes-title">Advisor notes · from the plan</div>' + risks.map(function (r) {
        return '<div class="rf-note"><span class="rf-note-lvl">' + esc(r.level || "") + '</span>' + esc(r.flag) + '</div>';
      }).join("") + '</div>';
    }
    h += '<div class="rf-ruleline">Auto rules — hours coverage &lt; ' + rl.hoursMin + '% · activity pace &lt; ' + rl.activityMin + '% · projected shortfall &gt; ' + rl.shortfallMultiple + '× rate · heavy week &gt; ' + rl.heavyMultiple + '× median · reflections missing ≥ ' + rl.reflectionMissing + ' · score below target · GPA drop ≥ ' + rl.gpaDrop + ' · milestones ≤ ' + rl.lookaheadDays + ' days (nearest ' + rl.milestoneMax + ') · deadline ≤ ' + rl.deadlineDays + ' days · actions due ≤ ' + rl.actionDays + ' days. Thresholds are editable in <b>Risk rules</b> on the admin page.</div>';
    box.innerHTML = h;
  }

  function renderActions(actions) {
    $("actions").innerHTML = actions.map(function (a) {
      var st = (a.status || "").toLowerCase();
      var cls = st.indexOf("progress") >= 0 ? "in-progress" : st.indexOf("done") >= 0 || st.indexOf("complete") >= 0 ? "done" : "not-started";
      return '<tr><td>' + esc(a.action) + '</td><td>' + esc(a.owner) + '</td><td>' + esc(a.due) + '</td>' +
        '<td><span class="status ' + cls + '">' + esc(a.status) + '</span></td></tr>';
    }).join("");
  }

  function monthIndex(label) {
    var full = String(label || "").trim();
    if (/^Dec\s*2027$/i.test(full)) return 12;
    var s = full.slice(0, 3);
    var i = MONTHS.map(function (m) { return m.toLowerCase(); }).indexOf(s.toLowerCase());
    return i;
  }

  function ganttWeekStart(w) { return new Date(2026, 11, 28 + (w - 1) * 7); }

  function renderGantt(plan, blackouts, acts) {
    if (acts) { renderActivityGantt(acts, blackouts || []); return; }
    // visible months: from the earliest plan or blackout month to the latest
    var lo = -1, hi = -1;
    (plan || []).forEach(function (row) {
      var s = monthIndex(row.start), e = monthIndex(row.end);
      if (s >= 0 && (lo < 0 || s < lo)) lo = s;
      if (e >= 0 && e > hi) hi = e;
    });
    (blackouts || []).forEach(function (b) {
      var i = monthIndex(b.month);
      if (i >= 0) { if (lo < 0 || i < lo) lo = i; if (i > hi) hi = i; }
    });
    if (lo < 0) lo = 0;
    if (hi < lo) hi = lo;
    var months = MONTHS.slice(lo, hi + 1);
    var n = months.length;

    var head = '<div class="gantt-grid">' +
      '<div class="gantt-head-row"><div></div><div class="gantt-months" style="display:grid;grid-template-columns:repeat(' + n + ',1fr)">' +
      months.map(function (m) { return "<div>" + m + "</div>"; }).join("") + '</div><div></div></div>';

    var bandsHtml = function (withLabels) {
      var out = "";
      (blackouts || []).forEach(function (b) {
        var i = monthIndex(b.month);
        if (i < lo || i > hi) return;
        var left = (i - lo) / n * 100;
        out += '<div class="band" style="left:' + left + '%;width:' + (100 / n) + '%">' +
          (withLabels ? '<div class="band-label">' + esc(b.label) + '</div>' : "") + '</div>';
      });
      return out;
    };

    var rows = (plan || []).map(function (row, idx) {
      var s = monthIndex(row.start), e = monthIndex(row.end);
      if (s < 0) s = lo;
      if (e < 0) e = s;
      if (e < s) e = s;
      s = Math.max(s, lo); e = Math.min(e, hi);
      var left = (s - lo) / n * 100, width = (e - s + 1) / n * 100;
      return '<div class="gantt-track"><b>' + esc(row.track) + '</b><span>' + esc(row.focus || "") + '</span></div>' +
        '<div class="gantt-lane">' + bandsHtml(idx === 0) +
        '<div class="gantt-bar" style="left:' + left + '%;width:' + width + '%;background:var(--' + esc(row.color || "blue") + ')"></div></div>' +
        '<div class="gantt-hours">' + (row.hours && row.hours !== "—" ? esc(row.hours) + '<small>h / wk</small>' : '') + '</div>';
    }).join("");

    $("gantt").innerHTML = head + rows + "</div>";
  }

  /* Activities-driven Gantt: Dec 2026 - Dec 2027, bars = weeks with a target,
     per-week target strip, completed greyed, exam bands, now line. */
  function renderActivityGantt(allActs, blackouts) {
    var GM = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var T0 = new Date(2026, 11, 1).getTime();
    var T1 = new Date(2028, 0, 1).getTime();
    var TOTAL = T1 - T0;
    var months = [];
    for (var yy = 2026, mm = 11; ; mm = (mm + 1) % 12) {
      if (mm === 0) yy += 1;
      months.push({ y: yy, m: mm });
      if (yy === 2027 && mm === 11) break;
    }
    var n = months.length;
    var mlabel = function (mo, i) {
      if (i === 0) return "Dec '26";
      if (i === n - 1) return "Dec '27";
      return GM[mo.m];
    };
    var head = '<div class="gantt-grid">' +
      '<div class="gantt-head-row"><div></div><div class="gantt-months" style="display:grid;grid-template-columns:repeat(' + n + ',1fr)">' +
      months.map(function (mo, i) { return "<div>" + mlabel(mo, i) + "</div>"; }).join("") + '</div><div></div></div>';
    var monthPos = function (label) {
      var t = String(label || "").trim().slice(0, 3).toLowerCase();
      for (var i = 0; i < n; i++) if (GM[months[i].m].toLowerCase() === t) return i;
      return -1;
    };
    var bandsHtml = function (withLabels) {
      var out = "";
      blackouts.forEach(function (b) {
        var i = monthPos(b.month);
        if (i < 0) return;
        out += '<div class="band" style="left:' + (i / n * 100) + '%;width:' + (100 / n) + '%">' +
          (withLabels ? '<div class="band-label">' + esc(b.label) + '</div>' : "") + '</div>';
      });
      return out;
    };
    var now = Date.now();
    var nowPct = (now >= T0 && now <= T1) ? ((now - T0) / TOTAL * 100) : null;
    var acts = (allActs || []).filter(function (a) { return a.status !== "pending"; });
    var rowsHtml = "";
    var idx = 0;
    acts.forEach(function (a) {
      var tg = a.targets || [];
      var firstW = 0, lastW = 0, mn = null, mx = null;
      for (var w = 1; w <= 53; w++) {
        var v = Number(tg[w - 1]) || 0;
        if (v > 0) {
          if (!firstW) firstW = w;
          lastW = w;
          if (mn === null || v < mn) mn = v;
          if (mx === null || v > mx) mx = v;
        }
      }
      if (!firstW) return;
      var sDate = ganttWeekStart(firstW);
      var eDate = new Date(ganttWeekStart(lastW).getTime() + 7 * 86400000);
      var left = (sDate.getTime() - T0) / TOTAL * 100;
      var width = (eDate.getTime() - sDate.getTime()) / TOTAL * 100;
      var done = a.status === "completed";
      var col = done ? "#b9c2ce" : ("var(--" + esc(a.color || "blue") + ")");
      var desc = String(a.description || a.category || "").trim();
      if (desc.length > 72) desc = desc.slice(0, 70) + "…";
      var strip = '<div class="gantt-strip">';
      for (var w2 = 1; w2 <= 53; w2++) {
        var tv = Number(tg[w2 - 1]) || 0;
        if (!tv) continue;
        var x0 = (ganttWeekStart(w2).getTime() - T0) / TOTAL * 100;
        var wpc = 7 * 86400000 / TOTAL * 100;
        var h = 2 + (tv / mx) * 6;
        strip += '<i style="left:' + x0 + '%;width:' + wpc + '%;height:' + h.toFixed(1) + 'px;background:' + col + '"></i>';
      }
      strip += '</div>';
      var hoursLabel = (mn === mx ? String(mn) : mn + "→" + mx) + '<small>h / wk</small>';
      var nowLine = nowPct === null ? "" : '<div class="gantt-now" style="left:' + nowPct + '%;">' + (idx === 0 ? '<b>now</b>' : '') + '</div>';
      rowsHtml += '<div class="gantt-row"><div class="gantt-track"><b' + (done ? ' class="is-done"' : '') + '>' +
        esc(a.name) + (done ? ' ✓' : '') + '</b><span>' + esc(desc) + '</span></div>' +
        '<div class="gantt-lane">' + bandsHtml(idx === 0) +
        '<div class="gantt-bar' + (done ? ' is-done' : '') + '" style="left:' + left + '%;width:' + width + '%;background:' + col + '"></div>' +
        strip + nowLine + '</div>' +
        '<div class="gantt-hours">' + (done ? '' : '') + hoursLabel + '</div></div>';
      idx += 1;
    });
    if (!idx) {
      rowsHtml = '<div class="gantt-row"><div class="gantt-track"><b>No scheduled activities yet</b>' +
        '<span>Add an activity with a weekly target in Activities.</span></div><div class="gantt-lane"></div><div class="gantt-hours"></div></div>';
    }
    $("gantt").innerHTML = head + rowsHtml + "</div>";
  }

  function renderWeeks(weekly, p) {
    if (!weekly.length) {
      $("hours-big").textContent = "0";
      $("hours-sub").textContent = "not started yet";
      $("week-chart").innerHTML = "";
      $("hours-bar").style.width = "0%";
      return;
    }
    var target = Number(p.hours_target) || Number(weekly[weekly.length - 1].target) || 12;

    // bars: last 8 weeks
    var bars = weekly.slice(-8);
    var maxV = Math.max.apply(null, bars.map(function (w) {
      return Math.max(Number(w.hours) || 0, Number(w.target) || target);
    }).concat([target, 1]));
    var cols = bars.map(function (w) {
      var h = Number(w.hours);
      var t = Number(w.target) || target;
      var has = w.hours !== null && w.hours !== undefined && w.hours !== "";
      var pct = has ? Math.max(2, Math.round((h / maxV) * 100)) : 0;
      var cls = !has ? "empty" : (h >= t ? "ok" : "short");
      return '<div class="week-col"><div class="week-bar ' + cls + '" style="height:' + pct + '%" title="' +
        esc(w.week_of) + ": " + (has ? h + " h · target " + t + " h" : "no data") + '"></div></div>';
    }).join("");
    var targetPct = Math.round((target / maxV) * 100);
    $("week-chart").innerHTML = cols + '<div class="week-target" style="bottom:' + targetPct + '%"></div>';
    $("week-title").textContent = "Last " + bars.length + " weeks · target " + target + " h";

    var labels = document.createElement("div");
    labels.className = "week-labels";
    labels.innerHTML = bars.map(function (w) {
      return "<div>" + esc(w.week_of || "") + "</div>";
    }).join("");
    // insert labels after the chart
    var chart = $("week-chart");
    if (chart.nextElementSibling && chart.nextElementSibling.className === "week-labels") {
      chart.nextElementSibling.remove();
    }
    chart.parentNode.insertBefore(labels, chart.nextSibling);

    // "hours logged this month": the latest month present in weekly
    var last = bars[bars.length - 1];
    var month = String(last.week_of || "").trim().slice(0, 3);
    var inMonth = weekly.filter(function (w) { return String(w.week_of || "").trim().slice(0, 3) === month; });
    var sum = 0;
    inMonth.forEach(function (w) { sum += Number(w.hours) || 0; });
    var weeksN = inMonth.length;
    var exp = Math.round(weeksN * target);
    $("hours-title").textContent = "Hours logged in " + month;
    $("hours-big").textContent = sum;
    $("hours-sub").textContent = "of " + exp + " · " + weeksN + " week" + (weeksN === 1 ? "" : "s") + " logged";
    $("hours-bar").style.width = (exp ? Math.min(100, sum / exp * 100) : 0).toFixed(0) + "%";

    $("week-meta").innerHTML =
      '<span class="dot-note"><i style="background:var(--green)"></i>green = met target</span>' +
      '<span class="dot-note"><i style="background:var(--amber)"></i>amber = short</span>' +
      '<span class="dot-note"><i style="background:#d7dde6"></i>gray = no data</span>';
  }


  function renderSummer(data) {
    var card = $("summer-card");
    if (!card) return;
    var list = data.summer || [];
    if (!list.length) { card.hidden = true; return; }
    card.hidden = false;
    $("summer-body").innerHTML = list.map(function (s) {
      var st = (s.status || "").toLowerCase();
      var cls = st.indexOf("best fit") >= 0 || st === "shortlist" ? "green" : st.indexOf("backup") >= 0 ? "gray" : st.indexOf("credit") >= 0 ? "blue" : "amber";
      var nm = s.link ? '<a href="' + esc(s.link) + '" target="_blank" rel="noopener">' + esc(s.name) + '</a>' : esc(s.name);
      return '<tr><td><div class="s-name">' + nm + '</div></td>' +
        '<td>' + esc(s.focus || "") + '</td><td>' + esc(s.dates || "") + '</td><td>' + esc(s.deadline || "") + '</td>' +
        '<td><span class="s-pill ' + cls + '">' + esc(s.status || "") + '</span></td></tr>';
    }).join("");
    $("summer-note").textContent = data.summerNote || "Not yet decided.";
  }

  /* Shared student-focused order. It also keeps the admin page aligned with the
     same core flow (reflection → hours → other activities → tracks → attention)
     and re-runs whenever a module adds its card after the first render. */
  function scheduleLayout() {
    if (layoutTimer) return;
    layoutTimer = setTimeout(function () { layoutTimer = null; applyDashboardLayout(); }, 25);
  }

  function ensureLayoutObserver() {
    if (layoutObserver) return;
    var main = document.querySelector("main.page");
    if (!main) return;
    layoutObserver = new MutationObserver(function () { scheduleLayout(); });
    layoutObserver.observe(main, { childList: true });
  }

  function applyDashboardLayout() {
    var main = document.querySelector("main.page");
    if (!main) return;
    var mode = window.AUTH_MODE || "";
    if (mode !== "" && mode !== "student" && mode !== "admin" && mode !== "parent") return;
    var isAdmin = mode === "admin";
    var isParent = mode === "parent";
    var $id = function (id) { return document.getElementById(id); };
    var milestoneEl = $id("next-milestone");
    var deadlineEl = $id("next-deadline");
    if (milestoneEl && milestoneEl.parentNode) milestoneEl.parentNode.classList.add("hs-widget", "hs-widget-milestone");
    if (deadlineEl && deadlineEl.parentNode) deadlineEl.parentNode.classList.add("hs-widget", "hs-widget-deadline");
    var tracksActiveEl = $id("tracks-active");
    if (tracksActiveEl && tracksActiveEl.parentNode && !isAdmin) tracksActiveEl.parentNode.style.display = "none";
    var cardOf = function (id) {
      var el = $id(id);
      return el && el.closest ? el.closest(".card") : null;
    };
    var cardFor = function (sel) {
      var el = document.querySelector(sel);
      return el && el.closest ? el.closest(".card") : null;
    };
    function extract(wrapperId) {
      var w = $id(wrapperId);
      if (!w) return;
      Array.prototype.slice.call(w.children).forEach(function (ch) {
        if (ch.classList && ch.classList.contains("card")) main.appendChild(ch);
      });
      if (!w.children.length) w.style.display = "none";
    }
    extract("se-extras");
    extract("ae-extras");
    extract("pv-extras");

    var kpis = $id("kpis");
    var keyDates = cardFor("#milestones");
    var tracks = cardFor("#tracks");
    var risks = cardFor("#risks");
    [keyDates, tracks, risks].forEach(function (c) {
      if (c && c.parentNode !== main) main.appendChild(c);
    });
    if (keyDates) keyDates.classList.add("key-dates-spotlight");
    if (risks) {
      var riskHeading = risks.querySelector("h2");
      if (riskHeading && riskHeading.textContent.trim() === "Risk flags") riskHeading.textContent = "Things to pay attention to.";
    }
    var prep = cardFor("#gantt");
    var actions = cardFor("#actions");
    var summer = $id("summer-card");
    var transcript = $id("transcript-card");
    var reminder = $id("reminder-banner");
    var pastMilestones = cardOf("past-milestones-card");
    var milestoneAdmin = cardOf("milestone-admin-card");
    var order = [];
    function add(el) { if (el && order.indexOf(el) === -1) order.push(el); }

    if (isAdmin) {
      add(kpis); add(keyDates); add(milestoneAdmin);
      add(cardOf("ae-reflection")); add(cardOf("advisor-hours-card")); add(cardOf("ae-log"));
      add(tracks);
      add(cardOf("manage-card")); add(cardOf("targets-card")); add(cardOf("ae-kpi"));
      add(cardOf("pending-card")); add(cardOf("ae-parents"));
      add(transcript);
      add(cardOf("wording-card")); add(cardOf("risk-rules-card"));
      add(prep); add(summer); add(actions); add(risks);
    } else if (isParent) {
      add(kpis); add(keyDates); add(reminder);
      add(cardOf("pv-notes")); add(cardOf("pv-hours")); add(cardOf("pv-log"));
      add(tracks); add(prep); add(summer); add(transcript); add(pastMilestones); add(risks); add(actions);
    } else {
      add(kpis); add(keyDates); add(reminder);
      add(cardOf("reflection-card")); add(cardOf("hours-card")); add(cardOf("log-card")); add(cardOf("suggest-card"));
      add(tracks); add(prep); add(summer); add(transcript); add(pastMilestones); add(risks); add(actions);
    }
    if (!isAdmin && actions) actions.style.display = "none";
    var desired = order.filter(Boolean);
    desired.forEach(function (el) { if (el.parentNode !== main) main.appendChild(el); });
    var current = Array.prototype.slice.call(main.children).filter(function (el) {
      return desired.indexOf(el) !== -1;
    });
    var same = current.length === desired.length && current.every(function (el, i) { return el === desired[i]; });
    if (!same) desired.forEach(function (el) { main.appendChild(el); });
    var grid = main.querySelector(".grid-2");
    if (grid && !grid.querySelector(".card")) grid.remove();
  }
  window.applyDashboardLayout = applyDashboardLayout;

  function pickData(raw) {
    if (Array.isArray(raw)) return raw;
    if (raw && Array.isArray(raw.students)) return raw.students;
    return [raw];
  }

  function boot(raw) {
    var list = pickData(raw);
    // add a small selector if multiple students are in one file
    var oldSel = $("student-select");
    if (oldSel) oldSel.remove();
    if (list.length > 1) {
      var sel = document.createElement("select");
      sel.id = "student-select";
      sel.style.cssText = "margin-left:10px;padding:6px;border-radius:6px;border:1px solid #c9d6e8;";
      list.forEach(function (d, i) {
        var o = document.createElement("option");
        o.value = i;
        o.textContent = (d.profile && d.profile.name) || ("Student " + (i + 1));
        sel.appendChild(o);
      });
      sel.addEventListener("change", function () { render(list[Number(sel.value)]); });
      document.querySelector(".data-actions").insertBefore(sel, document.querySelector(".data-actions .btn"));
      sel.addEventListener("click", function (e) { e.stopPropagation(); });
    }
    render(list[0]);
  }

  window.caseBoot = boot;
  window.caseRender = render;
  window.caseGantt = renderActivityGantt;

  /* ---------- workbook (.xlsx) support ----------
     Converts a Student Case Dashboard backbone workbook into the same object
     shape as tools/xlsx_to_json.py, fully in the browser. */
  function workbookToData(wb) {
    function rowsOf(name) {
      var key = null;
      for (var i = 0; i < wb.SheetNames.length; i++) {
        if (String(wb.SheetNames[i]).trim().toLowerCase() === name.toLowerCase()) { key = wb.SheetNames[i]; break; }
      }
      if (!key) return [];
      return XLSX.utils.sheet_to_json(wb.Sheets[key], { header: 1, raw: false, defval: "" });
    }
    function s(v) { return v == null ? "" : String(v).trim(); }
    function n(v) { var x = parseFloat(s(v)); return isNaN(x) ? 0 : x; }
    function table(name, ncols) {
      var rows = rowsOf(name).slice(1);
      var out = [];
      rows.forEach(function (r) {
        if (!s(r[0])) return;
        var row = [];
        for (var c = 0; c < ncols; c++) row.push(s(r[c]));
        out.push(row);
      });
      return out;
    }

    // Profile: "Field | Value", header row 4, values from row 5
    var prof = {};
    rowsOf("Profile").forEach(function (r, i) {
      if (i < 4) return;
      var k = s(r[0]);
      if (k) prof[k] = s(r[1]);
    });

    return {
      profile: {
        name: prof["Student name"] || "",
        manager: prof["Case manager"] || "",
        grade: prof["Grade"] || "",
        season: prof["Season"] || "",
        degree: prof["Degree"] || "",
        report_date: prof["Report date"] || "",
        next_deadline: prof["Next deadline"] || "",
        days_out: prof["Days out"] || "",
        hours_target: n(prof["Weekly hours target"]) || 12
      },
      kpis: table("KPI", 6).map(function (r) {
        return { label: r[1], value: r[2], sub: r[3], progress: n(r[4]), color: r[5] || "blue" };
      }),
      tracks: table("Tracks", 7).map(function (r) {
        return { name: r[1], detail: r[2], progress: n(r[3]), color: r[4] || "blue", next: r[5], latest: r[6] };
      }),
      milestones: table("Milestones", 4).map(function (r) {
        return { date: r[1], label: r[2], color: r[3] || "amber" };
      }),
      risks: table("Risks", 3).map(function (r) {
        return { flag: r[1], level: r[2] };
      }),
      actions: table("Actions", 5).map(function (r) {
        return { action: r[1], owner: r[2], due: r[3], status: r[4] };
      }),
      plan: table("Plan", 7).map(function (r) {
        return { track: r[1], start: r[2], end: r[3], hours: n(r[4]), focus: r[5], color: r[6] || "blue" };
      }),
      blackouts: table("Blackouts", 3).map(function (r) {
        return { label: r[1], month: r[2] };
      }),
      weekly: table("Weekly", 8).map(function (r) {
        var h = s(r[2]) === "" ? null : n(r[2]);
        var t = s(r[3]) === "" ? null : n(r[3]);
        return { week: r[0], week_of: r[1], hours: h, target: t, note: r[4], verified: r[6] };
      })
    };
  }

  /* One entry point for both the file picker and drag-and-drop. */
  function handleFile(f) {
    if (!f) return;
    var name = (f.name || "").toLowerCase();
    if (name.endsWith(".xlsx") || name.endsWith(".xls")) {
      if (typeof XLSX === "undefined") {
        alert(tr("The Excel reader did not load. Use the JSON export (tools/xlsx_to_json.py) instead."));
        return;
      }
      var fr = new FileReader();
      fr.onload = function () {
        try {
          var wb = XLSX.read(new Uint8Array(fr.result), { type: "array" });
          var data = workbookToData(wb);
          if (!data.profile.name) {
            alert(tr("This workbook does not look like a Student Case Dashboard backbone (no Profile sheet or Student name)."));
            return;
          }
          boot(data);
        } catch (e) {
          alert(tr("Could not read the workbook:") + " " + e.message);
        }
      };
      fr.readAsArrayBuffer(f);
      return;
    }
    var fr2 = new FileReader();
    fr2.onload = function () {
      try {
        boot(JSON.parse(String(fr2.result)));
      } catch (e) {
        alert(tr("That file is not valid JSON. Use a .json export or an .xlsx backbone workbook."));
      }
    };
    fr2.readAsText(f);
  }

  var fileInput = $("file-input");
  if (fileInput) {
    fileInput.addEventListener("change", function () {
      handleFile(fileInput.files && fileInput.files[0]);
      fileInput.value = "";
    });
  }

  /* Drag the workbook (or a JSON) anywhere onto the page. */
  window.addEventListener("dragover", function (e) {
    if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], "Files") >= 0) {
      e.preventDefault();
      document.body.classList.add("dragging");
    }
  });
  window.addEventListener("dragleave", function (e) {
    if (e.relatedTarget === null) document.body.classList.remove("dragging");
  });
  window.addEventListener("drop", function (e) {
    document.body.classList.remove("dragging");
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
      e.preventDefault();
      handleFile(e.dataTransfer.files[0]);
    }
  });

  /* Live mode: read data/students.json (a manifest of JSON files in data/).
     Adding or editing a file in the repository updates the dashboard on the
     next page load, because GitHub Pages redeploys on every commit. */
  function loadFromRepo() {
    return fetch("data/students.json", { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error("no manifest");
      return r.json();
    }).then(function (m) {
      var files = Array.isArray(m) ? m : (m && m.students) || [];
      files = files.map(function (f) { return typeof f === "string" ? f : f.file; }).filter(Boolean);
      if (!files.length) throw new Error("empty manifest");
      return Promise.all(files.map(function (f) {
        return fetch("data/" + f, { cache: "no-store" })
          .then(function (r) { return r.ok ? r.json() : null; })
          .catch(function () { return null; });
      })).then(function (arr) {
        var good = arr.filter(function (x) { return x; });
        if (!good.length) throw new Error("no data");
        return good;
      });
    });
  }

  function noData() {
    $("student-name").textContent = "No data";
    $("student-subline").textContent = "Add a JSON to data/students.json or click Load data.";
  }

  function singleStudentFile() {
    if (window.STUDENT_FILE) return String(window.STUDENT_FILE);
    var m = /[?&]s=([^&]+)/.exec(location.search);
    if (!m) return null;
    var id = decodeURIComponent(m[1]);
    return /\.json$/i.test(id) ? id : id + ".json";
  }

  (function start() {
    if (window.AUTH_MODE) return;
    var single = singleStudentFile();
    if (single && (location.protocol === "http:" || location.protocol === "https:")) {
      fetch("data/" + single, { cache: "no-store" }).then(function (r) {
        if (!r.ok) throw new Error("not found");
        return r.json();
      }).then(function (d) { boot([d]); }).catch(function () {
        if (window.DASHBOARD_DATA) boot(window.DASHBOARD_DATA);
        else noData();
      });
      return;
    }
    if (location.protocol === "http:" || location.protocol === "https:") {
      loadFromRepo().then(function (list) { boot(list); }).catch(function () {
        if (window.DASHBOARD_DATA) boot(window.DASHBOARD_DATA);
        else noData();
      });
    } else if (window.DASHBOARD_DATA) {
      boot(window.DASHBOARD_DATA);
    } else {
      noData();
    }
  })();

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { ensureLayoutObserver(); applyDashboardLayout(); });
  } else {
    ensureLayoutObserver();
    applyDashboardLayout();
  }
})();
