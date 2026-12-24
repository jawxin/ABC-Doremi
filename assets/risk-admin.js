/* Admin: thresholds for the auto risk flags (students.data.riskRules). */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  var email = "", data = null;

  var FIELDS = [
    { key: "hoursMin", label: "Hours coverage — flag if below", unit: "%", def: 85,
      help: "Σ logged ÷ Σ planned over the weeks that have been started (weeks with any hours logged)." },
    { key: "activityMin", label: "Activity pace — flag if below", unit: "%", def: 60,
      help: "For each active activity: logged ÷ planned through the latest week with logged hours." },
    { key: "shortfallMultiple", label: "Projected shortfall — flag if catching up needs more than", unit: "× the remaining rate", def: 1.2,
      help: "(planned remaining + shortfall) ÷ weeks left vs the plan's own h/wk — needs to exceed this multiple." },
    { key: "heavyMultiple", label: "Heavy week — flag if target is more than", unit: "× median", def: 1.25,
      help: "Any week whose target exceeds the median weekly target by this multiple." },
    { key: "reflectionMissing", label: "Reflection / evidence — flag after", unit: "missing weeks", def: 2,
      help: "Weeks with logged hours but no weekly note or evidence." },
    { key: "gpaDrop", label: "GPA trend — flag if latest term falls by", unit: "points", def: 0.10,
      help: "Latest term's unweighted GPA minus the previous term's; only works once a transcript has graded courses in 2+ terms." },
    { key: "deadlineDays", label: "Next deadline — flag within the next", unit: "days", def: 21,
      help: "Days until profile.next_deadline (Next deadline in the header)." },
    { key: "actionDays", label: "Actions — flag if due within", unit: "days", def: 14,
      help: "Open actions (status not Done) from the This month · actions table." },
    { key: "lookaheadDays", label: "Milestones — flag within the next", unit: "days", def: 21,
      help: "Upcoming milestone dates (from Key dates). Nearest ones only." },
    { key: "milestoneMax", label: "Milestones — show at most", unit: "items", def: 2,
      help: "How many of the nearest milestones to show as flags." }
  ];

  function save() {
    var sb = window.supabaseClient;
    if (!sb || !email) return;
    sb.from("students").update({ data: data }).eq("email", email.toLowerCase()).then(function (res) {
      if (res.error) console.error("risk rules save failed", res.error);
    });
    if (window.caseRender) window.caseRender(data);
  }

  function render() {
    var old = $("risk-rules-card");
    if (old) old.remove();
    var main = document.querySelector("main.page");
    if (!main) return;
    var r = (data && data.riskRules) || {};
    var rows = FIELDS.map(function (f) {
      var v = r[f.key] != null && r[f.key] !== "" ? r[f.key] : f.def;
      return '<div style="display:flex;gap:12px;align-items:flex-start;padding:7px 0;border-top:1px solid #f3f5f8">' +
        '<div style="flex:1;min-width:0"><div style="font-size:11px;color:#102b4e;font-weight:700">' + f.label + ' <span style="color:#8b96a5;font-weight:400">(default ' + f.def + ')</span></div>' +
        '<div style="font-size:9.5px;color:#8b96a5;line-height:1.45;margin-top:2px">' + f.help + '</div></div>' +
        '<div style="flex:none;white-space:nowrap"><input type="number" class="risk-rule-input" data-key="' + f.key + '" value="' + v + '" step="any" min="0" style="width:70px;padding:5px 7px;border:1px solid #d6dee8;border-radius:6px;font-size:11px;text-align:right"> <span style="font-size:9px;color:#7a8696">' + f.unit + '</span></div>' +
        '</div>';
    }).join("");
    var sec = document.createElement("section");
    sec.className = "card";
    sec.id = "risk-rules-card";
    sec.innerHTML = '<div class="card-head"><h2>Risk rules</h2><span class="legend-note">the thresholds behind the auto risk flags — change them here, no code</span></div>' +
      '<div style="font-size:11px;color:#6e7a8a;line-height:1.55;margin-bottom:4px">The <b>Risk flags</b> band recalculates from the activities, weekly targets and logged hours. Edit a threshold below — it saves to this student and the flags update right away.</div>' +
      rows +
      '<div style="font-size:9px;color:#97a2b0;line-height:1.5;margin-top:8px">Left column values are the formula inputs: e.g. “Hours coverage” = Σ logged ÷ Σ planned = 28 ÷ 34 = 82% &lt; 85% → flag. The thresholds are per student (students.data.riskRules).</div>';
    main.appendChild(sec);
    sec.addEventListener("change", function (ev) {
      var inp = ev.target;
      if (!inp.classList || !inp.classList.contains("risk-rule-input")) return;
      var k = inp.getAttribute("data-key");
      var v = Number(inp.value);
      if (!isFinite(v) || v < 0) return;
      data.riskRules = data.riskRules || {};
      data.riskRules[k] = v;
      save();
    });
  }

  window.initRiskAdmin = function (em, d) {
    email = em;
    data = d || {};
    render();
  };
})();
