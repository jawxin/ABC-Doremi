/* Advisor view: read-only weekly hours for the selected student. */
(function () {
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  window.initAdvisorHours = function (email, data) {
    var sb = window.supabaseClient;
    if (!sb || !email) return;
    var old = $("advisor-hours-card");
    if (old) old.remove();

    var plan = (data && data.weeklyPlan) || [];
    if (!plan.length) {
      plan = ((data && data.weekly) || []).map(function (w, i) {
        return { week: i + 1, week_of: w.week_of, focus: w.note, target: w.target };
      });
    }
    if (!plan.length) return;

    var name = (data && data.profile && data.profile.name) || email;
    var main = document.querySelector("main.page");
    var sec = document.createElement("section");
    sec.className = "card";
    sec.id = "advisor-hours-card";
    sec.innerHTML = '<div class="card-head"><h2>Weekly check-in · hours completed</h2>' +
      '<span class="legend-note">view only · ' + esc(name) + '</span></div>' +
      '<div class="table-wrap" style="max-height:380px;overflow:auto;">' +
      '<table class="hours-table"><thead><tr><th>Week</th><th>Week of</th><th>Focus</th><th>Target</th><th>Hours completed</th></tr></thead>' +
      '<tbody id="advisor-hours-body"></tbody></table></div>' +
      '<div id="advisor-hours-total" class="hours-total"></div>';
    main.appendChild(sec);

    var actual = {};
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
      $("advisor-hours-total").textContent = n
        ? "Logged " + n + " week" + (n === 1 ? "" : "s") + " · " + (Math.round(sum * 10) / 10) + " h of " + tgt + " h target."
        : "No hours logged yet.";
    }

    sb.from("hours").select("week,hours").eq("student_email", email.toLowerCase()).then(function (res) {
      if (res.error) {
        $("advisor-hours-total").textContent = "Could not load hours: " + (res.error.message || res.error);
        return;
      }
      (res.data || []).forEach(function (r) {
        if (r.hours !== null && r.hours !== undefined) actual[r.week] = r.hours;
      });
      $("advisor-hours-body").innerHTML = plan.map(function (w) {
        var v = actual[w.week];
        var shown = (v === undefined || v === null || v === "") ? "—" : (v + " h");
        return '<tr><td>' + w.week + '</td><td>' + esc(w.week_of) + '</td><td>' + esc(w.focus) + '</td>' +
          '<td>' + (w.target || 0) + ' h</td><td>' + esc(shown) + '</td></tr>';
      }).join("");
      totalLine();
    });
  };
})();
