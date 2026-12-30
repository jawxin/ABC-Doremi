/* Advisor: mark milestones completed and record the completion date. */
(function () {
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function pad(n) { return n < 10 ? "0" + n : String(n); }
  function todayIso() {
    var d = new Date();
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }
  function normalise(data) {
    data.milestones = (data.milestones || []).map(function (m) {
      if (!m || typeof m !== "object") return m;
      var st = String(m.status || "").toLowerCase();
      if (st !== "completed" && st !== "upcoming") st = m.completed_on ? "completed" : "upcoming";
      m.status = st;
      if (typeof m.completed_on !== "string") m.completed_on = m.completed_on ? String(m.completed_on) : "";
      return m;
    });
  }

  window.initMilestoneAdmin = function (email, data) {
    var sb = window.supabaseClient;
    var main = document.querySelector("main.page");
    if (!sb || !main || !email || !data) return;
    var old = $("milestone-admin-card"); if (old) old.remove();
    normalise(data);

    var sec = document.createElement("section");
    sec.className = "card";
    sec.id = "milestone-admin-card";

    function draw() {
      var rows = (data.milestones || []).map(function (m, i) {
        var done = m.status === "completed";
        return '<tr data-i="' + i + '" class="' + (done ? "is-completed" : "") + '">' +
          '<td>' + esc(m.date || "") + '</td>' +
          '<td>' + esc(m.label || "") + '</td>' +
          '<td><select class="ms-status" data-i="' + i + '">' +
            '<option value="upcoming"' + (done ? "" : " selected") + '>Upcoming</option>' +
            '<option value="completed"' + (done ? " selected" : "") + '>Completed</option>' +
          '</select></td>' +
          '<td><input type="date" class="ms-date" data-i="' + i + '" value="' + esc(m.completed_on || "") + '"' + (done ? "" : " disabled") + '></td>' +
          '</tr>';
      }).join("");
      sec.innerHTML =
        '<div class="card-head"><h2>Milestone history</h2>' +
        '<span class="legend-note">mark completed · the student sees completed milestones under Past milestones</span></div>' +
        '<div class="table-wrap" style="max-height:380px;overflow:auto;">' +
        '<table class="hours-table compact ms-history-table"><thead><tr>' +
        '<th>Milestone date</th><th>Milestone</th><th>Status</th><th>Completion date</th>' +
        '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
        '<div class="hours-total">Changes save automatically to this student.</div>';
    }

    function save() {
      sb.from("students").update({ data: data }).eq("email", email.toLowerCase()).then(function (res) {
        if (res.error) console.error("milestone save failed", res.error);
      });
      if (window.caseRender) window.caseRender(data);
    }

    sec.addEventListener("change", function (ev) {
      var el = ev.target;
      if (!el || !el.classList) return;
      var i = Number(el.dataset.i);
      var m = (data.milestones || [])[i];
      if (!m) return;
      if (el.classList.contains("ms-status")) {
        if (el.value === "completed") {
          m.status = "completed";
          if (!m.completed_on) m.completed_on = todayIso();
        } else {
          m.status = "upcoming";
          m.completed_on = "";
        }
        save();
        draw();
      } else if (el.classList.contains("ms-date")) {
        m.completed_on = el.value || (m.status === "completed" ? todayIso() : "");
        save();
        draw();
      }
    });

    main.appendChild(sec);
    draw();
    if (window.applyDashboardLayout) window.applyDashboardLayout();
  };
})();
