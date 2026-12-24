/* Self-service wording overrides: { "text as shown": "replacement" } stored in students.data.uiText.
   Applies to visible text nodes; watches for content added later (tables, cards, etc.). */
(function () {
  "use strict";
  var map = {};
  var started = false;

  function norm(s) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim(); }

  function applyNode(node) {
    if (!node || node.nodeType !== 3) return;
    var parent = node.parentNode;
    if (!parent) return;
    var tag = parent.nodeName;
    if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT") return;
    if (parent.id === "lang-toggle") return;
    var s = node.nodeValue;
    if (!s) return;
    var m = s.match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (!m || !m[2]) return;
    var key = norm(m[2]);
    if (!Object.prototype.hasOwnProperty.call(map, key)) return;
    var rep = map[key];
    if (rep == null) return;
    var out = m[1] + rep + m[3];
    if (out !== s) node.nodeValue = out;
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { applyNode(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
    var n;
    while ((n = walker.nextNode())) applyNode(n);
  }

  function startObserver() {
    if (started) return;
    started = true;
    var mo = new MutationObserver(function (muts) {
      muts.forEach(function (mu) {
        if (mu.type === "characterData") applyNode(mu.target);
        else if (mu.addedNodes) mu.addedNodes.forEach(walk);
      });
    });
    if (document.body) mo.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  window.initWording = function (mapIn) {
    map = {};
    if (mapIn && typeof mapIn === "object") {
      Object.keys(mapIn).forEach(function (k) {
        var rep = mapIn[k];
        if (k !== "" && rep != null && String(rep) !== "") map[norm(k)] = String(rep);
      });
    }
    startObserver();
    if (document.body) walk(document.body);
  };
})();
