/* Weekly check-in (student): dynamic activities, per-activity hours and targets, saved to Supabase. */
(function () {
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function num(v) { return (v === null || v === undefined || v === "") ? null : Number(v); }
  function key(id, week) { return id + "|" + week; }

  function sortActs(acts) {
    return acts.slice().sort(function (a, b) {
      var sa = Number(a.sort) || 0, sb = Number(b.sort) || 0;
      if (sa !== sb) return sa - sb;
      return String(a.name || "").localeCompare(String(b.name || ""));
    });
  }

  function targetFor(act, week, targetsMap) {
    var k = key(act.id, week);
    if (targetsMap && Object.prototype.hasOwnProperty.call(targetsMap, k)) return Number(targetsMap[k]) || 0;
    var sw = Number(act.start_week) || 1, ew = Number(act.end_week) || 53;
    if (week < sw || week > ew) return 0;
    return Number(act.weekly_target) || 0;
  }

  function totalTarget(acts, week, targetsMap) {
    var s = 0;
    (acts || []).forEach(function (a) { s += targetFor(a, week, targetsMap); });
    return s;
  }

  function hoursFor(hoursMap, actId, week) {
    var v = hoursMap ? hoursMap[key(actId, week)] : null;
    return v === null || v === undefined ? null : Number(v);
  }

  function applyToData(data, activities, hoursMap, targetsMap) {
    if (!data) return;
    var acts = sortActs(activities || []);
    /* activity rows for the Gantt (start/end and per-week targets) */
    data.ganttActs = acts.map(function (a) {
      var targets = [];
      var loggedArr = [];
      for (var gw = 1; gw <= 53; gw++) {
        targets.push(targetFor(a, gw, targetsMap));
        var gv = hoursFor(hoursMap, a.id, gw);
        loggedArr.push(gv === null ? null : gv);
      }
      return {
        id: a.id, name: a.name, color: a.color || "blue", status: a.status || "active",
        description: a.description || "", next: a.next_milestone || "",
        start_week: Number(a.start_week) || 1, end_week: Number(a.end_week) || 53,
        targets: targets, logged: loggedArr, category: a.category || ""
      };
    });
    /* track bars */
    data.tracks = acts.filter(function (a) { return a.status !== "completed"; }).map(function (a) {
      var logged = 0, planned = 0;
      for (var w = 1; w <= 53; w++) {
        var tg = targetFor(a, w, targetsMap);
        if (tg > 0) {
          planned += tg;
          var h = hoursFor(hoursMap, a.id, w);
          if (h) logged += h;
        }
      }
      return {
        name: a.name,
        detail: a.description || a.category || "",
        color: a.color || "blue",
        next: a.next_milestone || "",
        latest: planned > 0
          ? "Logged " + (Math.round(logged * 10) / 10) + " h of " + (Math.round(planned * 10) / 10) + " h planned"
          : "",
        progress: planned > 0 ? Math.min(1, logged / planned) : 0
      };
    });
    /* weekly chart (first 8 weeks in data.weekly) */
    var active = acts.filter(function (a) { return a.status === "active"; });
    (data.weekly || []).forEach(function (w) {
      var wk = Number(w.week);
      w.target = totalTarget(active, wk, targetsMap);
      var sum = 0;
      acts.forEach(function (a) {
        var h = hoursFor(hoursMap, a.id, wk);
        if (h) sum += h;
      });
      w.hours = sum;
    });
    /* compact weekly totals for the auto risk engine */
    data.weekLog = [];
    for (var rw = 1; rw <= 53; rw++) {
      var rT = 0, rL = 0;
      active.forEach(function (a) {
        rT += targetFor(a, rw, targetsMap);
        var rh = hoursFor(hoursMap, a.id, rw);
        if (rh) rL += rh;
      });
      data.weekLog.push({ week: rw, target: rT, logged: rL });
    }
  }

  window.hoursModel = {
    esc: esc, num: num, key: key, sortActs: sortActs,
    targetFor: targetFor, totalTarget: totalTarget, hoursFor: hoursFor, applyToData: applyToData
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
    main.appendChild(sec);

    var activities = [];
    var hoursMap = {};
    var targetsMap = {};
    var signature = "";

    function activeActs() { return sortActs(activities.filter(function (a) { return a.status === "active"; })); }

    function renderCard() {
      var acts = activeActs();
      var heads = acts.map(function (a) { return '<th>' + esc(a.name) + '</th>'; }).join("");
      var rows = plan.map(function (p) {
        var wk = p.week;
        var tg = totalTarget(acts, wk, targetsMap);
        var cells = acts.map(function (a) {
          var tv = targetFor(a, wk, targetsMap);
          var off = tv <= 0;
          var v = off ? null : hoursFor(hoursMap, a.id, wk);
          return '<td><input type="number" min="0" step="0.25" class="hours-input' + (off ? ' is-off' : '') +
            '" data-week="' + wk + '" data-activity="' + esc(a.id) + '" value="' + (v === null ? "" : v) +
            '"' + (off ? ' disabled placeholder="–"' : '') + ' title="target ' + tv + ' h"></td>';
        }).join("");
        return '<tr data-week="' + wk + '"><td>' + wk + '</td><td>' + esc(p.week_of) + '</td><td>' + esc(p.focus) + '</td>' +
          '<td>' + tg + ' h</td>' + cells + '</tr>';
      }).join("");
      sec.innerHTML = '<div class="card-head"><h2>Weekly check-in · hours completed</h2>' +
        '<span class="legend-note">saved automatically</span></div>' +
        '<div class="table-wrap" style="max-height:400px;overflow:auto;">' +
        '<table class="hours-table compact"><thead><tr><th>Week</th><th>Week of</th><th>Focus</th><th>Target</th>' +
        heads + '</tr></thead><tbody id="hours-body">' + rows + '</tbody></table></div>' +
        '<div id="hours-total" class="hours-total"></div>';
      totals();
    }

    function totals() {
      var acts = activeActs();
      var logged = 0, planned = 0, n = 0;
      plan.forEach(function (p) {
        var wk = p.week;
        var wl = 0, any = false;
        acts.forEach(function (a) {
          var tg = targetFor(a, wk, targetsMap);
          if (tg <= 0) return;
          var h = hoursFor(hoursMap, a.id, wk);
          if (h) { wl += h; any = true; }
        });
        if (any) { logged += wl; planned += totalTarget(acts, wk, targetsMap); n++; }
      });
      var el = $("hours-total");
      if (el) el.textContent = n
        ? "Logged " + (Math.round(logged * 10) / 10) + " h across " + n + " week" + (n === 1 ? "" : "s") +
          " · " + (Math.round(planned * 10) / 10) + " h target for those weeks."
        : "Enter hours for any activity and week — saved automatically for your advisor.";
    }

    function refreshDash() {
      applyToData(data, activities, hoursMap, targetsMap);
      if (window.caseRender) window.caseRender(data);
      totals();
    }

    function normalise() {
      signature = JSON.stringify([
        sortActs(activities).map(function (a) { return [a.id, a.name, a.status, a.weekly_target, a.start_week, a.end_week, a.sort, a.color, a.description, a.next_milestone]; }),
        Object.keys(targetsMap).sort().map(function (k) { return [k, targetsMap[k]]; })
      ]);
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
        (res[1].data || []).forEach(function (r) { hoursMap[key(r.activity_id, r.week)] = r.hours; });
        targetsMap = {};
        (res[2].data || []).forEach(function (r) { targetsMap[key(r.activity_id, r.week)] = r.target; });
        var sig = JSON.stringify([
          sortActs(activities).map(function (a) { return [a.id, a.name, a.status, a.weekly_target, a.start_week, a.end_week, a.sort, a.color, a.description, a.next_milestone]; }),
          Object.keys(targetsMap).sort().map(function (k) { return [k, targetsMap[k]]; }),
          (res[3].data || []).map(function (r) { return [r.week, (r.note || "").length, (r.evidence || "").length]; }).sort(function (a, b) { return a[0] - b[0]; })
        ]);
        if (first || sig !== signature) {
          signature = sig;
          renderCard();
          refreshDash();
        }
      });
    }

    sec.addEventListener("change", function (ev) {
      var inp = ev.target;
      if (!inp.classList.contains("hours-input") || inp.disabled) return;
      var wk = Number(inp.dataset.week);
      var actId = inp.dataset.activity;
      var raw = inp.value.trim();
      var val = raw === "" ? null : Number(raw);
      if (val !== null && (isNaN(val) || val < 0)) {
        inp.value = hoursFor(hoursMap, actId, wk) || "";
        return;
      }
      if (val === null) delete hoursMap[key(actId, wk)]; else hoursMap[key(actId, wk)] = val;
      sb.from("activity_hours").upsert(
        { student_email: email.toLowerCase(), activity_id: actId, week: wk, hours: val, updated_at: new Date().toISOString() },
        { onConflict: "activity_id,week" }
      ).then(function (res) {
        if (res.error) { console.error("hours save failed", res.error); inp.style.borderColor = "#be3c3c"; }
        else { inp.style.borderColor = ""; }
      });
      refreshDash();
    });

    loadAll(true);
    setInterval(function () { loadAll(false); }, 12000);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) loadAll(false); });
  };
})();
