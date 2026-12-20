/* Advisor extras: pending suggestions, reflection verification, activity log approval, parent access. */
(function () {
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var inpStyle = "font-size:12px;padding:6px 8px;border:1px solid #d0d7e3;border-radius:7px;font-family:inherit;";
  var btnStyle = "font-size:11px;padding:4px 9px;border:1px solid #d0d7e3;border-radius:7px;background:#fff;color:#1f3a5f;cursor:pointer;";

  window.initAdvisorExtras = function (email, data) {
    var sb = window.supabaseClient;
    if (!sb || !email) return;
    var old = $("ae-extras"); if (old) old.remove();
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
    wrap.id = "ae-extras";
    main.appendChild(wrap);
    wrap.innerHTML =
      '<section class="card" id="ae-kpi"><div class="card-head"><h2>Score cards (KPI)</h2>' +
      '<span class="legend-note">top-of-page score tiles — edit values, add or remove</span></div><div id="ae-kpi-wrap"></div></section>' +
      '<section class="card" id="pending-card"><div class="card-head"><h2>Pending activity suggestions</h2>' +
      '<span class="legend-note">proposed by the student</span></div><div id="pending-wrap"></div></section>' +
      '<section class="card" id="ae-reflection"><div class="card-head"><h2>Weekly reflection &amp; evidence</h2>' +
      '<span class="legend-note">verify each week</span></div><div id="ae-reflection-wrap"></div></section>' +
      '<section class="card" id="ae-log"><div class="card-head"><h2>Other activities</h2>' +
      '<span class="legend-note">one-off entries · approve to include in the record</span></div><div id="ae-log-wrap"></div></section>' +
      '<section class="card" id="ae-parents"><div class="card-head"><h2>Parent access</h2>' +
      '<span class="legend-note">parents get a read-only view</span></div>' +
      '<div style="display:flex;gap:6px;margin-bottom:8px;"><input id="parent-email" placeholder="parent@email.com" style="' + inpStyle + 'width:240px">' +
      '<button type="button" id="parent-add" style="' + inpStyle + 'background:#1f3a5f;color:#fff;border-color:#1f3a5f;cursor:pointer">Add parent</button></div>' +
      '<div id="ae-parents-wrap"></div></section>';

    function drawPending(rows) {
      if (!rows.length) { $("pending-wrap").innerHTML = '<div class="hours-total">No pending suggestions.</div>'; return; }
      $("pending-wrap").innerHTML = '<div class="table-wrap"><table class="hours-table compact">' +
        '<thead><tr><th>Activity</th><th>Category</th><th>Weekly target</th><th>What it is</th><th></th></tr></thead><tbody>' +
        rows.map(function (a) {
          return '<tr><td>' + esc(a.name) + '</td><td>' + esc(a.category || "") + '</td><td>' + (Number(a.weekly_target) || 0) + ' h</td>' +
            '<td>' + esc(a.description || "") + '</td>' +
            '<td><button type="button" class="pending-approve" data-id="' + esc(a.id) + '" style="' + btnStyle + '">Approve</button> ' +
            '<button type="button" class="pending-reject" data-id="' + esc(a.id) + '" style="' + btnStyle + '">Reject</button></td></tr>';
        }).join("") + '</tbody></table></div>';
    }

    function drawReflection(notes) {
      var map = {};
      (notes || []).forEach(function (n) { map[Number(n.week)] = n; });
      $("ae-reflection-wrap").innerHTML = '<div class="table-wrap" style="max-height:300px;overflow:auto;">' +
        '<table class="hours-table compact"><thead><tr><th>Week</th><th>Week of</th><th>Reflection</th><th>Evidence</th><th>Verified</th></tr></thead><tbody>' +
        plan.map(function (p) {
          var n = map[p.week] || {};
          return '<tr data-week="' + p.week + '"><td>' + p.week + '</td><td>' + esc(p.week_of) + '</td>' +
            '<td style="white-space:normal;max-width:420px">' + esc(n.note || "—") + '</td>' +
            '<td>' + esc(n.evidence || "—") + '</td>' +
            '<td><input type="checkbox" class="verified-check" data-week="' + p.week + '"' + (n.verified ? ' checked' : '') + '></td></tr>';
        }).join("") + '</tbody></table></div>';
    }

    function drawLog(rows) {
      if (!rows.length) { $("ae-log-wrap").innerHTML = '<div class="hours-total">No entries yet.</div>'; return; }
      $("ae-log-wrap").innerHTML = '<div class="table-wrap" style="max-height:260px;overflow:auto;"><table class="hours-table compact">' +
        '<thead><tr><th>Date</th><th>Activity</th><th>Category</th><th>Hours</th><th>Role</th><th>Evidence</th><th>Approved</th><th></th></tr></thead><tbody>' +
        rows.map(function (e) {
          return '<tr data-id="' + esc(e.id) + '"><td>' + esc(e.date || "") + '</td><td>' + esc(e.title || "") + '</td><td>' + esc(e.category || "") + '</td>' +
            '<td>' + (e.hours == null ? "" : esc(e.hours)) + '</td><td>' + esc(e.role || "") + '</td><td>' + esc(e.evidence || "") + '</td>' +
            '<td><input type="checkbox" class="log-approve" data-id="' + esc(e.id) + '"' + (e.approved ? ' checked' : '') + '></td>' +
            '<td><button type="button" class="log-del-adv" data-id="' + esc(e.id) + '" style="' + btnStyle + '">Delete</button></td></tr>';
        }).join("") + '</tbody></table></div>';
    }

    function drawParents(rows) {
      if (!rows.length) { $("ae-parents-wrap").innerHTML = '<div class="hours-total">No parent accounts yet.</div>'; return; }
      $("ae-parents-wrap").innerHTML = rows.map(function (p) {
        return '<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;font-size:12px;">' +
          '<span>' + esc(p.email) + '</span><button type="button" class="parent-del" data-email="' + esc(p.email) + '" style="' + btnStyle + '">Remove</button></div>';
      }).join("");
    }


    function saveData() {
      sb.from("students").update({ data: data }).eq("email", email.toLowerCase()).then(function (res) {
        if (res.error) console.error("score save failed", res.error);
      });
    }
    function drawKpi() {
      var k = data.kpis || (data.kpis = []);
      var cols = ["blue", "purple", "green", "amber", "red", "teal", "gray"];
      var rowsHtml = k.map(function (x, i) {
        var opts = cols.map(function (c) { return '<option value="' + c + '"' + (x.color === c ? ' selected' : '') + '>' + c + '</option>'; }).join("");
        return '<tr data-i="' + i + '"><td><input class="kpi-input" data-field="label" value="' + esc(x.label || "") + '" style="' + inpStyle + 'width:120px"></td>' +
          '<td><input class="kpi-input" data-field="value" value="' + esc(x.value == null ? "" : x.value) + '" style="' + inpStyle + 'width:90px"></td>' +
          '<td><input class="kpi-input" data-field="sub" value="' + esc(x.sub == null ? "" : x.sub) + '" style="' + inpStyle + 'width:80px"></td>' +
          '<td><input type="number" min="0" max="1" step="0.01" class="kpi-input" data-field="progress" value="' + (Number(x.progress) || 0) + '" style="' + inpStyle + 'width:70px"></td>' +
          '<td><select class="kpi-input" data-field="color" style="' + inpStyle + 'padding:4px">' + opts + '</select></td>' +
          '<td><button type="button" class="kpi-del" data-i="' + i + '" style="' + btnStyle + '">Delete</button></td></tr>';
      }).join("");
      $("ae-kpi-wrap").innerHTML = '<div class="table-wrap" style="max-height:240px;overflow:auto;"><table class="hours-table compact"><thead><tr><th>Label</th><th>Value</th><th>Sub</th><th>Progress (0–1)</th><th>Color</th><th></th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div>' +
        '<div style="margin-top:8px;"><button type="button" id="ae-kpi-add" style="' + btnStyle + '">+ Add score card</button></div>';
    }
    function ensureKpis() {
      var k = data.kpis || (data.kpis = []);
      function has(re) { return k.some(function (x) { return re.test(String(x.label || "")); }); }
      var changed = false;
      if (!has(/ielts/i)) { k.push({ label: "IELTS", value: "—", sub: "/ 9.0", progress: 0, color: "teal" }); changed = true; }
      if (!has(/a-?level/i)) { k.push({ label: "A-Level", value: "—", sub: "predicted", progress: 0, color: "purple" }); changed = true; }
      if (changed) saveData();
    }

    function loadPending() {
      sb.from("activities").select("*").eq("student_email", email.toLowerCase()).eq("status", "pending").then(function (res) {
        drawPending(res.data || []);
      });
    }
    function loadNotes() {
      sb.from("weekly_notes").select("*").eq("student_email", email.toLowerCase()).then(function (res) {
        drawReflection(res.data || []);
      });
    }
    function loadLogs() {
      sb.from("activity_log").select("*").eq("student_email", email.toLowerCase()).order("created_at", { ascending: false }).then(function (res) {
        drawLog(res.data || []);
      });
    }
    function loadParents() {
      sb.from("parents").select("email").eq("student_email", email.toLowerCase()).then(function (res) {
        drawParents(res.data || []);
      });
    }

    $("pending-wrap").addEventListener("click", function (ev) {
      var t = ev.target;
      if (t.classList.contains("pending-approve")) {
        sb.from("activities").update({ status: "active", created_by: "advisor" }).eq("id", t.dataset.id).then(function (res) {
          if (res.error) { console.error("approve failed", res.error); return; }
          if (window.initAdvisorHours) window.initAdvisorHours(email, data);
          loadPending();
        });
      } else if (t.classList.contains("pending-reject")) {
        sb.from("activities").delete().eq("id", t.dataset.id).then(function (res) {
          if (res.error) console.error("reject failed", res.error);
          loadPending();
        });
      }
    });

    $("ae-reflection-wrap").addEventListener("change", function (ev) {
      var el = ev.target;
      if (!el.classList.contains("verified-check")) return;
      var wk = Number(el.dataset.week);
      sb.from("weekly_notes").upsert(
        { student_email: email.toLowerCase(), week: wk, verified: el.checked, updated_at: new Date().toISOString() },
        { onConflict: "student_email,week" }
      ).then(function (res) {
        if (res.error) console.error("verify save failed", res.error);
      });
    });

    $("ae-log-wrap").addEventListener("change", function (ev) {
      var el = ev.target;
      if (!el.classList.contains("log-approve")) return;
      sb.from("activity_log").update({ approved: el.checked }).eq("id", el.dataset.id).then(function (res) {
        if (res.error) console.error("approve log failed", res.error);
      });
    });
    $("ae-log-wrap").addEventListener("click", function (ev) {
      var el = ev.target;
      if (!el.classList.contains("log-del-adv")) return;
      sb.from("activity_log").delete().eq("id", el.dataset.id).then(function (res) {
        if (res.error) console.error("delete log failed", res.error);
        loadLogs();
      });
    });

    $("parent-add").addEventListener("click", function () {
      var pe = $("parent-email").value.trim().toLowerCase();
      if (!pe) { $("parent-email").focus(); return; }
      sb.from("parents").insert({ email: pe, student_email: email.toLowerCase() }).then(function (res) {
        if (res.error) { console.error("add parent failed", res.error); return; }
        $("parent-email").value = "";
        loadParents();
      });
    });
    $("ae-parents-wrap").addEventListener("click", function (ev) {
      var el = ev.target;
      if (!el.classList.contains("parent-del")) return;
      sb.from("parents").delete().eq("email", el.dataset.email).then(function (res) {
        if (res.error) console.error("remove parent failed", res.error);
        loadParents();
      });
    });

    ensureKpis(); drawKpi();

    $("ae-kpi-wrap").addEventListener("change", function (ev) {
      var el = ev.target;
      if (!el.classList.contains("kpi-input")) return;
      var tr = el.closest("tr");
      var i = Number(tr.dataset.i);
      var field = el.dataset.field;
      var v = el.value;
      if (field === "progress") v = Math.max(0, Math.min(1, Number(v) || 0));
      data.kpis[i][field] = v;
      saveData();
      if (window.caseRender) window.caseRender(data);
    });
    $("ae-kpi-wrap").addEventListener("click", function (ev) {
      var t = ev.target;
      if (t.id === "ae-kpi-add") {
        data.kpis.push({ label: "New score", value: "—", sub: "", progress: 0, color: "blue" });
        saveData(); drawKpi();
      } else if (t.classList.contains("kpi-del")) {
        data.kpis.splice(Number(t.dataset.i), 1);
        saveData(); drawKpi(); if (window.caseRender) window.caseRender(data);
      }
    });

    loadPending(); loadNotes(); loadLogs(); loadParents();
  };
})();
