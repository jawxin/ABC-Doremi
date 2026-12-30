/* Advisor: edit milestone content + mark completed and record completion date. */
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
      if (!m.color) m.color = "amber";
      return m;
    });
  }

  window.initMilestoneAdmin = function (email, data) {
    var sb = window.supabaseClient;
    var main = document.querySelector("main.page");
    if (!sb || !main || !email || !data) return;
    var old = $("milestone-admin-card"); if (old) old.remove();
    normalise(data);

    var COLORS = ["amber", "blue", "purple", "green", "red", "teal"];
    var btnStyle = "font-size:11px;padding:4px 9px;border:1px solid #d0d7e3;border-radius:7px;background:#fff;color:#9a3c3c;cursor:pointer;";

    var sec = document.createElement("section");
    sec.className = "card";
    sec.id = "milestone-admin-card";

    function draw() {
      var rows = (data.milestones || []).map(function (m, i) {
        var done = m.status === "completed";
        var colorOpts = COLORS.map(function (c) {
          return '<option value="' + c + '"' + ((m.color || "amber") === c ? " selected" : "") + '>' + c + '</option>';
        }).join("");
        return '<tr data-i="' + i + '" class="' + (done ? "is-completed" : "") + '">' +
          '<td><input type="text" class="ms-input ms-original-date" data-i="' + i + '" value="' + esc(m.date || "") + '" style="width:92px"></td>' +
          '<td><input type="text" class="ms-input ms-label" data-i="' + i + '" value="' + esc(m.label || "") + '" style="width:270px"></td>' +
          '<td><select class="ms-input ms-color" data-i="' + i + '" style="width:86px">' + colorOpts + '</select></td>' +
          '<td><select class="ms-input ms-status" data-i="' + i + '" style="width:100px">' +
            '<option value="upcoming"' + (done ? "" : " selected") + '>Upcoming</option>' +
            '<option value="completed"' + (done ? " selected" : "") + '>Completed</option>' +
          '</select></td>' +
          '<td><input type="date" class="ms-input ms-date" data-i="' + i + '" value="' + esc(m.completed_on || "") + '"' + (done ? "" : " disabled") + ' style="width:132px"></td>' +
          '<td><button type="button" class="ms-del" data-i="' + i + '" style="' + btnStyle + '">Delete</button></td>' +
          '</tr>';
      }).join("");
      sec.innerHTML =
        '<div class="card-head"><h2>Milestone history</h2>' +
        '<span class="legend-note">edit content · mark completed · completed milestones move to Past milestones</span></div>' +
        '<div class="table-wrap" style="max-height:420px;overflow:auto;">' +
        '<table class="hours-table compact ms-history-table"><thead><tr>' +
        '<th>Milestone date</th><th>Milestone</th><th>Color</th><th>Status</th><th>Completion date</th><th></th>' +
        '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
        '<div style="margin-top:8px;"><button type="button" class="ms-add" style="font-size:11px;padding:5px 10px;border:1px solid #d0d7e3;border-radius:7px;background:#fff;color:#1f3a5f;cursor:pointer;">+ Add milestone</button></div>' +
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
      if (el.classList.contains("ms-original-date")) {
        m.date = el.value;
        save();
      } else if (el.classList.contains("ms-label")) {
        m.label = el.value;
        save();
      } else if (el.classList.contains("ms-color")) {
        m.color = el.value || "amber";
        save();
        draw();
      } else if (el.classList.contains("ms-status")) {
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

    sec.addEventListener("click", function (ev) {
      var el = ev.target;
      if (!el || !el.classList) return;
      if (el.classList.contains("ms-add")) {
        data.milestones = data.milestones || [];
        data.milestones.push({ date: "", label: "New milestone", color: "amber", status: "upcoming", completed_on: "" });
        save();
        draw();
        var inputs = sec.querySelectorAll(".ms-label");
        if (inputs.length) inputs[inputs.length - 1].focus();
      } else if (el.classList.contains("ms-del")) {
        var i = Number(el.dataset.i);
        var q = window.i18nT ? window.i18nT("Delete this milestone?") : "Delete this milestone?";
        if (!window.confirm(q)) return;
        data.milestones.splice(i, 1);
        save();
        draw();
      }
    });

    main.appendChild(sec);
    draw();
    if (window.applyDashboardLayout) window.applyDashboardLayout();
  };
})();
