/* Student Home v2 preview — Home (this week's hours + to-do) and Plan (Activities-driven Gantt).
   Reuses Supabase auth (auth.js) and the hours model (hours.js); does not touch abner.html. */
(function () {
  "use strict";

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function key(id, wk) { return id + "|" + wk; }

  var sb = null, email = "", data = null, acts = [], targetsMap = {}, hoursMap = {};
  var tab = "home", started = false, sig = "", dispWeek = 1, shifted = false, renderCount = 0;

  function weekStart(w) { return new Date(2026, 11, 28 + (w - 1) * 7); }
  function currentWeek() {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var s = new Date(2026, 11, 28);
    var d = Math.floor((today.getTime() - s.getTime()) / 86400000);
    var w = Math.floor(d / 7) + 1;
    if (w < 1) w = 1;
    if (w > 53) w = 53;
    return w;
  }
  function allActs() {
    if (!window.hoursModel) return [];
    return window.hoursModel.sortActs(acts.filter(function (a) { return a.status !== "pending"; }));
  }
  function activeActs() {
    return allActs().filter(function (a) { return a.status === "active"; });
  }
  function tg(a, w) { return window.hoursModel ? window.hoursModel.targetFor(a, w, targetsMap) : 0; }
  function totalFor(list, w) {
    var s = 0;
    list.forEach(function (a) { s += tg(a, w); });
    return s;
  }
  function hrs(actId, w) {
    var v = hoursMap[key(actId, w)];
    return (v === undefined || v === null) ? null : Number(v);
  }
  function planRow(w) {
    var rows = data && data.weeklyPlan || [];
    for (var i = 0; i < rows.length; i++) if (Number(rows[i].week) === w) return rows[i];
    return null;
  }
  function weekOf(w) { var r = planRow(w); return r && r.week_of ? r.week_of : ""; }
  function focusOf(w) { var r = planRow(w); return r && r.focus ? r.focus : ""; }
  function pickWeek(list) {
    var w0 = currentWeek();
    if (totalFor(list, w0) > 0) { dispWeek = w0; shifted = false; return; }
    for (var w = w0 + 1; w <= 53; w++) if (totalFor(list, w) > 0) { dispWeek = w; shifted = true; return; }
    for (var w2 = w0 - 1; w2 >= 1; w2--) if (totalFor(list, w2) > 0) { dispWeek = w2; shifted = true; return; }
    dispWeek = w0; shifted = false;
  }
  function weekLabel(w) { return "Week " + w + (weekOf(w) ? " · " + weekOf(w) : ""); }

  /* ---------- prompts from auth.js (same login, same data) ---------- */
  window.caseBoot = function () {};
  window.initStudentExtras = function () {};
  window.initTranscriptView = function () {};
  window.initHours = function (em, d) {
    email = String(em || "").toLowerCase();
    data = d || {};
    start();
  };

  function start() {
    if (started) return;
    started = true;
    sb = window.supabaseClient;
    if (!sb) return;
    if ($("v2-root")) $("v2-root").innerHTML = '<div class="v2-page"><div class="v2-body"><div class="v2-card" style="margin-top:14px"><h2>Loading…</h2></div></div></div>';
    load(true);
    setInterval(function () { load(false); }, 12000);
  }

  function load(first) {
    Promise.all([
      sb.from("activities").select("*").eq("student_email", email),
      sb.from("activity_hours").select("activity_id,week,hours").eq("student_email", email),
      sb.from("activity_targets").select("activity_id,week,target").eq("student_email", email)
    ]).then(function (res) {
      if (res[0].error && !acts.length) console.error("activities load failed", res[0].error);
      acts = res[0].data || [];
      hoursMap = {};
      (res[1].data || []).forEach(function (r) { hoursMap[key(r.activity_id, r.week)] = r.hours; });
      targetsMap = {};
      (res[2].data || []).forEach(function (r) { targetsMap[key(r.activity_id, r.week)] = r.target; });
      var s = JSON.stringify([
        window.hoursModel.sortActs(acts).map(function (a) { return [a.id, a.name, a.status, a.weekly_target, a.start_week, a.end_week, a.color, a.description, a.next_milestone, a.sort]; }),
        Object.keys(targetsMap).sort().map(function (k) { return [k, targetsMap[k]]; }),
        Object.keys(hoursMap).sort().map(function (k) { return [k, hoursMap[k]]; })
      ]);
      if (first || s !== sig) {
        sig = s;
        render();
      }
    }).catch(function (e) { console.error("v2 load failed", e); });
  }

  function buildGanttActs(list) {
    return list.map(function (a) {
      var targets = [];
      for (var w = 1; w <= 53; w++) targets.push(tg(a, w));
      return {
        id: a.id, name: a.name, color: a.color || "blue", status: a.status || "active",
        description: a.description || "", next: a.next_milestone || "",
        start_week: Number(a.start_week) || 1, end_week: Number(a.end_week) || 53,
        targets: targets, category: a.category || ""
      };
    });
  }

  function render() {
    if (!$("v2-root")) return;
    renderCount += 1;
    var profile = data.profile || {};
    var list = activeActs();
    pickWeek(list);
    var targetW = totalFor(list, dispWeek);
    var rowActs = list.filter(function (a) { return tg(a, dispWeek) > 0; });
    var loggedW = 0;
    rowActs.forEach(function (a) { var v = hrs(a.id, dispWeek); if (v) loggedW += v; });
    var pct = targetW > 0 ? Math.min(100, Math.round(loggedW / targetW * 100)) : 0;

    var name = (profile.name || "—") + (profile.name_zh ? " " + profile.name_zh : "");
    var sub = [profile.grade, profile.school, profile.major, profile.season].filter(Boolean).join(" · ");
    var tocNote = "";
    if (shifted) {
      tocNote = currentWeek() === 1 && dispWeek === 2
        ? "Plan starts Dec 28 — week 1 has no scheduled hours; showing week 2 (Jan 4), the first active week."
        : "Showing the next week with scheduled hours (" + weekLabel(dispWeek) + ").";
    }

    var hoursRows = rowActs.map(function (a) {
      var v = hrs(a.id, dispWeek);
      return '<tr><td><span class="v2-aname">' + esc(a.name) +
        (a.description ? '<small>' + esc(a.description) + '</small>' : '') + '</span></td>' +
        '<td class="c">' + tg(a, dispWeek) + ' h</td>' +
        '<td class="c"><input class="v2-hinput" type="number" min="0" step="0.25" data-activity="' + esc(a.id) +
        '" data-week="' + dispWeek + '" value="' + (v === null ? "" : v) + '"> h</td></tr>';
    }).join("");
    if (!hoursRows) hoursRows = '<tr><td colspan="3" class="v2-empty">No activities are scheduled for this week.</td></tr>';

    var actions = (data.actions || []).slice(0, 8);
    var todoHtml = actions.map(function (a) {
      var st = String(a.status || "").toLowerCase();
      var cls = (st.indexOf("done") >= 0 || st.indexOf("complete") >= 0) ? "done" : (st.indexOf("progress") >= 0 ? "prog" : "");
      return '<li><span class="cb ' + cls + '">' + (cls === "done" ? "✓" : "") + '</span><span class="tx">' + esc(a.action || "") +
        '<span class="own">' + esc(a.owner || "") + ' · ' + esc(a.status || "") + '</span></span>' +
        (a.due ? '<span class="v2-due">' + esc(a.due) + '</span>' : '') + '</li>';
    }).join("");
    if (!todoHtml) todoHtml = '<li class="v2-empty">No open actions.</li>';

    var homePanel =
      '<div class="v2-panel">' +
      '<div class="v2-cols">' +
        '<div class="v2-card">' +
          '<h2>This week\'s hours <span class="v2-hint">' + esc(weekLabel(dispWeek)) + '</span></h2>' +
          (tocNote ? '<div class="v2-note">' + esc(tocNote) + '</div>' : '') +
          '<table class="v2-hrs"><thead><tr><th style="width:46%">Activity</th><th class="c">Target</th><th class="c">Logged</th></tr></thead><tbody>' +
          hoursRows +
          '</tbody></table>' +
          '<div class="v2-totalrow"><span><b>' + (Math.round(loggedW * 10) / 10) + ' h</b> of ' + targetW + ' h</span>' +
          '<span class="v2-pbar"><i style="width:' + pct + '%"></i></span><span>' + pct + '%' +
          (targetW > loggedW ? ' · ' + (Math.round((targetW - loggedW) * 10) / 10) + ' h to go' : '') + '</span></div>' +
          '<div class="v2-links">' +
            '<a href="abner.html">＋ Add reflection <span style="font-weight:400;color:#8b96a5">(current page)</span></a>' +
            '<a href="abner.html">＋ Add other activity <span style="font-weight:400;color:#8b96a5">(current page)</span></a>' +
          '</div>' +
        '</div>' +
        '<div class="v2-card">' +
          '<h2>To-do <span class="v2-hint">from this month\'s actions</span></h2>' +
          '<ul class="v2-todo">' + todoHtml + '</ul>' +
        '</div>' +
      '</div>' +
      '<div class="v2-foot">Home + Plan preview — hours save to the same weekly check-in; reflection, other activities, transcript and snapshots stay on the current dashboard for now. <a href="abner.html" style="color:#2c6c9e;">Current dashboard ↗</a></div>' +
      '</div>';

    var all = allActs();
    var wtRows = list.map(function (a) {
      var vals = [], first = 0, last = 0;
      for (var w = 1; w <= 53; w++) {
        var v = tg(a, w);
        if (v > 0) { vals.push(v); if (!first) first = w; last = w; }
      }
      if (!vals.length) return '';
      var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals);
      var range = mn === mx ? String(mn) : mn + "→" + mx;
      return '<div class="v2-kv"><span>' + esc(a.name) + (first ? ' <span style="color:#8b96a5;font-size:8px;">weeks ' + first + '–' + last + '</span>' : '') +
        '</span><b>' + range + ' h/wk</b></div>';
    }).join("");

    var planPanel =
      '<div class="v2-panel">' +
        '<div class="v2-card">' +
          '<h2>Prep schedule · Dec 2026 – Dec 2027 <span class="v2-hint">from Activities · shaded = exam window</span></h2>' +
          '<div id="gantt" class="gantt"></div>' +
        '</div>' +
        '<div class="v2-cols">' +
          '<div class="v2-card">' +
            '<h2>This week\'s focus</h2>' +
            '<div class="v2-focus">' + esc(focusOf(dispWeek) || "No focus set for this week.") + '</div>' +
            '<div class="v2-kv" style="margin-top:10px"><span>Week</span><b>' + esc(weekLabel(dispWeek)) + '</b></div>' +
            '<div class="v2-kv"><span>Next deadline</span><b>' + esc(profile.next_deadline || "—") + '</b></div>' +
          '</div>' +
          '<div class="v2-card">' +
            '<h2>Weekly targets <span class="v2-hint">this week</span></h2>' +
            (wtRows || '<div class="v2-empty">No weekly targets yet.</div>') +
          '</div>' +
        '</div>' +
      '</div>';

    $("v2-root").innerHTML =
      '<div class="v2-page">' +
        '<header class="v2-top">' +
          '<div class="v2-who">' +
            '<div class="v2-kicker">Student Home · v2 preview</div>' +
            '<h1>' + esc(name) + '</h1>' +
            '<div class="v2-sub">' + esc(sub) + '</div>' +
          '</div>' +
          '<div class="v2-stats">' +
            '<div class="v2-stat"><span class="l">Week</span><span class="v">' + esc(weekLabel(dispWeek)) + '</span></div>' +
            '<div class="v2-stat"><span class="l">This week</span><span class="v">' + (Math.round(loggedW * 10) / 10) + ' / ' + targetW + ' h</span></div>' +
            '<div class="v2-stat"><span class="l">Next deadline</span><span class="v">' + esc(profile.next_deadline || "—") + '</span></div>' +
          '</div>' +
          '<div class="v2-actions">' +
            '<a href="abner.html">Current dashboard ↗</a>' +
            '<button type="button" class="v2-btn" id="v2-signout">Sign out</button>' +
          '</div>' +
        '</header>' +
        '<nav class="v2-tabs">' +
          '<button type="button" class="v2-tab' + (tab === "home" ? " is-on" : "") + '" data-tab="home">Home</button>' +
          '<button type="button" class="v2-tab' + (tab === "plan" ? " is-on" : "") + '" data-tab="plan">Plan</button>' +
          '<span class="v2-tabnote">Preview build — Home + Plan only</span>' +
        '</nav>' +
        '<div class="v2-body">' + (tab === "plan" ? planPanel : homePanel) + '</div>' +
      '</div>';

    if (tab === "plan" && window.caseGantt) {
      window.caseGantt(buildGanttActs(all), data.blackouts || []);
    }
  }

  function onRootClick(ev) {
    var t = ev.target;
    if (t && t.id === "v2-signout") {
      sb.auth.signOut().then(function () { location.reload(); });
      return;
    }
    var tb = t && t.closest ? t.closest(".v2-tab") : null;
    if (tb) {
      var next = tb.getAttribute("data-tab");
      if (next && next !== tab) {
        tab = next;
        render();
        window.scrollTo(0, 0);
      }
    }
  }
  function onRootChange(ev) {
    var inp = ev.target;
    if (!inp || !inp.classList || !inp.classList.contains("v2-hinput")) return;
    var actId = inp.getAttribute("data-activity");
    var wk = Number(inp.getAttribute("data-week"));
    var raw = inp.value.trim();
    var val = raw === "" ? null : Number(raw);
    if (val !== null && (isNaN(val) || val < 0)) { render(); return; }
    if (val === null) delete hoursMap[key(actId, wk)]; else hoursMap[key(actId, wk)] = val;
    sb.from("activity_hours").upsert(
      { student_email: email, activity_id: actId, week: wk, hours: val, updated_at: new Date().toISOString() },
      { onConflict: "activity_id,week" }
    ).then(function (res) {
      if (res.error) { console.error("hours save failed", res.error); inp.style.borderColor = "#be3c3c"; }
    });
    render();
  }

  var root = $("v2-root");
  if (root) {
    root.addEventListener("click", onRootClick);
    root.addEventListener("change", onRootChange);
  }
})();
