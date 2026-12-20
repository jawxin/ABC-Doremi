/* Advisor view: editable weekly target hours + read-only weekly hours for the selected student. */
(function () {
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function num(v) { return (v === null || v === undefined || v === "") ? null : Number(v); }

  window.initAdvisorHours = function (email, data) {
    var sb = window.supabaseClient;
    var M = window.hoursModel;
    if (!sb || !M || !email) return;
    var COLUMNS = M.COLUMNS;
    var oldH = $("advisor-hours-card"); if (oldH) oldH.remove();
    var oldT = $("targets-card"); if (oldT) oldT.remove();

    var plan = (data && data.weeklyPlan) || [];
    if (!plan.length) {
      plan = ((data && data.weekly) || []).map(function (w, i) {
        return { week: i + 1, week_of: w.week_of, focus: w.note, target: w.target };
      });
    }
    if (!plan.length) return;

    var name = (data && data.profile && data.profile.name) || email;
    var main = document.querySelector("main.page");
    var headCols = COLUMNS.map(function (c) { return '<th>' + esc(c.label) + '</th>'; }).join("");

    // ---- editable targets card (top of the page)
    var ts = document.createElement("section");
    ts.className = "card";
    ts.id = "targets-card";
    ts.innerHTML = '<div class="card-head"><h2>Weekly target hours</h2>' +
      '<span class="legend-note">editable by advisor · ' + esc(name) + ' · saves automatically</span></div>' +
      '<div class="table-wrap" style="max-height:380px;overflow:auto;">' +
      '<table class="hours-table compact"><thead><tr><th>Week</th><th>Week of</th><th>Focus</th>' +
      headCols + '<th>Total</th></tr></thead><tbody id="targets-body"></tbody></table></div>' +
      '<div class="hours-total">Defaults come from Abner\'s weekly rhythm and add up to the weekly target in his planning workbook — edit any cell and the track bars, target column and weekly chart update immediately.</div>';
    main.insertBefore(ts, main.firstChild);

    // ---- read-only hours card
    var hs = document.createElement("section");
    hs.className = "card";
    hs.id = "advisor-hours-card";
    hs.innerHTML = '<div class="card-head"><h2>Weekly check-in · hours completed</h2>' +
      '<span class="legend-note">view only · ' + esc(name) + '</span></div>' +
      '<div class="table-wrap" style="max-height:380px;overflow:auto;">' +
      '<table class="hours-table compact"><thead><tr><th>Week</th><th>Week of</th><th>Focus</th><th>Target</th>' +
      headCols + '</tr></thead><tbody id="advisor-hours-body"></tbody></table></div>' +
      '<div id="advisor-hours-total" class="hours-total"></div>';
    main.insertBefore(hs, ts.nextSibling);

    var hoursByWeek = {};
    var targetsByWeek = {};

    function targetFor(p) { return targetsByWeek[p.week] || M.defaultTargets(p.week, Number(p.target) || 0, p.focus); }

    function drawHours() {
      $("advisor-hours-body").innerHTML = plan.map(function (p) {
        var wk = p.week;
        var r = hoursByWeek[wk];
        var t = targetFor(p);
        var cells = COLUMNS.map(function (c) {
          var v = ((num(t[c.key]) || 0) > 0 && r) ? num(r[c.key]) : null;
          return '<td>' + (v === null ? "—" : v + " h") + '</td>';
        }).join("");
        return '<tr><td>' + wk + '</td><td>' + esc(p.week_of) + '</td><td>' + esc(p.focus) + '</td>' +
          '<td data-target-week="' + wk + '">' + M.weekTargetTotal(t) + ' h</td>' + cells + '</tr>';
      }).join("");
      var logged = 0, planned = 0, n = 0;
      plan.forEach(function (p) {
        var r = hoursByWeek[p.week];
        var tg = targetFor(p);
        var activeSum = 0;
        COLUMNS.forEach(function (c) { if ((num(tg[c.key]) || 0) > 0) activeSum += num(r ? r[c.key] : null) || 0; });
        if (r && activeSum > 0) {
          logged += activeSum;
          planned += M.weekTargetTotal(tg);
          n++;
        }
      });
      $("advisor-hours-total").textContent = n
        ? "Logged " + (Math.round(logged * 10) / 10) + " h across " + n + " week" + (n === 1 ? "" : "s") +
          " · " + (Math.round(planned * 10) / 10) + " h target for those weeks."
        : "No hours logged yet.";
    }

    function drawTargets() {
      $("targets-body").innerHTML = plan.map(function (p) {
        var wk = p.week;
        var t = targetFor(p);
        var inputs = COLUMNS.map(function (c) {
          var v = num(t[c.key]);
          return '<td><input type="number" min="0" step="0.5" class="hours-input target-input" data-week="' + wk +
            '" data-key="' + c.key + '" value="' + (v === null ? 0 : v) + '"></td>';
        }).join("");
        return '<tr data-week="' + wk + '"><td>' + wk + '</td><td>' + esc(p.week_of) + '</td><td>' + esc(p.focus) + '</td>' +
          inputs + '<td data-total-week="' + wk + '">' + M.weekTargetTotal(t) + ' h</td></tr>';
      }).join("");
    }

    function refreshDash() {
      M.applyToData(data, hoursByWeek, targetsByWeek);
      if (window.caseRender) window.caseRender(data);
      drawHours();
    }

    $("targets-body").addEventListener("change", function (ev) {
      var inp = ev.target;
      if (!inp.classList || !inp.classList.contains("target-input")) return;
      var wk = Number(inp.dataset.week);
      var p = plan.filter(function (x) { return x.week === wk; })[0] || { week: wk, target: 0 };
      var row = targetsByWeek[wk] || (targetsByWeek[wk] = M.defaultTargets(wk, Number(p.target) || 0, p.focus));
      row.week = wk;
      var raw = inp.value.trim();
      var val = raw === "" ? 0 : Number(raw);
      if (isNaN(val) || val < 0) { inp.value = row[inp.dataset.key]; return; }
      row[inp.dataset.key] = val;
      var payload = { student_email: email.toLowerCase(), week: wk, updated_at: new Date().toISOString() };
      COLUMNS.forEach(function (c) { payload[c.key] = num(row[c.key]) || 0; });
      sb.from("targets").upsert(payload, { onConflict: "student_email,week" }).then(function (res) {
        if (res.error) { console.error("target save failed", res.error); inp.style.borderColor = "#be3c3c"; }
        else { inp.style.borderColor = ""; }
      });
      var totEl = document.querySelector('[data-total-week="' + wk + '"]');
      if (totEl) totEl.textContent = M.weekTargetTotal(row) + " h";
      refreshDash();
    });

    Promise.all([
      sb.from("hours").select("week,english,statistics,ig,service,satact,modeling,other,hours").eq("student_email", email.toLowerCase()),
      sb.from("targets").select("week,english,statistics,ig,service,satact,modeling,other").eq("student_email", email.toLowerCase())
    ]).then(function (res) {
      (res[0].data || []).forEach(function (r) { hoursByWeek[Number(r.week)] = r; });
      (res[1].data || []).forEach(function (r) { targetsByWeek[Number(r.week)] = r; });
      drawHours();
      drawTargets();
      refreshDash();
    });
  };
})();
