/* GPA helpers shared by the student, advisor and parent pages. */
(function () {
  var LETTER = { "A+": 4.0, "A": 4.0, "A-": 3.7, "B+": 3.3, "B": 3.0, "B-": 2.7, "C+": 2.3, "C": 2.0, "C-": 1.7, "D+": 1.3, "D": 1.0, "D-": 0.7, "F": 0.0 };
  function point(grade) {
    var g = String(grade || "").trim().toUpperCase();
    if (!g) return null;
    if (LETTER.hasOwnProperty(g)) return LETTER[g];
    var n = Number(g.replace("%", ""));
    if (isNaN(n)) return null;
    if (n >= 100) n = 100;
    if (n >= 90) return 4.0;
    if (n >= 85) return 3.7;
    if (n >= 82) return 3.3;
    if (n >= 78) return 3.0;
    if (n >= 75) return 2.7;
    if (n >= 72) return 2.3;
    if (n >= 68) return 2.0;
    if (n >= 64) return 1.7;
    if (n >= 60) return 1.0;
    return 0.0;
  }
  function bonus(level) {
    var l = String(level || "").toLowerCase();
    if (l.indexOf("ap") >= 0 || l.indexOf("ib") >= 0) return 1.0;
    if (l.indexOf("honor") >= 0) return 0.5;
    return 0;
  }
  function compute(rows) {
    var cr = 0, pts = 0, wpts = 0;
    (rows || []).forEach(function (r) {
      var p = point(r.grade);
      if (p === null) return;
      var c = Number(r.credits) || 0;
      if (c <= 0) return;
      cr += c;
      pts += p * c;
      wpts += (p + bonus(r.level)) * c;
    });
    return {
      credits: cr,
      gpa: cr > 0 ? pts / cr : null,
      weighted: cr > 0 ? wpts / cr : null
    };
  }
  function updateKpi(data, gpa) {
    if (!data || gpa === null || gpa === undefined) return;
    (data.kpis || []).forEach(function (k) {
      if (/gpa/i.test(String(k.label || ""))) {
        k.value = gpa.toFixed(2);
        k.sub = "/ 4.00";
        k.progress = Math.max(0, Math.min(1, gpa / 4));
      }
    });
  }
  window.gpaModel = { compute: compute, updateKpi: updateKpi, point: point };
})();
