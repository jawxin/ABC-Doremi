/* Student extras: weekly reflection + evidence, one-off activity log, suggest an activity, in-app reminder. */
(function () {
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var PLAN_START = new Date(2026, 11, 28);
  function currentWeek() {
    var now = new Date(); now.setHours(0, 0, 0, 0);
    var d = Math.floor((now - PLAN_START) / (7 * 86400000)) + 1;
    return (d >= 1 && d <= 53) ? d : 0;
  }

  window.initStudentExtras = function (email, data) {
    var sb = window.supabaseClient;
    if (!sb || !email || $("se-extras")) return;
    var main = document.querySelector("main.page");
    var plan = (data && data.weeklyPlan) || [];
    if (!plan.length) {
      plan = ((data && data.weekly) || []).map(function (w, i) {
        return { week: i + 1, week_of: w.week_of, focus: w.note, target: w.target };
      });
    }

    var host = document.querySelector(".data-actions");
    if (host && !$("print-btn")) {
      var pb = document.createElement("button");
      pb.id = "print-btn"; pb.type = "button"; pb.textContent = "Print / Save PDF";
      pb.style.cssText = "background:transparent;border:1px solid rgba(255,255,255,.35);color:#e6eef8;border-radius:7px;font-size:11px;padding:6px 10px;cursor:pointer;margin-right:10px;";
      pb.addEventListener("click", function () { window.print(); });
      host.insertBefore(pb, host.firstChild);
    }

    var wrap = document.createElement("div");
    wrap.id = "se-extras";
    main.appendChild(wrap);
    wrap.innerHTML =
      '<section class="card" id="reflection-card"><div class="card-head"><h2>Weekly reflection &amp; evidence</h2>' +
      '<span class="legend-note">saved automatically · your advisor verifies</span></div><div id="reflection-wrap"></div></section>' +
      '<section class="card" id="log-card"><div class="card-head"><h2>Other activities</h2>' +
      '<span class="legend-note">anything you did that isn\'t a weekly activity — saved for your record</span></div>' +
      '<div id="log-form" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;"></div>' +
      '<div id="log-wrap"></div></section>' +
      '<section class="card" id="suggest-card"><div class="card-head"><h2>Suggest an activity</h2>' +
      '<span class="legend-note">your advisor approves it before it becomes a track</span></div>' +
      '<div id="suggest-form" style="display:flex;flex-wrap:wrap;gap:6px;"></div>' +
      '<div id="suggest-msg" class="hours-total"></div></section>';

    var inpStyle = "font-size:12px;padding:6px 8px;border:1px solid #d0d7e3;border-radius:7px;font-family:inherit;";
    function field(id, ph, w) { return '<input id="' + id + '" placeholder="' + ph + '" style="' + inpStyle + 'width:' + w + 'px">'; }

    /* ---------- reflection & evidence ---------- */
    function drawReflection(notes) {
      var map = {};
      (notes || []).forEach(function (n) { map[Number(n.week)] = n; });
      var rows = plan.map(function (p) {
        var n = map[p.week] || {};
        return '<tr data-week="' + p.week + '"><td>' + p.week + '</td><td>' + esc(p.week_of) + '</td>' +
          '<td><input class="hours-input note-input" data-week="' + p.week + '" data-field="note" value="' + esc(n.note || "") + '" style="width:340px"></td>' +
          '<td><input class="hours-input note-input" data-week="' + p.week + '" data-field="evidence" value="' + esc(n.evidence || "") + '" placeholder="link or note" style="width:200px"></td></tr>';
      }).join("");
      $("reflection-wrap").innerHTML = '<div class="table-wrap" style="max-height:300px;overflow:auto;">' +
        '<table class="hours-table compact"><thead><tr><th>Week</th><th>Week of</th><th>Reflection</th><th>Evidence</th></tr></thead>' +
        '<tbody>' + rows + '</tbody></table></div>';
      $("reflection-wrap").addEventListener("change", function (ev) {
        var el = ev.target;
        if (!el.classList.contains("note-input")) return;
        var tr = el.closest("tr");
        var wk = Number(tr.dataset.week);
        var note = tr.querySelector('[data-field="note"]').value;
        var evidence = tr.querySelector('[data-field="evidence"]').value;
        sb.from("weekly_notes").upsert(
          { student_email: email.toLowerCase(), week: wk, note: note, evidence: evidence, updated_at: new Date().toISOString() },
          { onConflict: "student_email,week" }
        ).then(function (res) {
          if (res.error) { console.error("note save failed", res.error); el.style.borderColor = "#be3c3c"; }
          else { el.style.borderColor = ""; }
        });
      });
    }

    /* ---------- other activities log ---------- */
    function drawLog(entries) {
      if (!entries.length) { $("log-wrap").innerHTML = '<div class="hours-total">Nothing added yet.</div>'; return; }
      var rows = entries.map(function (e) {
        return '<tr data-id="' + esc(e.id) + '"><td>' + esc(e.date || "") + '</td><td>' + esc(e.title || "") + '</td><td>' + esc(e.category || "") + '</td>' +
          '<td>' + (e.hours == null ? "" : esc(e.hours)) + '</td><td>' + esc(e.role || "") + '</td><td>' + esc(e.evidence || "") + '</td>' +
          '<td>' + (e.approved ? "Approved" : "Awaiting advisor") + '</td>' +
          '<td><button type="button" class="log-del" data-id="' + esc(e.id) + '" style="font-size:11px;padding:3px 8px;border:1px solid #d0d7e3;border-radius:6px;background:#fff;cursor:pointer">Delete</button></td></tr>';
      }).join("");
      $("log-wrap").innerHTML = '<div class="table-wrap" style="max-height:280px;overflow:auto;"><table class="hours-table compact">' +
        '<thead><tr><th>Date</th><th>Activity</th><th>Category</th><th>Hours</th><th>Role</th><th>Evidence</th><th>Status</th><th></th></tr></thead>' +
        '<tbody>' + rows + '</tbody></table></div>';
    }
    function loadLog() {
      sb.from("activity_log").select("*").eq("student_email", email.toLowerCase()).order("created_at", { ascending: false }).then(function (res) {
        drawLog(res.data || []);
      });
    }
    $("log-form").innerHTML = field("log-date", "Date (e.g. Mar 2027)", 110) + field("log-title", "Activity title", 190) +
      field("log-cat", "Category", 110) + field("log-hours", "Hours", 60) + field("log-role", "Role", 100) +
      field("log-evid", "Evidence link", 160) +
      '<button type="button" id="log-add" style="' + inpStyle + 'background:#1f3a5f;color:#fff;border-color:#1f3a5f;cursor:pointer">Add</button>';
    $("log-form").addEventListener("click", function (ev) {
      if (ev.target.id !== "log-add") return;
      var title = $("log-title").value.trim();
      if (!title) { $("log-title").focus(); return; }
      sb.from("activity_log").insert({
        student_email: email.toLowerCase(),
        date: $("log-date").value.trim(),
        title: title,
        category: $("log-cat").value.trim(),
        hours: $("log-hours").value.trim() === "" ? null : Number($("log-hours").value),
        role: $("log-role").value.trim(),
        evidence: $("log-evid").value.trim(),
        approved: false
      }).then(function (res) {
        if (res.error) { console.error("log add failed", res.error); $("suggest-msg").textContent = "Could not add: " + (res.error.message || "error"); return; }
        ["log-date", "log-title", "log-cat", "log-hours", "log-role", "log-evid"].forEach(function (id) { $(id).value = ""; });
        loadLog();
      });
    });
    $("log-wrap").addEventListener("click", function (ev) {
      if (!ev.target.classList.contains("log-del")) return;
      sb.from("activity_log").delete().eq("id", ev.target.dataset.id).then(function (res) {
        if (res.error) console.error("log delete failed", res.error);
        loadLog();
      });
    });

    /* ---------- suggest an activity ---------- */
    $("suggest-form").innerHTML = field("sug-name", "Activity name", 160) + field("sug-cat", "Category", 100) +
      field("sug-hours", "Weekly hours", 80) + field("sug-desc", "What it is", 240) +
      '<button type="button" id="sug-send" style="' + inpStyle + 'background:#1f3a5f;color:#fff;border-color:#1f3a5f;cursor:pointer">Send suggestion</button>';
    $("suggest-form").addEventListener("click", function (ev) {
      if (ev.target.id !== "sug-send") return;
      var name = $("sug-name").value.trim();
      if (!name) { $("sug-name").focus(); return; }
      sb.from("activities").select("sort").eq("student_email", email.toLowerCase()).then(function (r) {
        var maxSort = 0;
        (r.data || []).forEach(function (a) { maxSort = Math.max(maxSort, Number(a.sort) || 0); });
        return sb.from("activities").insert({
          student_email: email.toLowerCase(), name: name, category: $("sug-cat").value.trim(),
          color: "blue", status: "pending", weekly_target: $("sug-hours").value.trim() === "" ? 0 : Number($("sug-hours").value),
          start_week: 1, end_week: 53, description: $("sug-desc").value.trim(), next_milestone: "",
          sort: maxSort + 1, created_by: "student"
        });
      }).then(function (res) {
        if (res && res.error) { $("suggest-msg").textContent = "Could not send: " + (res.error.message || res.error); return; }
        ["sug-name", "sug-cat", "sug-hours", "sug-desc"].forEach(function (id) { $(id).value = ""; });
        $("suggest-msg").textContent = "Suggestion sent — your advisor will approve it.";
      });
    });

    /* ---------- in-app reminder for this week ---------- */
    var wk = currentWeek();
    if (wk) {
      Promise.all([
        sb.from("activities").select("id,status").eq("student_email", email.toLowerCase()),
        sb.from("activity_targets").select("activity_id,target").eq("student_email", email.toLowerCase()).eq("week", wk),
        sb.from("activity_hours").select("hours").eq("student_email", email.toLowerCase()).eq("week", wk)
      ]).then(function (res) {
        var active = {};
        (res[0].data || []).forEach(function (a) { if (a.status === "active") active[a.id] = 1; });
        var hasTarget = (res[1].data || []).some(function (t) { return active[t.activity_id] && Number(t.target) > 0; });
        var logged = (res[2].data || []).some(function (h) { return h.hours != null && Number(h.hours) > 0; });
        if (hasTarget && !logged) {
          var b = document.createElement("div");
          b.className = "card"; b.id = "reminder-banner";
          b.style.cssText = "border-left:4px solid #c48a12;background:#fdf7e7;font-size:13px;";
          b.textContent = "Reminder: this week's hours are not logged yet — scroll down to Weekly check-in.";
          main.insertBefore(b, main.firstChild);
        }
      });
    }

    /* ---------- load ---------- */
    sb.from("weekly_notes").select("*").eq("student_email", email.toLowerCase()).then(function (res) {
      drawReflection(res.data || []);
    });
    loadLog();
  };
})();
