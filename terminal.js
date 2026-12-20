/* hubtech: streams terminal text onto the page like code being written.
   All text is already in the HTML, so the page works with JavaScript off. */
(function () {
  var terms = document.querySelectorAll('.terminal');
  if (!terms.length) return;

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;

  var items = [];
  var total = 0;
  terms.forEach(function (t) {
    var walker = document.createTreeWalker(t, NodeFilter.SHOW_TEXT, null);
    var n;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      items.push({ node: n, text: n.nodeValue });
      total += n.nodeValue.length;
    }
    t.setAttribute('aria-busy', 'true');
  });
  if (!total) return;

  items.forEach(function (it) { it.node.nodeValue = ''; });

  var seconds = parseFloat(document.body.getAttribute('data-duration')) || 5;
  var rate = Math.max(total / (seconds * 1000), 0.04); // characters per ms
  var cursor = document.createElement('span');
  cursor.className = 'cursor';
  cursor.setAttribute('aria-hidden', 'true');

  var follow = true;
  ['wheel', 'touchmove', 'keydown'].forEach(function (ev) {
    window.addEventListener(ev, function () { follow = false; }, { passive: true });
  });

  var skip = document.getElementById('skip-anim');
  var done = false;
  var start = null;
  var shown = 0;

  function finish() {
    if (done) return;
    done = true;
    items.forEach(function (it) { it.node.nodeValue = it.text; });
    if (cursor.parentNode) cursor.parentNode.removeChild(cursor);
    terms.forEach(function (t) { t.removeAttribute('aria-busy'); });
    if (skip) skip.hidden = true;
  }

  if (skip) {
    skip.hidden = false;
    skip.addEventListener('click', finish);
  }

  function frame(now) {
    if (done) return;
    if (start === null) start = now;
    var want = Math.min(total, Math.floor((now - start) * rate));
    if (want > shown) {
      var remaining = want;
      var current = null;
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        if (remaining >= it.text.length) {
          it.node.nodeValue = it.text;
          remaining -= it.text.length;
          current = it;
        } else {
          it.node.nodeValue = it.text.slice(0, remaining);
          current = it;
          remaining = 0;
          break;
        }
      }
      shown = want;
      if (current) current.node.parentNode.insertBefore(cursor, current.node.nextSibling);
      if (follow) cursor.scrollIntoView({ block: 'nearest' });
    }
    if (shown >= total) { finish(); return; }
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
