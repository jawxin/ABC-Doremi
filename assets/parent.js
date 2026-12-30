/* Parent view: read-only hours, reflection, other activities for the linked student. */
(function () {
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  window.initParentView = function (email, data) {
    var sb = window.supabaseClient;
    if (!sb) return;
    var M = window.hoursModel;
    var main = document.querySelector("main.page");
    if (!main) return;
    ["pv-extras", "pv-hours", "pv-notes", "pv-log"].forEach(function (id) {
      var el = $(id); if (el) el.remove();
    });
    var plan = (data && data.weeklyPlan) || [];
    if (!plan.length) {
      plan = ((data && data.weekly) || []).map(function (w, i) {
        return { week: i + 1, week_of: w.week_of, focus: w.note, target: w.target };
      });
    }
    var wrap = document.createElement("div");
    wrap.id = "pv-extras";
    main.appendChild(wrap);
    wrap.innerHTML =
      '<section class="card" id="pv-hours"><div class="card-head"><h2>Weekly check-in · hours completed</h2>' +
      '<span class="legend-note">read only</span></div><div id="pv-hours-wrap"></div>' +
      '<div id="pv-hours-total" class="hours-total"></div></section>' +
      '<section class="card" id="pv-notes"><div class="card-head"><h2>Weekly reflection &amp; evidence</h2>' +
      '<span class="legend-note">read only</span></div><div id="pv-notes-wrap"></div></section>' +
      '<section class="card" id="pv-log"><div class="card-head"><h2>Other activities</h2>' +
      '<span class="legend-note">read only</span></div><div id="pv-log-wrap"></div></section>';

    Promise.all([
      sb.from("activities").select("*").eq("student_email", email.toLowerCase()),
      sb.from("activity_hours").select("activity_id,week,hours").eq("student_email", email.toLowerCase()),
      sb.from("activity_targets").select("activity_id,week,target").eq("student_email", email.toLowerCase()),
      sb.from("weekly_notes").select("*").eq("student_email", email.toLowerCase()),
      sb.from("activity_log").select("*").eq("student_email", email.toLowerCase()).order("created_at", { ascending: false })
    ]).then(function (res) {
      var activities = res[0].data || [];
      var hoursMap = {}, targetsMap = {};
      (res[1].data || []).forEach(function (r) { hoursMap[r.activity_id + "|" + r.week] = r.hours; });
      (res[2].data || []).forEach(function (r) { targetsMap[r.activity_id + "|" + r.week] = r.target; });
      var notes = res[3].data || [];
      data.weeklyNotes = notes;
      var logs = res[4].data || [];

      function tgt(a, wk) {
        if (M) return M.targetFor(a, wk, targetsMap);
        var k = a.id + "|" + wk;
        if (Object.prototype.hasOwnProperty.call(targetsMap, k)) return Number(targetsMap[k]) || 0;
        return (wk >= (Number(a.start_week) || 1) && wk <= (Number(a.end_week) || 53)) ? (Number(a.weekly_target) || 0) : 0;
      }

      var acts = activities.slice().sort(function (a, b) { return (Number(a.sort) || 0) - (Number(b.sort) || 0); });
      var active = acts.filter(function (a) { return a.status === "active"; });
      var heads = acts.map(function (a) { return '<th>' + esc(a.name) + '</th>'; }).join("");
      var rows = plan.map(function (p) {
        var wk = p.week;
        var tot = 0; active.forEach(function (a) { tot += tgt(a, wk); });
        var cells = acts.map(function (a) {
          var tg = tgt(a, wk);
          var h = hoursMap[a.id + "|" + wk];
          return '<td>' + (tg <= 0 || h === null || h === undefined ? "—" : h + " h") + '</td>';
        }).join("");
        return '<tr><td>' + wk + '</td><td>' + esc(p.week_of) + '</td><td>' + esc(p.focus) + '</td><td>' + tot + ' h</td>' + cells + '</tr>';
      }).join("");
      $("pv-hours-wrap").innerHTML = '<div class="table-wrap" style="max-height:360px;overflow:auto;">' +
        '<table class="hours-table compact"><thead><tr><th>Week</th><th>Week of</th><th>Focus</th><th>Target</th>' + heads + '</tr></thead><tbody>' + rows + '</tbody></table></div>';
      var logged = 0, planned = 0, n = 0;
      plan.forEach(function (p) {
        var wk = p.week, wl = 0, any = false;
        active.forEach(function (a) {
          if (tgt(a, wk) <= 0) return;
          var h = hoursMap[a.id + "|" + wk];
          if (h) { wl += h; any = true; }
        });
        if (any) { logged += wl; var tot = 0; active.forEach(function (a) { tot += tgt(a, wk); }); planned += tot; n++; }
      });
      $("pv-hours-total").textContent = n
        ? "Logged " + (Math.round(logged * 10) / 10) + " h across " + n + " week" + (n === 1 ? "" : "s") +
          " · " + (Math.round(planned * 10) / 10) + " h target for those weeks."
        : "No hours logged yet.";

      var nmap = {};
      notes.forEach(function (x) { nmap[Number(x.week)] = x; });
      $("pv-notes-wrap").innerHTML = '<div class="table-wrap" style="max-height:300px;overflow:auto;">' +
        '<table class="hours-table compact"><thead><tr><th>Week</th><th>Week of</th><th>Reflection</th><th>Evidence</th><th>Verified</th></tr></thead><tbody>' +
        plan.map(function (p) {
          var n2 = nmap[p.week] || {};
          return '<tr><td>' + p.week + '</td><td>' + esc(p.week_of) + '</td><td style="white-space:normal;max-width:420px">' + esc(n2.note || "—") + '</td>' +
            '<td>' + esc(n2.evidence || "—") + '</td><td>' + (n2.verified ? "yes" : "—") + '</td></tr>';
        }).join("") + '</tbody></table></div>';

      if (!logs.length) { $("pv-log-wrap").innerHTML = '<div class="hours-total">No entries yet.</div>'; }
      else {
        $("pv-log-wrap").innerHTML = '<div class="table-wrap" style="max-height:260px;overflow:auto;"><table class="hours-table compact">' +
          '<thead><tr><th>Date</th><th>Activity</th><th>Category</th><th>Hours</th><th>Role</th><th>Evidence</th></tr></thead><tbody>' +
          logs.map(function (e) {
            return '<tr><td>' + esc(e.date || "") + '</td><td>' + esc(e.title || "") + '</td><td>' + esc(e.category || "") + '</td>' +
              '<td>' + (e.hours == null ? "" : esc(e.hours)) + '</td><td>' + esc(e.role || "") + '</td><td>' + esc(e.evidence || "") + '</td></tr>';
          }).join("") + '</tbody></table></div>';
      }

      if (M) {
        M.applyToData(data, activities, hoursMap, targetsMap);
        if (window.caseRender) window.caseRender(data);
      }
    });
  };
})();
