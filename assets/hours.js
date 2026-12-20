/* Weekly check-in: hours completed, saved to Supabase for the signed-in student. */
(function () {
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  window.initHours = function (email, data) {
    var sb = window.supabaseClient;
    if (!sb) return;
    var plan = (data && data.weeklyPlan) || [];
    if (!plan.length) {
      plan = ((data && data.weekly) || []).map(function (w, i) {
        return { week: i + 1, week_of: w.week_of, focus: w.note, target: w.target };
      });
    }
    if (!plan.length || $("hours-card")) return;

    var main = document.querySelector("main.page");
    var sec = document.createElement("section");
    sec.className = "card";
    sec.id = "hours-card";
    sec.innerHTML = '<div class="card-head"><h2>Weekly check-in · hours completed</h2>' +
      '<span class="legend-note">saved automatically</span></div>' +
      '<div class="table-wrap" style="max-height:380px;overflow:auto;">' +
      '<table class="hours-table"><thead><tr><th>Week</th><th>Week of</th><th>Focus</th><th>Target</th><th>Hours completed</th></tr></thead>' +
      '<tbody id="hours-body"></tbody></table></div>' +
      '<div id="hours-total" class="hours-total"></div>';
    main.appendChild(sec);

    var actual = {};
    var tbody = $("hours-body");
    tbody.innerHTML = plan.map(function (w) {
      return '<tr data-week="' + w.week + '"><td>' + w.week + '</td><td>' + esc(w.week_of) + '</td><td>' + esc(w.focus) + '</td>' +
        '<td>' + (w.target || 0) + ' h</td>' +
        '<td><input type="number" min="0" step="0.5" class="hours-input" data-week="' + w.week + '" value=""></td></tr>';
    }).join("");

    function totalLine() {
      var sum = 0, tgt = 0, n = 0;
      plan.forEach(function (w) {
        var v = actual[w.week];
        if (v !== undefined && v !== null && v !== "") {
          sum += Number(v) || 0;
          tgt += Number(w.target) || 0;
          n++;
        }
      });
      $("hours-total").textContent = n
        ? "Logged " + n + " week" + (n === 1 ? "" : "s") + " · " + (Math.round(sum * 10) / 10) + " h of " + tgt + " h target."
        : "Enter hours for any week — saved to your dashboard for your advisor.";
    }

    function fillInputs() {
      tbody.querySelectorAll("input").forEach(function (inp) {
        var v = actual[inp.dataset.week];
        inp.value = (v === undefined || v === null) ? "" : v;
      });
      totalLine();
    }

    tbody.addEventListener("change", function (ev) {
      var inp = ev.target;
      if (!inp.classList.contains("hours-input")) return;
      var wk = parseInt(inp.dataset.week, 10);
      var raw = inp.value.trim();
      var val = raw === "" ? null : Number(raw);
      if (val !== null && (isNaN(val) || val < 0)) {
        inp.value = actual[wk] == null ? "" : actual[wk];
        return;
      }
      actual[wk] = val;
      totalLine();
      sb.from("hours").upsert(
        { student_email: email.toLowerCase(), week: wk, hours: val, updated_at: new Date().toISOString() },
        { onConflict: "student_email,week" }
      ).then(function (res) {
        if (res.error) { console.error("hours save failed", res.error); inp.style.borderColor = "#be3c3c"; }
        else { inp.style.borderColor = ""; }
      });
    });

    sb.from("hours").select("week,hours").eq("student_email", email.toLowerCase()).then(function (res) {
      if (res.error) { console.error("hours load failed", res.error); fillInputs(); return; }
      (res.data || []).forEach(function (r) {
        if (r.hours !== null && r.hours !== undefined) actual[r.week] = r.hours;
      });
      fillInputs();
    });
  };
})();
