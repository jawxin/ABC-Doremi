/* Admin: self-service wording overrides (stored in students.data.uiText). */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var email = "", data = null;

  function save() {
    var sb = window.supabaseClient;
    if (!sb || !email) return;
    sb.from("students").update({ data: data }).eq("email", email.toLowerCase()).then(function (res) {
      if (res.error) console.error("wording save failed", res.error);
    });
    if (window.initWording) window.initWording(data.uiText || {});
  }

  function render() {
    var old = $("wording-card");
    if (old) old.remove();
    var main = document.querySelector("main.page");
    if (!main) return;
    var ui = (data && data.uiText) || {};
    var keys = Object.keys(ui).sort();
    var rows = keys.map(function (k) {
      return '<tr><td style="font-size:11px;color:#33414f;line-height:1.45;padding:6px 8px 6px 0;border-bottom:1px solid #f3f5f8">' + esc(k) + '</td>' +
        '<td style="padding:6px 8px 6px 0;border-bottom:1px solid #f3f5f8"><input class="wd-rep" data-find="' + esc(k) + '" value="' + esc(ui[k]) + '" style="width:100%;box-sizing:border-box;padding:5px 7px;border:1px solid #d6dee8;border-radius:6px;font-size:11px"></td>' +
        '<td style="padding:6px 0;border-bottom:1px solid #f3f5f8"><button type="button" class="wd-del" data-find="' + esc(k) + '" style="font-size:10px;padding:4px 8px;border:1px solid #d0d7e3;border-radius:6px;background:#fff;color:#9a3c3c;cursor:pointer">Delete</button></td></tr>';
    }).join("");
    if (!rows) rows = '<tr><td colspan="3" style="font-size:10px;color:#8b96a5;padding:6px 0">No wording changes yet.</td></tr>';

    var sec = document.createElement("section");
    sec.className = "card";
    sec.id = "wording-card";
    sec.innerHTML =
      '<div class="card-head"><h2>Wording</h2><span class="legend-note">change a label or sentence without code</span></div>' +
      '<div style="font-size:11px;color:#6e7a8a;line-height:1.55;margin-bottom:9px">Type a label <b>exactly as it appears</b> and the wording you want. It applies to every page for this student (English pages as typed; for a Chinese label, switch the site to 中文, copy the Chinese text, and add it here too). Example: find “Prep schedule · Dec 2026 – Dec 2027” → write “Plan at a glance”.</div>' +
      '<div class="table-wrap" style="overflow:auto"><table style="width:100%;border-collapse:collapse"><thead><tr>' +
      '<th style="text-align:left;font-size:8px;letter-spacing:.08em;text-transform:uppercase;color:#7a8696;padding:0 8px 5px 0;border-bottom:1px solid #e7ebf0">Text as shown</th>' +
      '<th style="text-align:left;font-size:8px;letter-spacing:.08em;text-transform:uppercase;color:#7a8696;padding:0 8px 5px 0;border-bottom:1px solid #e7ebf0">Show instead</th><th style="border-bottom:1px solid #e7ebf0"></th></tr></thead>' +
      '<tbody id="wording-list">' + rows + '</tbody></table></div>' +
      '<div style="display:flex;gap:6px;margin-top:10px;flex-wrap:wrap">' +
      '<input id="wd-find" placeholder="Text as shown on the page…" style="flex:1;min-width:180px;padding:6px 8px;border:1px solid #d6dee8;border-radius:6px;font-size:11px">' +
      '<input id="wd-replace" placeholder="Replace with…" style="flex:1;min-width:180px;padding:6px 8px;border:1px solid #d6dee8;border-radius:6px;font-size:11px">' +
      '<button type="button" id="wd-add" style="font-size:11px;font-weight:700;padding:6px 12px;border:1px solid #1c4166;border-radius:6px;background:#1c4166;color:#fff;cursor:pointer">Add wording change</button></div>';
    main.appendChild(sec);

    sec.addEventListener("change", function (ev) {
      var inp = ev.target;
      if (!inp.classList || !inp.classList.contains("wd-rep")) return;
      var k = inp.getAttribute("data-find");
      data.uiText = data.uiText || {};
      data.uiText[k] = inp.value;
      save();
    });
    sec.addEventListener("click", function (ev) {
      var t = ev.target;
      if (t.id === "wd-add") {
        var f = $("wd-find"), r = $("wd-replace");
        var k = (f.value || "").trim(), v = (r.value || "").trim();
        if (!k || !v) return;
        data.uiText = data.uiText || {};
        data.uiText[k] = v;
        save();
        render();
        if (window.initWording) window.initWording(data.uiText);
      } else if (t.classList && t.classList.contains("wd-del")) {
        var k2 = t.getAttribute("data-find");
        if (data.uiText) delete data.uiText[k2];
        save();
        render();
      }
    });
  }

  window.initWordingAdmin = function (em, d) {
    email = em;
    data = d || {};
    render();
    if (window.initRiskAdmin) window.initRiskAdmin(email, data);
  };
})();
