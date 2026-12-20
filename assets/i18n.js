/* English ↔ Chinese toggle. Dictionary in assets/i18n-zh.js; page reloads when switched. */
(function () {
  var LANG_KEY = "site-lang";
  var lang = (localStorage.getItem(LANG_KEY) || "en").toLowerCase();
  var dict = window.ZH || {};
  var MONTHS = { Jan: "1月", Feb: "2月", Mar: "3月", Apr: "4月", May: "5月", Jun: "6月", Jul: "7月", Aug: "8月", Sep: "9月", Oct: "10月", Nov: "11月", Dec: "12月" };

  function monthZh(m) { return MONTHS[m] || m; }

  var patterns = [
    [/^Last (\d+) weeks? · target ([\d.]+) h$/, function (m) { return "最近 " + m[1] + " 周 · 目标 " + m[2] + " 小时"; }],
    [/^Hours logged in (\w{3})$/, function (m) { return monthZh(m[1]) + "已记录小时"; }],
    [/^of ([\d.]+) · (\d+) weeks? logged$/, function (m) { return "共 " + m[1] + " · 已记录 " + m[2] + " 周"; }],
    [/^Logged ([\d.]+) h of ([\d.]+) h planned$/, function (m) { return "已记录 " + m[1] + " 小时 / 计划 " + m[2] + " 小时"; }],
    [/^Logged ([\d.]+) h across (\d+) weeks? · ([\d.]+) h target for those weeks\.$/, function (m) { return "已记录 " + m[1] + " 小时，共 " + m[2] + " 周 · 这些周目标 " + m[3] + " 小时"; }],
    [/^([\d.]+) h$/, function (m) { return m[1] + " 小时"; }],
    [/^([\d.]+) h \/ wk$/, function (m) { return m[1] + " 小时/周"; }],
    [/^view only · (.*)$/, function (m) { return "仅查看 · " + m[1]; }],
    [/^editable by advisor · (.*) · saves automatically$/, function (m) { return "顾问可编辑 · " + m[1] + " · 自动保存"; }],
    [/^Case manager: (.+)$/, function (m) { return "负责顾问：" + m[1]; }],
    [/^Curriculum: (.*)$/, function (m) { return "课程体系：" + m[1]; }],
    [/^GPA ([\d.]+) \(unweighted\) · ([\d.]+) \(weighted\) · ([\d.]+) credits$/, function (m) { return "GPA " + m[1] + "（不加权）· " + m[2] + "（加权）· " + m[3] + " 学分"; }],
    [/^add \/ edit \/ complete \/ archive — saves automatically · (.*)$/, function (m) { return "添加 / 编辑 / 完成 / 归档 — 自动保存 · " + m[1]; }],
    [/^editable · (.*) · saves automatically$/, function (m) { return "可编辑 · " + m[1] + " · 自动保存"; }],
    [/^Prepared by the case-management team(?: · data as of (.*))?$/, function (m) { return "案例管理团队制作" + (m[1] ? " · 数据截至 " + m[1] : ""); }],
    [/^No dashboard is linked to (.*)\. Contact your case manager\.$/, function (m) { return "尚未为 " + m[1] + " 关联看板，请联系你的顾问。"; }],
    [/^Could not load students: (.*)$/, function (m) { return "无法加载学生：" + m[1]; }],
    [/^Could not load your dashboard: (.*)$/, function (m) { return "无法加载你的看板：" + m[1]; }],
    [/^Could not sign in\.$/, function () { return "登录失败。"; }],
    [/^No data$/, function () { return "无数据"; }],
    [/^(\w{3}) (\d{1,2})$/, function (m) { return monthZh(m[1]) + m[2] + "日"; }],
    [/^(\w{3}) (\d{1,2}), (\d{4})$/, function (m) { return m[3] + "年" + monthZh(m[1]) + m[2] + "日"; }],
    [/^(\w{3}) (\d{4})$/, function (m) { return m[2] + "年" + monthZh(m[1]); }],
    [/^(.+?) · target ([\d.]+) h$/, function (m) { return m[1] + " · 目标 " + m[2] + " 小时"; }]
  ];

  function translateCore(t) {
    if (dict[t]) return dict[t];
    for (var i = 0; i < patterns.length; i++) {
      var m = t.match(patterns[i][0]);
      if (m) return patterns[i][1](m);
    }
    if (t.indexOf(" · ") >= 0) {
      var parts = t.split(" · ");
      var changed = false;
      var out = parts.map(function (p) {
        var tr = translateCore(p.trim());
        if (tr !== p.trim()) changed = true;
        return tr;
      });
      if (changed) return out.join(" · ");
    }
    return t;
  }

  function translateString(s) {
    var m = String(s).match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (!m || !m[2]) return s;
    var t = translateCore(m[2].replace(/\s+/g, " ").trim());
    return m[1] + t + m[3];
  }

  function translateNode(node) {
    if (!node || node.nodeType !== 3) return;
    var tag = node.parentNode && node.parentNode.nodeName;
    if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT") return;
    if (node.parentNode && node.parentNode.id === "lang-toggle") return;
    var s = node.nodeValue;
    var t = translateString(s);
    if (t !== s) node.nodeValue = t;
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { translateNode(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
    var n;
    while ((n = walker.nextNode())) translateNode(n);
  }

  function addToggle() {
    if (document.getElementById("lang-toggle")) return;
    var b = document.createElement("button");
    b.id = "lang-toggle";
    b.type = "button";
    b.textContent = lang === "zh" ? "English" : "中文";
    b.style.cssText = "position:fixed;right:16px;bottom:16px;z-index:1200;padding:8px 14px;border-radius:999px;border:1px solid #c9d6e8;background:#1f3a5f;color:#fff;font-size:12px;font-weight:600;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.25);font-family:inherit;";
    b.addEventListener("click", function () {
      localStorage.setItem(LANG_KEY, lang === "zh" ? "en" : "zh");
      location.reload();
    });
    document.body.appendChild(b);
  }

  function init() {
    addToggle();
    if (lang !== "zh" || !Object.keys(dict).length) return;
    walk(document.body);
    var mo = new MutationObserver(function (muts) {
      muts.forEach(function (mut) {
        if (mut.type === "characterData") { translateNode(mut.target); }
        else { mut.addedNodes.forEach(function (n) { walk(n); }); }
      });
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
