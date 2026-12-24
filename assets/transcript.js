/* Transcript & GPA card: read-only for student/parent, editable for the advisor. */
(function () {
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var inpStyle = "font-size:12px;padding:4px 6px;border:1px solid #d0d7e3;border-radius:6px;font-family:inherit;";
  var LEVELS = ["Regular", "Honors", "AP", "IB", "A-Level", "AS-Level", "IGCSE", "OSSD", "OSSD Applied"];

  window.initTranscriptView = function (mode, email, data) {
    var sb = window.supabaseClient;
    var G = window.gpaModel;
    if (!sb || !email) return;
    var old = $("transcript-card"); if (old) old.remove();
    var main = document.querySelector("main.page"); if (!main) return;
    var editable = (mode === "admin");
    var rows = [];

    var sec = document.createElement("section");
    sec.className = "card";
    sec.id = "transcript-card";
    sec.innerHTML = '<div class="card-head"><h2>Transcript &amp; GPA</h2>' +
      '<span class="legend-note">' + (editable ? "edit courses &amp; grades — GPA updates automatically" : "read only") + '</span></div>' +
      '<div id="transcript-curriculum-wrap" style="margin:6px 0 10px;font-size:12px;color:#6e7a8a;"></div>' +
      '<div id="transcript-gpa" class="hours-total"></div><div id="transcript-wrap"></div>' +
      (editable ? '<div style="margin-top:8px;"><button type="button" id="transcript-add" style="font-size:11px;padding:5px 10px;border:1px solid #d0d7e3;border-radius:7px;background:#fff;color:#1f3a5f;cursor:pointer;">+ Add course</button><span id="transcript-msg" class="legend-note" style="margin-left:8px;"></span></div>' : '');
    main.appendChild(sec);

    function gpaText() {
      var r = G ? G.compute(rows) : { credits: 0, gpa: null, weighted: null };
      if (r.gpa === null) return "No grades yet.";
      return "GPA " + r.gpa.toFixed(2) + " (unweighted) · " + r.weighted.toFixed(2) + " (weighted) · " + r.credits + " credits";
    }
    function termGpaTrend() {
      if (!G) return null;
      var groups = [], by = {};
      rows.forEach(function (row) {
        var t = String(row.term || "").trim() || "(no term)";
        if (!by[t]) { by[t] = []; groups.push(t); }
        by[t].push(row);
      });
      var vals = [];
      groups.forEach(function (t) {
        var rr = G.compute(by[t]);
        if (rr && rr.gpa !== null) vals.push({ term: t, gpa: rr.gpa });
      });
      if (vals.length < 2) return null;
      return { prev: vals[vals.length - 2], latest: vals[vals.length - 1] };
    }
    function applyGpa() {
      var r = G ? G.compute(rows) : null;
      $("transcript-gpa").textContent = gpaText();
      data.gpaTrend = termGpaTrend();
      if (G && r && r.gpa !== null) {
        G.updateKpi(data, r.gpa);
        if (window.caseRender) window.caseRender(data);
      }
    }
    function draw() {
      if (!rows.length) {
        $("transcript-wrap").innerHTML = '<div class="hours-total">No transcript entries yet.</div>';
      } else if (!editable) {
        $("transcript-wrap").innerHTML = '<div class="table-wrap" style="max-height:260px;overflow:auto;"><table class="hours-table compact">' +
          '<thead><tr><th>Term</th><th>Course</th><th>Grade</th><th>Credits</th><th>Level</th></tr></thead><tbody>' +
          rows.map(function (r) {
            return '<tr><td>' + esc(r.term || "") + '</td><td>' + esc(r.course || "") + '</td><td>' + esc(r.grade || "") + '</td>' +
              '<td>' + (r.credits == null ? "" : esc(r.credits)) + '</td><td>' + esc(r.level || "") + '</td></tr>';
          }).join("") + '</tbody></table></div>';
      } else {
        $("transcript-wrap").innerHTML = '<div class="table-wrap" style="max-height:260px;overflow:auto;"><table class="hours-table compact">' +
          '<thead><tr><th>Term</th><th>Course</th><th>Grade</th><th>Credits</th><th>Level</th><th></th></tr></thead><tbody>' +
          rows.map(function (r) {
            var opts = LEVELS.map(function (l) { return '<option value="' + l + '"' + (r.level === l ? ' selected' : '') + '>' + l + '</option>'; }).join("");
            return '<tr data-id="' + esc(r.id) + '">' +
              '<td><input class="t-input" data-field="term" value="' + esc(r.term || "") + '" style="' + inpStyle + 'width:130px"></td>' +
              '<td><input class="t-input" data-field="course" value="' + esc(r.course || "") + '" style="' + inpStyle + 'width:180px"></td>' +
              '<td><input class="t-input" data-field="grade" value="' + esc(r.grade || "") + '" placeholder="A- or 92" style="' + inpStyle + 'width:64px"></td>' +
              '<td><input type="number" min="0" step="0.5" class="t-input" data-field="credits" value="' + (r.credits == null ? "" : esc(r.credits)) + '" style="' + inpStyle + 'width:52px"></td>' +
              '<td><select class="t-input" data-field="level" style="' + inpStyle + 'padding:4px;">' + opts + '</select></td>' +
              '<td><button type="button" class="t-del" data-id="' + esc(r.id) + '" style="font-size:11px;padding:3px 8px;border:1px solid #d0d7e3;border-radius:6px;background:#fff;cursor:pointer;">Delete</button></td></tr>';
          }).join("") + '</tbody></table></div>';
      }
      $("transcript-gpa").textContent = gpaText();
    }
    var CURRICULA = ["", "IGCSE", "A-Level", "OSSD", "AP", "IB", "Regular"];
    function drawCurriculum() {
      var w = $("transcript-curriculum-wrap");
      if (!w) return;
      if (editable) {
        var opts = CURRICULA.map(function (c) {
          return '<option value="' + c + '"' + ((data.curriculum || "") === c ? ' selected' : '') + '>' + (c || "—") + '</option>';
        }).join("");
        w.innerHTML = 'Curriculum: <select id="transcript-curriculum" style="font-size:12px;padding:4px 6px;border:1px solid #d0d7e3;border-radius:6px;">' + opts + '</select>';
        $("transcript-curriculum").addEventListener("change", function () {
          data.curriculum = this.value;
          sb.from("students").update({ data: data }).eq("email", email.toLowerCase()).then(function (res) {
            if (res.error) console.error("curriculum save failed", res.error);
          });
        });
      } else {
        w.textContent = "Curriculum: " + (data.curriculum || "—");
      }
    }
    drawCurriculum();
    function load() {
      sb.from("transcript").select("*").eq("student_email", email.toLowerCase()).order("created_at").then(function (res) {
        rows = res.data || [];
        draw();
        applyGpa();
      });
    }
    if (editable) {
      sec.addEventListener("change", function (ev) {
        var el = ev.target;
        if (!el.classList.contains("t-input")) return;
        var id = el.closest("tr").dataset.id;
        var row = rows.filter(function (r) { return r.id === id; })[0];
        if (!row) return;
        var field = el.dataset.field;
        var val = el.value;
        if (field === "credits") val = val === "" ? null : Number(val);
        row[field] = val;
        var upd = {}; upd[field] = val;
        sb.from("transcript").update(upd).eq("id", id).then(function (res) {
          if (res.error) { console.error("transcript save failed", res.error); el.style.borderColor = "#be3c3c"; }
          else { el.style.borderColor = ""; }
        });
        applyGpa();
      });
      $("transcript-add").addEventListener("click", function () {
        var btnEl = $("transcript-add");
        if (btnEl.dataset.busy === "1") return;
        btnEl.dataset.busy = "1";
        sb.from("transcript").insert({ student_email: email.toLowerCase(), term: "", course: "", grade: "", credits: 1, level: "Regular" }).then(function (res) {
          btnEl.dataset.busy = "";
          if (res.error) {
            console.error("add course failed", res.error);
            var emsg = res.error.message || "error";
            if (/row-level security/i.test(emsg)) emsg = "Your sign-in may have expired, or you are not signed in as the advisor — sign out and sign in with the advisor account.";
            if ($("transcript-msg")) $("transcript-msg").textContent = "Could not add: " + emsg;
            return;
          }
          if ($("transcript-msg")) $("transcript-msg").textContent = "Course added — fill in the fields above.";
          load();
          setTimeout(function () { var w = $("transcript-wrap"); if (w) w.scrollTop = w.scrollHeight; }, 350);
        });
      });
      sec.addEventListener("click", function (ev) {
        var t = ev.target;
        if (t.classList.contains("t-del")) {
          sb.from("transcript").delete().eq("id", t.dataset.id).then(function (res) {
            if (res.error) console.error("delete course failed", res.error);
            load();
          });
        }
      });
    }
    load();
  };
})();
