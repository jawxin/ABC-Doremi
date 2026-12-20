/* Weekly check-in (student): per-track hours completed, per-track weekly targets, saved to Supabase. */
(function () {
  var COLUMNS = [
    { key: "english", label: "English" },
    { key: "statistics", label: "Statistics" },
    { key: "ig", label: "IG prep" },
    { key: "service", label: "Service" },
    { key: "satact", label: "SAT/ACT" },
    { key: "modeling", label: "Modeling" },
    { key: "other", label: "Other" }
  ];

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function num(v) { return (v === null || v === undefined || v === "") ? null : Number(v); }
  function sumRow(r) {
    var s = 0;
    COLUMNS.forEach(function (c) { var v = num(r[c.key]); if (v) s += v; });
    return s;
  }
  function weekDate(n) { return new Date(2026, 11, 28 + (n - 1) * 7); }
  function ymd(y, m, d) { return new Date(y, m - 1, d); }

  /* Default per-track targets per week, calibrated so they add up to the weekly target in
     Abner's planning workbook. The advisor can override any week in the targets table. */
  function defaultTargets(week, planTotal, focus) {
    var d = weekDate(week);
    var t = { english: 0, statistics: 0, ig: 0, service: 0, satact: 0, modeling: 0, other: 0 };
    if (week >= 2 && week <= 49) t.english = 4;
    else if (week >= 50) t.english = 2;
    if (d >= ymd(2027, 1, 4) && d <= ymd(2027, 2, 28)) t.statistics = 4;
    if (d >= ymd(2027, 2, 1) && d < ymd(2027, 2, 15)) t.ig = 2;
    else if (d >= ymd(2027, 2, 15) && d <= ymd(2027, 2, 28)) t.ig = 6;
    else if (d >= ymd(2027, 3, 1) && d <= ymd(2027, 3, 22)) t.ig = 8;
    else if (d >= ymd(2027, 3, 23) && d <= ymd(2027, 4, 30)) t.ig = 6;
    else if (d >= ymd(2027, 5, 1) && d <= ymd(2027, 5, 31)) t.ig = 8;
    t.service = (week % 2 === 0) ? 2 : 0; /* every other weekend, starting the week of Jan 4 */
    if (d >= ymd(2027, 6, 1) && d <= ymd(2027, 11, 30)) t.satact = 4;
    if (d >= ymd(2027, 6, 1)) t.modeling = 2;
    if (planTotal && /summer/i.test(String(focus || ""))) {
      var s = t.english + t.statistics + t.ig + t.service + t.satact + t.modeling;
      var left = planTotal - s;
      if (left > 0) t.other = left;
    }
    return t;
  }

  function planTargetMap(data) {
    var m = {};
    ((data && data.weeklyPlan) || []).forEach(function (p) {
      m[Number(p.week)] = { target: Number(p.target) || 0, focus: p.focus || "" };
    });
    return m;
  }
  function planInfo(map, week) { return map[week] || { target: 0, focus: "" }; }

  function trackKeyForName(name) {
    var n = String(name || "").toLowerCase();
    if (n.indexOf("english") >= 0) return "english";
    if (n.indexOf("statistic") >= 0) return "statistics";
    if (n.indexOf("ig") >= 0) return "ig";
    if (n.indexOf("service") >= 0) return "service";
    if (n.indexOf("sat") >= 0 || n.indexOf("aime") >= 0) return "satact";
    if (n.indexOf("model") >= 0) return "modeling";
    return null;
  }

  function weekTargetTotal(t) {
    var s = 0;
    COLUMNS.forEach(function (c) { s += num(t[c.key]) || 0; });
    return s;
  }

  /* Push saved hours/targets into the dashboard: weekly chart + track progress bars. */
  function applyToData(data, hoursByWeek, targetsByWeek) {
    if (!data) return;
    var planMap = planTargetMap(data);
    (data.weekly || []).forEach(function (w) {
      var wk = Number(w.week);
      var r = hoursByWeek[wk];
      if (r) {
        var h = num(r.hours);
        w.hours = h === null ? sumRow(r) : h;
      }
    });
    var maxWeek = 0;
    Object.keys(hoursByWeek).forEach(function (k) {
      var r = hoursByWeek[k];
      var pi = planInfo(planMap, Number(k));
      var tg = targetsByWeek[k] || defaultTargets(Number(k), pi.target, pi.focus);
      var has = COLUMNS.some(function (c) {
        return (num(tg[c.key]) || 0) > 0 && (num(r[c.key]) || 0) > 0;
      });
      if (has) maxWeek = Math.max(maxWeek, Number(k));
    });
    (data.tracks || []).forEach(function (t) {
      var key = trackKeyForName(t.name);
      if (!key) return;
      var logged = 0;
      Object.keys(hoursByWeek).forEach(function (k) {
        var pi = planInfo(planMap, Number(k));
        var tg = targetsByWeek[k] || defaultTargets(Number(k), pi.target, pi.focus);
        if ((num(tg[key]) || 0) > 0) logged += num(hoursByWeek[k][key]) || 0;
      });
      var planned = 0;
      for (var w = 1; w <= maxWeek; w++) {
        var pi = planInfo(planMap, w);
        var tg = targetsByWeek[w] || defaultTargets(w, pi.target, pi.focus);
        planned += num(tg[key]) || 0;
      }
      t.progress = planned > 0 ? Math.min(1, logged / planned) : 0;
      t.latest = planned > 0
        ? "Logged " + (Math.round(logged * 10) / 10) + " h of " + (Math.round(planned * 10) / 10) + " h planned to date"
        : (t.latest || "");
    });
  }

  window.hoursModel = {
    COLUMNS: COLUMNS,
    defaultTargets: defaultTargets,
    weekTargetTotal: weekTargetTotal,
    sumRow: sumRow,
    planTargetMap: planTargetMap,
    planInfo: planInfo,
    applyToData: applyToData
  };

  window.initHours = function (email, data) {
    var sb = window.supabaseClient;
    if (!sb || !email) return;
    var plan = (data && data.weeklyPlan) || [];
    if (!plan.length) {
      plan = ((data && data.weekly) || []).map(function (w, i) {
        return { week: i + 1, week_of: w.week_of, focus: w.note, target: w.target };
      });
    }
    if (!plan.length) return;
    if ($("hours-card")) return;

    var main = document.querySelector("main.page");
    var sec = document.createElement("section");
    sec.className = "card";
    sec.id = "hours-card";
    var headCols = COLUMNS.map(function (c) { return '<th>' + esc(c.label) + '</th>'; }).join("");
    sec.innerHTML = '<div class="card-head"><h2>Weekly check-in · hours completed</h2>' +
      '<span class="legend-note">saved automatically</span></div>' +
      '<div class="table-wrap" style="max-height:400px;overflow:auto;">' +
      '<table class="hours-table compact"><thead><tr><th>Week</th><th>Week of</th><th>Focus</th><th>Target</th>' +
      headCols + '</tr></thead><tbody id="hours-body"></tbody></table></div>' +
      '<div id="hours-total" class="hours-total"></div>';
    main.appendChild(sec);

    var hoursByWeek = {};
    var targetsByWeek = {};
    var tbody = $("hours-body");

    function targetFor(p) { return targetsByWeek[p.week] || defaultTargets(p.week, Number(p.target) || 0, p.focus); }

    function rowHtml(p) {
      var wk = p.week;
      var t = targetFor(p);
      var total = weekTargetTotal(t);
      var vals = COLUMNS.map(function (c) {
        var tv = num(t[c.key]) || 0;
        var off = tv <= 0;
        var v = !off && hoursByWeek[wk] ? num(hoursByWeek[wk][c.key]) : null;
        return '<td><input type="number" min="0" step="0.25" class="hours-input' + (off ? ' is-off' : '') +
          '" data-week="' + wk + '" data-key="' + c.key + '" value="' + (v === null || v === undefined ? "" : v) +
          '"' + (off ? ' disabled placeholder="–"' : '') + ' title="target ' + tv + ' h"></td>';
      }).join("");
      return '<tr data-week="' + wk + '"><td>' + wk + '</td><td>' + esc(p.week_of) + '</td><td>' + esc(p.focus) + '</td>' +
        '<td title="' + COLUMNS.map(function (c) { return c.label + ' ' + (num(t[c.key]) || 0); }).join(' · ') + '">' + total + ' h</td>' + vals + '</tr>';
    }

    function totals() {
      var logged = 0, planned = 0, n = 0;
      plan.forEach(function (p) {
        var r = hoursByWeek[p.week];
        var tg = targetFor(p);
        var activeSum = 0;
        COLUMNS.forEach(function (c) { if ((num(tg[c.key]) || 0) > 0) activeSum += num(r ? r[c.key] : null) || 0; });
        if (r && activeSum > 0) {
          logged += activeSum;
          planned += weekTargetTotal(tg);
          n++;
        }
      });
      $("hours-total").textContent = n
        ? "Logged " + (Math.round(logged * 10) / 10) + " h across " + n + " week" + (n === 1 ? "" : "s") +
          " · " + (Math.round(planned * 10) / 10) + " h target for those weeks."
        : "Enter hours for any track and week — saved automatically for your advisor.";
    }

    function refreshDash() {
      applyToData(data, hoursByWeek, targetsByWeek);
      if (window.caseRender) window.caseRender(data);
      totals();
    }

    function renderAll() {
      tbody.innerHTML = plan.map(rowHtml).join("");
      totals();
    }

    tbody.addEventListener("change", function (ev) {
      var inp = ev.target;
      if (!inp.classList.contains("hours-input") || inp.disabled) return;
      var wk = Number(inp.dataset.week);
      var row = hoursByWeek[wk] || (hoursByWeek[wk] = { week: wk });
      var raw = inp.value.trim();
      var val = raw === "" ? null : Number(raw);
      if (val !== null && (isNaN(val) || val < 0)) { inp.value = row[inp.dataset.key] == null ? "" : row[inp.dataset.key]; return; }
      row[inp.dataset.key] = val;
      row.week = wk;
      var p0 = plan.filter(function (x) { return x.week === wk; })[0] || { week: wk, target: 0 };
      var tg0 = targetFor(p0);
      var total = 0;
      COLUMNS.forEach(function (c) {
        if ((num(tg0[c.key]) || 0) <= 0) row[c.key] = null;
        total += num(row[c.key]) || 0;
      });
      row.hours = total;
      var payload = { student_email: email.toLowerCase(), week: wk, hours: row.hours, updated_at: new Date().toISOString() };
      COLUMNS.forEach(function (c) { payload[c.key] = num(row[c.key]); });
      sb.from("hours").upsert(payload, { onConflict: "student_email,week" }).then(function (res) {
        if (res.error) { console.error("hours save failed", res.error); inp.style.borderColor = "#be3c3c"; }
        else { inp.style.borderColor = ""; }
      });
      refreshDash();
    });

    var lastTargets = "";
    function readTargets(data) {
      var map = {};
      (data || []).forEach(function (r) { map[Number(r.week)] = r; });
      return map;
    }
    function refreshTargets() {
      return sb.from("targets").select("week,english,statistics,ig,service,satact,modeling,other")
        .eq("student_email", email.toLowerCase()).then(function (res) {
          if (res.error) return;
          var fresh = readTargets(res.data);
          var js = JSON.stringify(fresh);
          if (js !== lastTargets) {
            targetsByWeek = fresh;
            lastTargets = js;
            renderAll();
            refreshDash();
          }
        });
    }

    Promise.all([
      sb.from("hours").select("week,english,statistics,ig,service,satact,modeling,other,hours").eq("student_email", email.toLowerCase()),
      sb.from("targets").select("week,english,statistics,ig,service,satact,modeling,other").eq("student_email", email.toLowerCase())
    ]).then(function (res) {
      (res[0].data || []).forEach(function (r) { hoursByWeek[Number(r.week)] = r; });
      targetsByWeek = readTargets(res[1].data);
      lastTargets = JSON.stringify(targetsByWeek);
      renderAll();
      refreshDash();
      /* the advisor may edit targets at any time — pick changes up while the page is open */
      setInterval(refreshTargets, 12000);
      document.addEventListener("visibilitychange", function () {
        if (!document.hidden) refreshTargets();
      });
    });
  };
})();
