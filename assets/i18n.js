/* English ↔ Chinese translation. Dictionary in assets/i18n-zh.js; page reloads when switched. */
(function () {
  var LANG_KEY = "site-lang";
  var lang = (localStorage.getItem(LANG_KEY) || "en").toLowerCase();
  var dict = window.ZH || {};
  var MONTHS = { Jan: "1月", Feb: "2月", Mar: "3月", Apr: "4月", May: "5月", Jun: "6月", Jul: "7月", Aug: "8月", Sep: "9月", Oct: "10月", Nov: "11月", Dec: "12月" };
  var SEASONS = { Spring: "春季", Summer: "夏季", Fall: "秋季", Winter: "冬季" };

  function monthZh(m) { return MONTHS[m] || m; }
  function monthDay(s) {
    var m = String(s || "").match(/^([A-Z][a-z]{2}) (\d{1,2})$/);
    return m ? monthZh(m[1]) + m[2] + "日" : s;
  }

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
    [/^Prepared by the case-management team(?: · data as of (.*))?$/, function (m) {
      var d = m[1] || "";
      var dm = d.match(/^([A-Z][a-z]{2}) (\d{1,2}), (\d{4})$/);
      if (dm) d = dm[3] + "年" + monthZh(dm[1]) + dm[2] + "日";
      return "案例管理团队制作" + (d ? " · 数据截至 " + d : "");
    }],
    [/^No dashboard is linked to (.*)\. Contact your case manager\.$/, function (m) { return "尚未为 " + m[1] + " 关联看板，请联系你的顾问。"; }],
    [/^Could not load students: (.*)$/, function (m) { return "无法加载学生：" + m[1]; }],
    [/^Could not load your dashboard: (.*)$/, function (m) { return "无法加载你的看板：" + m[1]; }],
    [/^Could not load this dashboard: (.*)$/, function (m) { return "无法加载此看板：" + m[1]; }],
    [/^Could not sign in\.$/, function () { return "登录失败。"; }],
    [/^No data$/, function () { return "无数据"; }],
    [/^(\w{3}) (\d{1,2}), (\d{4})$/, function (m) { return m[3] + "年" + monthZh(m[1]) + m[2] + "日"; }],
    [/^([A-Z][a-z]{2}) (\d{1,2}) (\d{4})$/, function (m) { return m[3] + "年" + monthZh(m[1]) + m[2] + "日"; }],
    [/^(\w{3}) (\d{1,2})$/, function (m) { return monthZh(m[1]) + m[2] + "日"; }],
    [/^(\w{3}) (\d{4})$/, function (m) { return m[2] + "年" + monthZh(m[1]); }],
    [/^([A-Z][a-z]{2}) '(\d{2})$/, function (m) { return "20" + m[2] + "年" + monthZh(m[1]); }],
    [/^([A-Z][a-z]{2})$/, function (m) { return MONTHS[m[1]] || m[0]; }],
    [/^(Spring|Summer|Fall|Winter) (\d{4})$/, function (m) { return m[2] + " 年" + SEASONS[m[1]]; }],
    [/^Grade (\d+) → Grade (\d+)$/, function (m) { return m[1] + " 年级 → " + m[2] + " 年级"; }],
    [/^Grade (\d+)$/, function (m) { return m[1] + " 年级"; }],
    [/^([A-Z][a-z]{2}) (\d{1,2}): ([\d.]+) h · target ([\d.]+) h$/, function (m) { return monthZh(m[1]) + m[2] + "日：" + m[3] + " 小时 · 目标 " + m[4] + " 小时"; }],
    [/^([A-Z][a-z]{2}) (\d{1,2}): no data$/, function (m) { return monthZh(m[1]) + m[2] + "日：无数据"; }],
    [/^Week (\d+): ([\d.]+) h · target ([\d.]+) h$/, function (m) { return "第 " + m[1] + " 周：" + m[2] + " 小时 · 目标 " + m[3] + " 小时"; }],
    [/^Week (\d+): no data$/, function (m) { return "第 " + m[1] + " 周：无数据"; }],
    [/^Week (\d+): ([\d.]+) h$/, function (m) { return "第 " + m[1] + " 周：" + m[2] + " 小时"; }],
    [/^Hours week (\d+)$/, function (m) { return "第 " + m[1] + " 周小时数"; }],
    [/^Logged (\d+) weeks? · ([\d.]+) h of ([\d.]+) h target \((\d+)%\)\. Saved in this browser only\.$/, function (m) { return "已记录 " + m[1] + " 周 · " + m[2] + " / 目标 " + m[3] + " 小时（" + m[4] + "%）。仅保存在此浏览器中。"; }],

    /* auto risk flags */
    [/^Hours coverage — (\d+)%$/, function (m) { return "小时覆盖率 — " + m[1] + "%"; }],
    [/^Logged ([\d.]+) of ([\d.]+) h in the (\d+) weeks? started so far\.$/, function (m) { return "截至目前已开始的 " + m[3] + " 周中，已记录 " + m[1] + " / " + m[2] + " 小时。"; }],
    [/^Σ logged ÷ Σ planned = (.*)$/, function (m) { return "Σ 已记录 ÷ Σ 计划 = " + m[1]; }],
    [/^(.+?) — no hours logged yet$/, function (m) { return translateCore(m[1]) + " — 尚未记录小时"; }],
    [/^(.+?) — (\d+)% of planned hours$/, function (m) { return translateCore(m[1]) + " — 已完成计划小时的 " + m[2] + "%"; }],
    [/^Logged ([\d.]+) of ([\d.]+) h planned through week (\d+)\.$/, function (m) { return "截至第 " + m[3] + " 周，已记录 " + m[1] + " / 计划 " + m[2] + " 小时。"; }],
    [/^logged ÷ planned = (.*)$/, function (m) { return "已记录 ÷ 计划 = " + m[1]; }],
    [/^(.+?) — projected to fall short$/, function (m) { return translateCore(m[1]) + " — 预计无法完成"; }],
    [/^Behind by ([\d.]+) h\. Catching up needs ([\d.]+) h\/wk over the (\d+) weeks left \(plan ([\d.]+) h\/wk\)\.$/, function (m) { return "还差 " + m[1] + " 小时。要在剩余 " + m[3] + " 周内追上，需每周 " + m[2] + " 小时（原计划每周 " + m[4] + " 小时）。"; }],
    [/^Heavy week — Week (\d+) \(([\d.]+) h\)$/, function (m) { return "高强度周 — 第 " + m[1] + " 周（" + m[2] + " 小时）"; }],
    [/^Week (\d+) is the heaviest target: ([\d.]+) h against a median of ([\d.]+) h\/week\.$/, function (m) { return "第 " + m[1] + " 周目标最重：" + m[2] + " 小时，而每周目标中位数仅 " + m[3] + " 小时。"; }],
    [/^target ÷ median = (.*)$/, function (m) { return "目标 ÷ 中位数 = " + m[1]; }],
    [/^Coming up — (\w{3}) (\d{1,2}) \(today\)$/, function (m) { return "即将到来 — " + monthDay(m[1] + " " + m[2]) + "（今天）"; }],
    [/^Coming up — (\w{3}) (\d{1,2}) \(in (\d+) days?\)$/, function (m) { return "即将到来 — " + monthDay(m[1] + " " + m[2]) + "（" + m[3] + " 天后）"; }],
    [/^Next deadline has passed — (.+)$/, function (m) { return "下一截止日期已过 — " + translateCore(m[1]); }],
    [/^Next deadline — (.+?) \(in (\d+) days?\)$/, function (m) { return "下一截止日期 — " + translateCore(m[1]) + "（" + m[2] + " 天后）"; }],
    [/^days until = (-?\d+) (≤|<) (\d+)(?: days?)?$/, function (m) { return "距今天数 = " + m[1] + " " + m[2] + " " + m[3] + " 天"; }],
    [/^days until = (.*)$/, function (m) { return "距今天数 = " + m[1]; }],
    [/^Overdue action — (.*)$/, function (m) { return "已逾期行动 — " + translateCore(m[1]); }],
    [/^Due (.+?) \((\d+) days? overdue\) · (.*) · (.*)$/, function (m) { return "到期 " + translateCore(m[1]) + "（已逾期 " + m[2] + " 天）· " + translateCore(m[3]) + " · " + translateCore(m[4]); }],
    [/^(\d+) actions? due within (\d+) days$/, function (m) { return "未来 " + m[2] + " 天内有 " + m[1] + " 项行动到期"; }],
    [/^(.+?) — (\w{3} \d{1,2}) \((\d+)d\)$/, function (m) { return translateCore(m[1]) + " — " + monthDay(m[2]) + "（" + m[3] + " 天后）"; }],
    [/^due − today = (.+?) days ≤ (\d+) days AND status ≠ Done$/, function (m) { return "到期日 − 今天 = " + m[1] + " 天 ≤ " + m[2] + " 天，且状态 ≠ 已完成"; }],
    [/^due − today = (.*)$/, function (m) { return "到期日 − 今天 = " + m[1]; }],
    [/^due date < today AND status ≠ Done$/, function () { return "到期日 < 今天 且 状态 ≠ 已完成"; }],
    [/^Reflection \/ evidence missing — (\d+) weeks?$/, function (m) { return "缺少反思 / 证据 — " + m[1] + " 周"; }],
    [/^Hours are logged for weeks? (.+?) but there is no note or evidence\.$/, function (m) { return "已记录小时的第 " + m[1] + " 周没有反思或证据。"; }],
    [/^weeks with logged hours & no note\/evidence = (.*)$/, function (m) { return "有记录小时但无反思/证据的周数 = " + m[1]; }],
    [/^(.+?) — ([\d.]+) vs target ([\d.]+)$/, function (m) { return translateCore(m[1]) + " — " + m[2] + "（目标 " + m[3] + "）"; }],
    [/^Gap ([\d.]+) \((\d+)% below target\)\.$/, function (m) { return "差距 " + m[1] + "（低于目标 " + m[2] + "%）。"; }],
    [/^value ÷ target = (.*)$/, function (m) { return "当前值 ÷ 目标 = " + m[1]; }],
    [/^Latest term is ([\d.]+) below the previous term\.$/, function (m) { return "最近学期比上一学期低 " + m[1] + "。"; }],
    [/^latest − previous = (.*)$/, function (m) { return "最近 − 上次 = " + m[1]; }],
    [/^Auto rules — hours coverage < ([\d.]+)% · activity pace < ([\d.]+)% · projected shortfall > ([\d.]+)× rate · heavy week > ([\d.]+)× median · reflections missing ≥ ([\d.]+) · score below target · GPA drop ≥ ([\d.]+) · milestones ≤ (\d+) days \(nearest (\d+)\) · deadline ≤ (\d+) days · actions due ≤ (\d+) days\. Thresholds are editable in$/, function (m) {
      return "自动规则 — 小时覆盖率 < " + m[1] + "% · 活动进度 < " + m[2] + "% · 预计缺口 > 剩余周速率 " + m[3] + " 倍 · 高强度周 > 中位数 " + m[4] + " 倍 · 缺少反思 ≥ " + m[5] + " 周 · 分数低于目标 · GPA 下降 ≥ " + m[6] + " · 里程碑 ≤ " + m[7] + " 天内（最多 " + m[8] + " 项）· 截止日期 ≤ " + m[9] + " 天内 · 行动项 ≤ " + m[10] + " 天内到期。可在管理页的";
    }],
    [/^\(default ([\d.]+)\)$/, function (m) { return "（默认 " + m[1] + "）"; }],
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
    var parent = node.parentNode;
    var tag = parent && parent.nodeName;
    if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT") return;
    if (parent && parent.id === "lang-toggle") return;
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

  function translateAttrs(root) {
    if (!root || root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    var nodes = [];
    if (root.nodeType === 1 && root.matches && root.matches("[placeholder],[title],[aria-label]")) nodes.push(root);
    if (root.querySelectorAll) {
      root.querySelectorAll("[placeholder],[title],[aria-label]").forEach(function (el) { nodes.push(el); });
    }
    nodes.forEach(function (el) {
      ["placeholder", "title", "aria-label"].forEach(function (attr) {
        var v = el.getAttribute(attr);
        if (!v) return;
        var t = translateString(v);
        if (t !== v) el.setAttribute(attr, t);
      });
    });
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
    walk(document.documentElement);
    translateAttrs(document.documentElement);
    var mo = new MutationObserver(function (muts) {
      muts.forEach(function (mut) {
        if (mut.type === "characterData") { translateNode(mut.target); }
        else if (mut.type === "attributes") { translateAttrs(mut.target); }
        else { mut.addedNodes.forEach(function (n) { walk(n); if (n.nodeType === 1) translateAttrs(n); }); }
      });
    });
    mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["placeholder", "title", "aria-label"] });
  }

  window.i18n = { lang: lang, t: translateString, core: translateCore };
  window.i18nT = translateString;

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
