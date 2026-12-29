/* Student Planning Dashboard — static renderer + .xlsx/.json loader. */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function T(s) { return window.i18nT ? window.i18nT(s) : s; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function txt(v) { return v == null ? "" : String(v).trim(); }
  function num(v) { var x = parseFloat(txt(v)); return isNaN(x) ? 0 : x; }

  function render(d) {
    $("plan-name").textContent = (d.name || "") + (d.zh ? " " + d.zh : "");
    $("plan-subline").textContent = [d.grade, d.school, d.major].filter(Boolean).join(" · ");
    $("plan-next").textContent = d.nextDeadline || "—";
    $("plan-toefl").textContent = d.toeflTest || "—";
    $("plan-ig").textContent = d.igExams || "—";
    $("plan-current").textContent = d.current || "";

    $("plan-priorities").innerHTML = (d.priorities || []).map(function (p, i) {
      return '<div class="prio"><div class="pnum">' + (i + 1) + '</div><div class="ptext">' + esc(p) + '</div></div>';
    }).join("");

    $("plan-rhythm").innerHTML = (d.rhythm || []).map(function (r) {
      return "<dt>" + esc(r.label) + "</dt><dd>" + esc(r.text) + "</dd>";
    }).join("");

    $("plan-keydates").innerHTML = (d.keyDates || []).map(function (k) {
      return '<li><span class="kd-date">' + esc(k.date) + '</span><span>' + esc(k.text) + '</span></li>';
    }).join("");

    $("plan-monthly").innerHTML = (d.monthly || []).map(function (m) {
      var st = (m.status || "").toLowerCase();
      var cls = st.indexOf("progress") >= 0 ? "prog" : st.indexOf("done") >= 0 || st.indexOf("complete") >= 0 ? "done" : "";
      return '<div class="mrow"><div class="month">' + esc(m.month) + '</div><div class="mtext">' + esc(m.focus) + '</div>' +
        '<div class="mstatus ' + cls + '">' + esc(m.status || "") + '</div></div>';
    }).join("");

    $("plan-summer").innerHTML = (d.summer || []).map(function (s) {
      var st = (s.status || "").toLowerCase();
      var cls = st.indexOf("backup") >= 0 ? "backup" : st.indexOf("credit") >= 0 ? "credit" : st.indexOf("optional") >= 0 ? "opt" : "";
      var nm = s.link ? '<a href="' + esc(s.link) + '" target="_blank" rel="noopener">' + esc(s.name) + '</a>' : esc(s.name);
      return '<tr><td><div class="s-name">' + nm + '</div><div class="s-focus">' + esc(s.focus || "") + '</div></td>' +
        '<td>' + esc(s.focus || "") + '</td><td>' + esc(s.dates || "") + '</td><td>' + esc(s.deadline || "") + '</td>' +
        '<td><span class="s-status ' + cls + '">' + esc(s.status || "") + '</span></td></tr>';
    }).join("");

    // weekly bars
    var vals = d.weekly || [];
    var max = Math.max.apply(null, vals.concat([1]));
    var host = $("plan-wbars");
    host.innerHTML = vals.map(function (v, i) {
      var sum = v >= 30 ? " summer" : "";
      return '<div class="wcol"><div class="wbar' + sum + '" style="height:' + Math.round(v / max * 100) + '%" title="Week ' +
        (i + 1) + ': ' + v + ' h"></div></div>';
    }).join("");
    $("plan-wlabels").innerHTML = (d.weeklyLabels || []).map(function (l) { return "<span>" + esc(l) + "</span>"; }).join("");
    $("plan-wmeta").textContent = d.weeklyNote || ("Hours per week · " + vals.length + " weeks in the Weekly Check-in sheet");

    renderCheckin(d);
    renderKpis(d);


    $("plan-foot").textContent = "Prepared by the case-management team";
    document.title = (d.name ? d.name + " · " : "") + "Planning Dashboard";
  }

  /* ---------- workbook -> planning data ---------- */
  function parsePlanningWorkbook(wb) {
    function rowsOf(name) {
      var key = null;
      for (var i = 0; i < wb.SheetNames.length; i++) {
        if (String(wb.SheetNames[i]).trim().toLowerCase() === name.toLowerCase()) { key = wb.SheetNames[i]; break; }
      }
      if (!key) return [];
      return XLSX.utils.sheet_to_json(wb.Sheets[key], { header: 1, raw: false, defval: "" });
    }
    function rowWhere(rows, label) {
      for (var i = 0; i < rows.length; i++) {
        if (txt(rows[i][0]) === label) return rows[i];
      }
      return null;
    }

    var sh = rowsOf("Start Here");
    var name = sh.length && sh[0] ? txt(sh[0][0]) : "";
    var stu = rowWhere(sh, "Student");
    var parts = stu ? txt(stu[1]).split("·").map(function (x) { return x.trim(); }) : [];
    var grade = "", school = "", major = "";
    parts.forEach(function (p) {
      if (/^Grade/i.test(p)) grade = p;
      else if (/^Intended major/i.test(p)) major = p.replace(/^Intended major:\s*/i, "");
      else if (p && p !== name) school = p;
    });
    var current = txt((rowWhere(sh, "Current") || [])[1]);
    var prioRow = (rowWhere(sh, "This year's three priorities") || [])[1] || "";
    var priorities = txt(prioRow).split(/\d\)\s*/).map(function (x) { return x.trim().replace(/\.$/, ""); }).filter(Boolean);

    // rhythm rows between WEEKLY RHYTHM and KEY DATES
    var rhythm = [];
    var i0 = -1, i1 = -1;
    for (var i = 0; i < sh.length; i++) {
      if (txt(sh[i][0]) === "WEEKLY RHYTHM") i0 = i;
      else if (txt(sh[i][0]) === "KEY DATES") i1 = i;
    }
    if (i0 >= 0) {
      for (var j = i0 + 1; j < (i1 >= 0 ? i1 : sh.length); j++) {
        var a = txt(sh[j][0]), b = txt(sh[j][1]);
        if (a && b) rhythm.push({ label: a, text: b });
      }
    }
    var keyDates = [];
    if (i1 >= 0) {
      for (var k = i1 + 1; k < sh.length; k++) {
        var d0 = txt(sh[k][0]), d1 = txt(sh[k][1]);
        if (d0 && d1) keyDates.push({ date: d0, text: d1 });
      }
    }

    var monthly = [];
    rowsOf("Monthly Plan").slice(1).forEach(function (r) {
      if (txt(r[0])) monthly.push({ month: txt(r[0]), focus: txt(r[1]), status: txt(r[4]) });
    });

    var weekly = [];
    var weeks = [];
    var weekRows = rowsOf("Weekly Check-in");
    weekRows.forEach(function (r) {
      if (/^\d+(?:\.\d+)?$/.test(txt(r[0]))) {
        weekly.push(num(r[3]));
        weeks.push({ week: txt(r[0]), weekOf: txt(r[1]), focus: txt(r[2]), target: num(r[3]) });
      }
    });

    var summer = [];
    var sumRows = rowsOf("Summer School");
    // header row contains "Program".
    var start = sumRows.findIndex(function (r) { return txt(r[0]).toLowerCase() === "program"; });
    for (var s = start + 1; s < sumRows.length; s++) {
      var r = sumRows[s];
      if (!txt(r[0])) continue;
      summer.push({ name: txt(r[0]), focus: txt(r[1]), dates: txt(r[2]), deadline: txt(r[3]), status: txt(r[5]), link: txt(r[7]) });
    }

    // top-strip values
    var toeflTest = "";
    var mt = current.match(/next test ([^)]+)/i);
    if (mt) toeflTest = mt[1].trim();
    var igExams = "";
    var mg = current.match(/IG exams\s+([A-Za-z]+ \d{4})/);
    if (mg) igExams = mg[1].trim();
    // earliest summer deadline date
    var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var minT = null, minLabel = "";
    summer.forEach(function (s) {
      var re = /([A-Z][a-z]{2})[a-z]*\s+(\d{1,2}),\s*(\d{4})/g, m;
      while ((m = re.exec(s.deadline || ""))) {
        var mi = months.indexOf(m[1]);
        if (mi < 0) continue;
        var t = new Date(Number(m[3]), mi, Number(m[2])).getTime();
        if (!minT || t < minT) { minT = t; minLabel = m[1] + " " + Number(m[2]) + ", " + m[3]; }
      }
    });

    // month ticks from the weekly dates
    var labels = [];
    weekRows.forEach(function (r) {
      if (!/^\d+(?:\.\d+)?$/.test(txt(r[0]))) return;
      var w = txt(r[1]);
      var mm = w.match(/([A-Z][a-z]{2})[a-z]*\s+\d{4}/);
      if (mm && labels.indexOf(mm[1]) < 0) labels.push(mm[1]);
    });
    if (labels.length > 8) labels = labels.filter(function (_, i) { return i % Math.ceil(labels.length / 8) === 0; });

    return {
      name: name, grade: grade, school: school, major: major, current: current,
      priorities: priorities, rhythm: rhythm, keyDates: keyDates,
      monthly: monthly, summer: summer, weekly: weekly, weeks: weeks, weeklyLabels: labels,
      toeflTest: toeflTest, igExams: igExams, nextDeadline: minLabel
    };
  }

  /* ---------- KPI cards (Mei Lin style): TOEFL, AMC, Service, Summer ---------- */
  function renderKpis(d) {
    var host = document.getElementById("plan-kpis");
    if (!host) return;
    var cur = String(d.current || "");
    var cards = [];

    // TOEFL
    var m = cur.match(/TOEFL highest ([0-9.]+)/i);
    if (m) {
      var target = "";
      (d.keyDates || []).forEach(function (k) { var t = (k.text || ""); var x = t.match(/TOEFL[^.]*?target ([0-9.]+)/i); if (!target && x) target = x[1]; });
      cards.push({
        label: "TOEFL", value: m[1], small: target ? "highest · target " + target : "highest",
        sub: (d.toeflTest ? "Next test " + d.toeflTest : ""),
        color: "blue",
        pct: target ? Math.min(1, Number(m[1]) / Number(target)) : null
      });
    }

    // AMC 10
    m = cur.match(/AMC 10:?\s*([0-9]+)\s*points,?\s*top ([0-9]+)%/i);
    if (m) {
      cards.push({
        label: "AMC 10", value: m[1], small: "top " + m[2] + "%",
        sub: /AIME qualified/i.test(cur) ? "AIME qualified" : "AMC 10",
        color: "purple", pct: Math.min(1, Number(m[1]) / 150)
      });
    }

    // Service hours
    m = cur.match(/([0-9]+)\s*hours recorded/i);
    if (m) {
      cards.push({
        label: "Service", value: m[1], small: "hours recorded",
        sub: "Blind-community service", color: "teal", pct: null
      });
    }

    // Summer programs
    cards.push({
      label: "Summer 2027", value: String((d.summer || []).length), small: "programs shortlisted",
      sub: "Priority deadlines " + (d.nextDeadline || "in the shortlist"), color: "green", pct: null
    });

    host.innerHTML = cards.map(function (k) {
      var bar = k.pct === null ? "" : '<div class="bar"><div class="bar-fill ' + k.color + '" style="width:' + Math.round(k.pct * 100) + '%"></div></div>';
      return '<div class="kpi" style="border-left-color: var(--' + k.color + ')">' +
        '<div class="k-label">' + esc(k.label) + '</div>' +
        '<div class="k-value">' + esc(k.value) + '<span class="k-sub">' + esc(k.small) + '</span></div>' +
        '<div class="k-sub" style="margin-top:2px">' + esc(k.sub) + '</div>' + bar + '</div>';
    }).join("");
  }

  /* ---------- weekly check-in: editable hours, saved in this browser ---------- */
  function storeKey(d) { return "planning-actual-v1:" + (d.name || "student"); }
  function loadActuals(d) {
    try { return JSON.parse(localStorage.getItem(storeKey(d)) || "{}"); } catch (e) { return {}; }
  }
  function saveActuals(d, obj) {
    try { localStorage.setItem(storeKey(d), JSON.stringify(obj)); } catch (e) {}
  }
  function monthShort(dt) { return ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][dt.getMonth()]; }
  function demoWeeks(d) {
    var start = new Date(2026, 11, 28);
    return (d.weekly || []).map(function (t, i) {
      var dt = new Date(start.getTime() + i * 7 * 86400000);
      return { week: String(i + 1), weekOf: monthShort(dt) + " " + dt.getDate() + " " + dt.getFullYear(), focus: "", target: t };
    });
  }
  function renderCheckin(d) {
    var weeks = (d.weeks && d.weeks.length) ? d.weeks : demoWeeks(d);
    var actuals = loadActuals(d);
    var body = document.getElementById("checkin-body");
    if (!body) return;
    body.dataset.student = d.name || "";
    body.innerHTML = weeks.map(function (w, i) {
      var v = actuals[i];
      var val = (v === undefined || v === null || v === "") ? "" : v;
      var cls = val === "" ? "" : " filled";
      return '<tr class="' + cls.trim() + '" data-i="' + i + '">' +
        '<td>' + esc(w.week) + '</td><td>' + esc(w.weekOf) + '</td><td>' + esc(w.focus || "") + '</td>' +
        '<td>' + esc(w.target) + ' h</td>' +
        '<td><input type="number" min="0" step="0.5" value="' + esc(val) + '" data-i="' + i + '" aria-label="Hours week ' + esc(w.week) + '"> h</td>' +
        '<td class="ci-status"></td></tr>';
    }).join("");
    body.querySelectorAll("input").forEach(function (inp) {
      inp.addEventListener("input", function () {
        var a = loadActuals(d);
        var v = inp.value.trim();
        if (v === "") delete a[inp.dataset.i]; else a[inp.dataset.i] = v;
        saveActuals(d, a);
        var tr = inp.closest("tr");
        tr.classList.toggle("filled", v !== "");
        updateCheckinTotal(d, weeks);
      });
    });
    updateCheckinTotal(d, weeks);
    var reset = document.getElementById("checkin-reset");
    if (reset) {
      reset.onclick = function () {
        if (!confirm(T("Clear the hours you entered in this browser?"))) return;
        saveActuals(d, {});
        renderCheckin(d);
    renderKpis(d);

      };
    }
  }
  function updateCheckinTotal(d, weeks) {
    var actuals = loadActuals(d);
    var sum = 0, tgt = 0, n = 0;
    weeks.forEach(function (w, i) {
      if (actuals[i] !== undefined && actuals[i] !== "") { sum += Number(actuals[i]) || 0; tgt += Number(w.target) || 0; n++; }
    });
    var el = document.getElementById("checkin-total");
    if (el) {
      el.textContent = n === 0
        ? "Enter hours against any week above — saved in this browser only."
        : "Logged " + n + " week" + (n === 1 ? "" : "s") + " · " + (Math.round(sum * 10) / 10) + " h of " + tgt + " h target (" +
          Math.round((tgt ? sum / tgt : 0) * 100) + "%). Saved in this browser only.";
    }
  }

  /* ---------- file loading ---------- */
  function handleFile(f) {
    if (!f) return;
    var nm = (f.name || "").toLowerCase();
    if (nm.endsWith(".xlsx") || nm.endsWith(".xls")) {
      if (typeof XLSX === "undefined") { alert(T("The Excel reader did not load.")); return; }
      var fr = new FileReader();
      fr.onload = function () {
        try {
          var wb = XLSX.read(new Uint8Array(fr.result), { type: "array" });
          var d = parsePlanningWorkbook(wb);
          if (!d.name || !(d.monthly.length || d.rhythm.length)) {
            alert(T("This workbook does not look like a Planning Dashboard (need Start Here and Monthly Plan sheets)."));
            return;
          }
          render(d);
        } catch (e) { alert(T("Could not read the workbook:") + " " + e.message); }
      };
      fr.readAsArrayBuffer(f);
      return;
    }
    var fr2 = new FileReader();
    fr2.onload = function () {
      try {
        var d2 = JSON.parse(String(fr2.result));
        if (d2 && d2.data) d2 = d2.data;
        if (!d2 || !(d2.monthly || d2.rhythm)) { alert(T("This JSON is not planning data.")); return; }
        render(d2);
      } catch (e) { alert(T("That file is not valid JSON.")); }
    };
    fr2.readAsText(f);
  }

  var fi = $("file-input");
  if (fi) {
    fi.addEventListener("change", function () {
      handleFile(fi.files && fi.files[0]);
      fi.value = "";
    });
  }
  window.addEventListener("dragover", function (e) {
    if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], "Files") >= 0) e.preventDefault();
  });
  window.addEventListener("drop", function (e) {
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
      e.preventDefault();
      handleFile(e.dataTransfer.files[0]);
    }
  });

  if (window.PLANNING_DATA) render(window.PLANNING_DATA);
})();
