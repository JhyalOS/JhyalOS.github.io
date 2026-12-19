// The guide's search. It reads search.json, which sits beside the pages of
// each language, the first time the box is used, and looks for every word
// typed anywhere in a part's heading or text. No words are split by the
// script itself, so it works for languages written without spaces too.
(function () {
  var box = document.querySelector(".find");
  var q = document.getElementById("q");
  var hits = document.getElementById("hits");
  if (!box || !q || !hits) return;
  box.hidden = false;
  var parts = null;
  var at = -1;

  function load() {
    if (parts) return Promise.resolve();
    return fetch("search.json").then(function (r) { return r.json(); }).then(function (d) {
      parts = d.map(function (p) { return { u: p.u, t: p.t, h: p.h, x: p.x, lt: p.t.toLowerCase(), lh: p.h.toLowerCase(), lx: p.x.toLowerCase() }; });
    });
  }

  function el(tag, text, cls) {
    var e = document.createElement(tag);
    if (text) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  }

  // The words around the first match, so the reader sees why it was found.
  function around(p, word) {
    var i = p.lx.indexOf(word);
    if (i < 0) return p.x.slice(0, 110);
    var from = Math.max(0, i - 40);
    return (from ? "… " : "") + p.x.slice(from, from + 120) + (from + 120 < p.x.length ? " …" : "");
  }

  function show() {
    var words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
    hits.textContent = "";
    at = -1;
    if (!words.length || !parts) { hits.hidden = true; return; }
    var found = [];
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i], score = 0, ok = true;
      for (var w = 0; w < words.length; w++) {
        var s = (p.lt.indexOf(words[w]) >= 0 ? 6 : 0) + (p.lh.indexOf(words[w]) >= 0 ? 4 : 0) + (p.lx.indexOf(words[w]) >= 0 ? 1 : 0);
        if (!s) { ok = false; break; }
        score += s;
      }
      if (ok) found.push({ p: p, score: score });
    }
    found.sort(function (a, b) { return b.score - a.score; });
    found.slice(0, 8).forEach(function (f) {
      var a = el("a");
      a.href = f.p.u;
      a.appendChild(el("b", f.p.h || f.p.t));
      if (f.p.h) a.appendChild(el("small", f.p.t));
      a.appendChild(el("span", around(f.p, words[0])));
      hits.appendChild(a);
    });
    if (!found.length) hits.appendChild(el("p", q.getAttribute("data-none")));
    hits.hidden = false;
  }

  function move(by) {
    var list = hits.querySelectorAll("a");
    if (!list.length) return;
    at = (at + by + list.length) % list.length;
    for (var i = 0; i < list.length; i++) list[i].classList.toggle("at", i === at);
    list[at].scrollIntoView({ block: "nearest" });
  }

  q.addEventListener("focus", function () { load().then(show); });
  q.addEventListener("input", function () { load().then(show); });
  q.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
    else if (e.key === "Enter") {
      var list = hits.querySelectorAll("a");
      var go = list[at < 0 ? 0 : at];
      if (go) location.href = go.href;
    } else if (e.key === "Escape") { hits.hidden = true; q.blur(); }
  });
  document.addEventListener("click", function (e) { if (!box.contains(e.target)) hits.hidden = true; });
  document.addEventListener("keydown", function (e) {
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName);
    if (e.key === "/" && !typing) { e.preventDefault(); q.focus(); }
  });
})();
