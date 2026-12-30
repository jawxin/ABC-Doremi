/* Advisor view: manage activities, edit weekly target hours, read-only weekly hours. */
(function () {
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var COLORS = ["blue", "purple", "green", "amber", "red", "teal", "gray"];
  var STATUSES = ["active", "paused", "completed"];
  var CATEGORIES = [
    "Academic", "Art", "Athletics", "Community Service/Volunteer", "Cultural", "Dance",
    "Debate/Speech", "Environmental", "Family responsibilities", "Foreign Language", "Hobby",
    "Internship", "Journalism/Publishing", "Music", "Religious", "Research", "Robotics",
    "School Spirit", "Science/Math", "Social Justice", "Student government/Politics",
    "Theater/Drama", "Other"
  ];
  var CATEGORY_COLORS = {
    "Academic": "blue", "Art": "purple", "Athletics": "red", "Community Service/Volunteer": "teal",
    "Cultural": "purple", "Dance": "purple", "Debate/Speech": "amber", "Environmental": "green",
    "Family responsibilities": "gray", "Foreign Language": "blue", "Hobby": "amber",
    "Internship": "teal", "Journalism/Publishing": "blue", "Music": "purple", "Religious": "gray",
    "Research": "green", "Robotics": "teal", "School Spirit": "amber", "Science/Math": "green",
    "Social Justice": "teal", "Student government/Politics": "purple", "Theater/Drama": "purple",
    "Other": "gray"
  };
  function autoColor(cat) { return CATEGORY_COLORS[cat] || "gray"; }
  var miniBtn = "font-size:11px;padding:5px 10px;border:1px solid #d0d7e3;border-radius:7px;background:#fff;color:#1f3a5f;cursor:pointer;";

  window.initAdvisorHours = function (email, data) {
    var sb = window.supabaseClient;
    var M = window.hoursModel;
    if (!sb || !M || !email) return;
    ["manage-card", "targets-card", "advisor-hours-card"].forEach(function (id) {
      var el = $(id); if (el) el.remove();
    });

    var plan = (data && data.weeklyPlan) || [];
    if (!plan.length) {
      plan = ((data && data.weekly) || []).map(function (w, i) {
        return { week: i + 1, week_of: w.week_of, focus: w.note, target: w.target };
      });
    }
    if (!plan.length) return;

    var name = (data && data.profile && data.profile.name) || email;
    var main = document.querySelector("main.page");

    /* ---- shells ---- */
    var mg = document.createElement("section");
    mg.className = "card"; mg.id = "manage-card";
    mg.innerHTML = '<div class="card-head"><h2>Activities</h2>' +
      '<span class="legend-note">add / edit / complete / archive — saves automatically · ' + esc(name) + '</span></div>' +
      '<div id="manage-wrap"></div>';

    var ts = document.createElement("section");
    ts.className = "card"; ts.id = "targets-card";
    ts.innerHTML = '<div class="card-head"><h2>Weekly target hours</h2>' +
      '<span class="legend-note">editable · ' + esc(name) + ' · saves automatically</span></div>' +
      '<div id="targets-wrap"></div>' +
      '<div class="hours-total">Targets start from the plan — edit any cell; the track bars, target column and weekly chart update immediately. Blank/0 = not scheduled that week (the box is greyed on the student page).</div>';

    var hs = document.createElement("section");
    hs.className = "card"; hs.id = "advisor-hours-card";
    hs.innerHTML = '<div class="card-head"><h2>Weekly check-in · hours completed</h2>' +
      '<span class="legend-note">view only · ' + esc(name) + '</span></div>' +
      '<div id="advisor-hours-wrap"></div>' +
      '<div id="advisor-hours-total" class="hours-total"></div>';

    main.insertBefore(mg, main.firstChild);
    main.insertBefore(ts, mg.nextSibling);
    main.insertBefore(hs, ts.nextSibling);

    var activities = [];
    var hoursMap = {};
    var targetsMap = {};

    function actsAll() { return M.sortActs(activities); }
    function actsForTargets() { return M.sortActs(activities.filter(function (a) { return a.status !== "completed"; })); }
    function actsActive() { return M.sortActs(activities.filter(function (a) { return a.status === "active"; })); }

    function drawManage() {
      var acts = actsAll();
      if (!acts.length) { $("manage-wrap").innerHTML = '<div class="hours-total">No activities yet — add one.</div>'; return; }
      var head = '<thead><tr><th>#</th><th>Name</th><th>Category</th><th>Color</th><th>Weekly target</th><th>Start wk</th><th>End wk</th><th>Status</th><th>Next milestone</th><th>Description</th><th></th></tr></thead>';
      var rows = acts.map(function (a) {
        var colorOpts = COLORS.map(function (c) { return '<option value="' + c + '"' + (a.color === c ? ' selected' : '') + '>' + c + '</option>'; }).join("");
        var statusOpts = STATUSES.map(function (s) { return '<option value="' + s + '"' + (a.status === s ? ' selected' : '') + '>' + s + '</option>'; }).join("");
        var cat = a.category || "Other";
        var catList = CATEGORIES.slice();
        if (catList.indexOf(cat) === -1) catList.push(cat);
        var catOpts = catList.map(function (c) { return '<option value="' + esc(c) + '"' + (cat === c ? " selected" : "") + '>' + esc(c) + '</option>'; }).join("");
        return '<tr data-id="' + esc(a.id) + '">' +
          '<td><input type="number" class="hours-input manage-input" data-id="' + esc(a.id) + '" data-field="sort" value="' + (Number(a.sort) || 0) + '" style="width:38px"></td>' +
          '<td><input class="hours-input manage-input" data-id="' + esc(a.id) + '" data-field="name" value="' + esc(a.name) + '" style="width:120px"></td>' +
          '<td><select class="manage-input" data-id="' + esc(a.id) + '" data-field="category" style="font-size:11px;padding:3px;border:1px solid #d0d7e3;border-radius:6px;max-width:170px">' + catOpts + '</select></td>' +
          '<td><select class="manage-input" data-id="' + esc(a.id) + '" data-field="color" style="font-size:11px;padding:3px;border:1px solid #d0d7e3;border-radius:6px">' + colorOpts + '</select></td>' +
          '<td><input type="number" min="0" step="0.5" class="hours-input manage-input" data-id="' + esc(a.id) + '" data-field="weekly_target" value="' + (Number(a.weekly_target) || 0) + '" style="width:48px"></td>' +
          '<td><input type="number" min="1" max="53" class="hours-input manage-input" data-id="' + esc(a.id) + '" data-field="start_week" value="' + (Number(a.start_week) || 1) + '" style="width:38px"></td>' +
          '<td><input type="number" min="1" max="53" class="hours-input manage-input" data-id="' + esc(a.id) + '" data-field="end_week" value="' + (Number(a.end_week) || 53) + '" style="width:38px"></td>' +
          '<td><select class="manage-input" data-id="' + esc(a.id) + '" data-field="status" style="font-size:11px;padding:3px;border:1px solid #d0d7e3;border-radius:6px">' + statusOpts + '</select></td>' +
          '<td><input class="hours-input manage-input" data-id="' + esc(a.id) + '" data-field="next_milestone" value="' + esc(a.next_milestone || "") + '" style="width:130px"></td>' +
          '<td><input class="hours-input manage-input" data-id="' + esc(a.id) + '" data-field="description" value="' + esc(a.description || "") + '" style="width:220px"></td>' +
          '<td><button type="button" class="del-activity" data-id="' + esc(a.id) + '" style="' + miniBtn + '">Delete</button></td></tr>';
      }).join("");
      $("manage-wrap").innerHTML = '<div class="table-wrap" style="max-height:340px;overflow:auto;"><table class="hours-table compact">' + head + '<tbody>' + rows + '</tbody></table></div>' +
        '<div style="margin-top:8px;"><button type="button" id="add-activity" style="' + miniBtn + '">+ Add activity</button></div>';
    }

    function drawTargets() {
      var acts = actsForTargets();
      var heads = acts.map(function (a) { return '<th>' + esc(a.name) + '</th>'; }).join("");
      var rows = plan.map(function (p) {
        var wk = p.week;
        var cells = acts.map(function (a) {
          var v = M.targetFor(a, wk, targetsMap);
          return '<td><input type="number" min="0" step="0.5" class="hours-input target-input" data-week="' + wk +
            '" data-activity="' + esc(a.id) + '" value="' + v + '"></td>';
        }).join("");
        var tot = 0; acts.forEach(function (a) { tot += M.targetFor(a, wk, targetsMap); });
        return '<tr data-week="' + wk + '"><td>' + wk + '</td><td>' + esc(p.week_of) + '</td><td>' + esc(p.focus) + '</td>' +
          cells + '<td data-total-week="' + wk + '">' + tot + ' h</td></tr>';
      }).join("");
      $("targets-wrap").innerHTML = '<div class="table-wrap" style="max-height:380px;overflow:auto;">' +
        '<table class="hours-table compact"><thead><tr><th>Week</th><th>Week of</th><th>Focus</th>' + heads + '<th>Total</th></tr></thead>' +
        '<tbody>' + rows + '</tbody></table></div>';
    }

    function drawHours() {
      var acts = actsAll();
      var active = actsActive();
      var heads = acts.map(function (a) { return '<th>' + esc(a.name) + '</th>'; }).join("");
      var rows = plan.map(function (p) {
        var wk = p.week;
        var tgtActive = M.totalTarget(active, wk, targetsMap);
        var cells = acts.map(function (a) {
          var h = M.hoursFor(hoursMap, a.id, wk);
          var tg = M.targetFor(a, wk, targetsMap);
          return '<td>' + (h === null || tg <= 0 ? "—" : h + " h") + '</td>';
        }).join("");
        return '<tr><td>' + wk + '</td><td>' + esc(p.week_of) + '</td><td>' + esc(p.focus) + '</td>' +
          '<td data-htarget-week="' + wk + '">' + tgtActive + ' h</td>' + cells + '</tr>';
      }).join("");
      $("advisor-hours-wrap").innerHTML = '<div class="table-wrap" style="max-height:380px;overflow:auto;">' +
        '<table class="hours-table compact"><thead><tr><th>Week</th><th>Week of</th><th>Focus</th><th>Target</th>' + heads + '</tr></thead>' +
        '<tbody>' + rows + '</tbody></table></div>';
      var logged = 0, planned = 0, n = 0;
      plan.forEach(function (p) {
        var wk = p.week, wl = 0, any = false;
        active.forEach(function (a) {
          if (M.targetFor(a, wk, targetsMap) <= 0) return;
          var h = M.hoursFor(hoursMap, a.id, wk);
          if (h) { wl += h; any = true; }
        });
        if (any) { logged += wl; planned += M.totalTarget(active, wk, targetsMap); n++; }
      });
      $("advisor-hours-total").textContent = n
        ? "Logged " + (Math.round(logged * 10) / 10) + " h across " + n + " week" + (n === 1 ? "" : "s") +
          " · " + (Math.round(planned * 10) / 10) + " h target for those weeks."
        : "No hours logged yet.";
    }

    function applyDash() {
      M.applyToData(data, activities, hoursMap, targetsMap);
      if (window.caseRender) window.caseRender(data);
    }

    function renderAll() {
      drawManage();
      drawTargets();
      drawHours();
      applyDash();
    }

    function loadAll(first) {
      Promise.all([
        sb.from("activities").select("*").eq("student_email", email.toLowerCase()),
        sb.from("activity_hours").select("activity_id,week,hours").eq("student_email", email.toLowerCase()),
        sb.from("activity_targets").select("activity_id,week,target").eq("student_email", email.toLowerCase()),
        sb.from("weekly_notes").select("week,note,evidence").eq("student_email", email.toLowerCase())
      ]).then(function (res) {
        data.weeklyNotes = res[3].data || [];
        activities = res[0].data || [];
        hoursMap = {};
        (res[1].data || []).forEach(function (r) { hoursMap[M.key(r.activity_id, r.week)] = r.hours; });
        targetsMap = {};
        (res[2].data || []).forEach(function (r) { targetsMap[M.key(r.activity_id, r.week)] = r.target; });
        renderAll();
      });
    }

    /* ---- manage activities ---- */
    mg.addEventListener("change", function (ev) {
      var el = ev.target;
      if (!el.classList || !el.classList.contains("manage-input")) return;
      var id = el.dataset.id, field = el.dataset.field;
      var act = activities.filter(function (a) { return a.id === id; })[0];
      if (!act) return;
      var val = el.value;
      if (el.type === "number") val = val === "" ? 0 : Number(val);
      if (field === "weekly_target" && val < 0) { val = 0; el.value = "0"; }
      if ((field === "start_week" || field === "end_week") && (val < 1 || val > 53)) {
        val = field === "start_week" ? 1 : 53;
        el.value = String(val);
      }
      var upd = {}; upd[field] = val;
      act[field] = val;
      if (field === "category") {
        act.color = autoColor(val);
        upd.color = act.color;
      }
      var shouldAutofill = field === "weekly_target" || field === "start_week" || field === "end_week";
      if (shouldAutofill) {
        var sw = Math.max(1, Math.min(53, Number(act.start_week) || 1));
        var ew = Math.max(1, Math.min(53, Number(act.end_week) || 53));
        var wt = Number(act.weekly_target) || 0;
        var targetRows = [];
        for (var w = 1; w <= 53; w++) {
          var tv = (w >= sw && w <= ew) ? wt : 0;
          targetsMap[M.key(id, w)] = tv;
          targetRows.push({ student_email: email.toLowerCase(), activity_id: id, week: w, target: tv });
        }
        sb.from("activity_targets").upsert(targetRows, { onConflict: "activity_id,week" }).then(function (res) {
          if (res.error) console.error("target autofill save failed", res.error);
        });
      }
      sb.from("activities").update(upd).eq("id", id).then(function (res) {
        if (res.error) { console.error("activity save failed", res.error); el.style.borderColor = "#be3c3c"; }
        else { el.style.borderColor = ""; }
      });
      renderAll();
    });
    mg.addEventListener("click", function (ev) {
      var t = ev.target;
      if (t.id === "add-activity") {
        var maxSort = 0;
        activities.forEach(function (a) { maxSort = Math.max(maxSort, Number(a.sort) || 0); });
        sb.from("activities").insert({
          student_email: email.toLowerCase(), name: "New activity", category: "Other", color: "gray",
          status: "active", weekly_target: 0, start_week: 1, end_week: 53,
          description: "", next_milestone: "", sort: maxSort + 1
        }).then(function (res) {
          if (res.error) console.error("add activity failed", res.error);
          loadAll(true);
        });
      } else if (t.classList && t.classList.contains("del-activity")) {
        var id = t.dataset.id;
        if (!window.confirm(window.i18nT ? window.i18nT("Delete this activity? Its logged hours and targets will be removed.") : "Delete this activity? Its logged hours and targets will be removed.")) return;
        sb.from("activities").delete().eq("id", id).then(function (res) {
          if (res.error) console.error("delete activity failed", res.error);
          loadAll(true);
        });
      }
    });

    /* ---- target editing ---- */
    ts.addEventListener("change", function (ev) {
      var el = ev.target;
      if (!el.classList || !el.classList.contains("target-input")) return;
      var actId = el.dataset.activity, wk = Number(el.dataset.week);
      var raw = el.value.trim();
      var val = raw === "" ? 0 : Number(raw);
      if (isNaN(val) || val < 0) { el.value = M.targetFor(activities.filter(function (a) { return a.id === actId; })[0] || {}, wk, targetsMap); return; }
      targetsMap[M.key(actId, wk)] = val;
      sb.from("activity_targets").upsert(
        { student_email: email.toLowerCase(), activity_id: actId, week: wk, target: val },
        { onConflict: "activity_id,week" }
      ).then(function (res) {
        if (res.error) { console.error("target save failed", res.error); el.style.borderColor = "#be3c3c"; }
        else { el.style.borderColor = ""; }
      });
      /* update totals in the two tables without rebuilding the target inputs */
      var row = el.closest("tr");
      var actsT = actsForTargets();
      var tot = 0; actsT.forEach(function (a) { tot += M.targetFor(a, wk, targetsMap); });
      var totCell = row ? row.querySelector('[data-total-week="' + wk + '"]') : null;
      if (totCell) totCell.textContent = tot + " h";
      var hCell = document.querySelector('[data-harget-week="' + wk + '"]');
      drawHours();
      applyDash();
    });

    loadAll(true);
  };
})();
