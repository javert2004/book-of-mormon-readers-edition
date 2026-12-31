(function () {
  'use strict';

  var textRoot = document.getElementById('text');
  if (!textRoot) return;

  // Determine site root relative path from this script's src attribute
  var scriptEl = document.currentScript || document.querySelector('script[src*="assets/connections.js"]');
  var ROOT = '';
  if (scriptEl) {
    var srcAttr = scriptEl.getAttribute('src') || '';
    var idx = srcAttr.indexOf('assets/connections.js');
    if (idx >= 0) ROOT = srcAttr.slice(0, idx);
  }

  var OVERLAY_KEY = 're-conn-overlay';
  var FOCUS_KEY = 're-conn-focus';
  var SKIP_SEL = '.ed, .cite, .lit-note, .qtip, .sp, .chi-lab, .vn, .cn, .xr, .ln-mark, .nest-lab, .uc-cite';

  // --- Complete book catalog across all published works ---
  var EXTRA_BOOKS = [
    { n: 'Abraham', s: 'abr', a: 'Abr.', c: [31, 25, 28, 31, 21] },
    { n: 'Articles of Faith', s: 'aof', a: 'A of F', c: [13] },
    { n: 'Official Declaration', s: 'od', a: 'OD', c: [15, 15] }
  ];
  var PGP_PAGES = {
    moses: 'moses/index.html',
    abr: 'abraham/index.html',
    jsm: 'joseph-smith-matthew/index.html',
    jsh: 'joseph-smith-history/index.html',
    aof: 'articles-of-faith/index.html'
  };
  var DC_RANGES = [
    [1, 19, 'doctrine-and-covenants/sections-1-19/index.html'],
    [20, 28, 'doctrine-and-covenants/sections-20-28/index.html'],
    [29, 40, 'doctrine-and-covenants/sections-29-40/index.html'],
    [41, 50, 'doctrine-and-covenants/sections-41-50/index.html'],
    [51, 64, 'doctrine-and-covenants/sections-51-64/index.html'],
    [65, 76, 'doctrine-and-covenants/sections-65-76/index.html'],
    [77, 88, 'doctrine-and-covenants/sections-77-88/index.html'],
    [89, 102, 'doctrine-and-covenants/sections-89-102/index.html'],
    [103, 123, 'doctrine-and-covenants/sections-103-123/index.html'],
    [124, 128, 'doctrine-and-covenants/sections-124-128/index.html'],
    [129, 138, 'doctrine-and-covenants/sections-129-138/index.html']
  ];
  var BOM_SLUGS = {
    '1ne': 1, '2ne': 1, jacob: 1, enos: 1, jarom: 1, omni: 1, wofm: 1,
    mosiah: 1, alma: 1, hel: 1, '3ne': 1, '4ne': 1, morm: 1, ether: 1, moro: 1
  };

  var BOOKS = [];
  var BY_SLUG = {};
  (window.BOM_NAV || []).forEach(function (b) {
    BOOKS.push(b);
    BY_SLUG[b.s] = b;
  });
  EXTRA_BOOKS.forEach(function (b) {
    if (!BY_SLUG[b.s]) {
      BOOKS.push(b);
      BY_SLUG[b.s] = b;
    }
  });

  function parseAnchor(anchor) {
    if (!anchor || typeof anchor !== 'string') return null;
    var m = anchor.match(/^([a-z0-9]+)-(\d+)-(\d+)$/);
    if (!m) return null;
    return { s: m[1], c: parseInt(m[2], 10), v: parseInt(m[3], 10) };
  }

  function anchorToRef(anchor) {
    var p = parseAnchor(anchor);
    if (!p) return anchor || '';
    var b = BY_SLUG[p.s];
    var name = b ? (b.a || b.n) : p.s;
    if (b && b.c && b.c.length === 1 && p.s !== 'dc' && p.s !== 'od') {
      return name + ' ' + p.v;
    }
    if (p.s === 'dc') return 'D&C ' + p.c + ':' + p.v;
    if (p.s === 'od') return 'OD ' + p.c + ':' + p.v;
    return name + ' ' + p.c + ':' + p.v;
  }

  function anchorToUrl(anchor) {
    if (!anchor) return '#';
    if (document.getElementById(anchor)) return '#' + anchor;
    var p = parseAnchor(anchor);
    if (!p) return '#' + anchor;
    if (p.s === 'dc') {
      for (var i = 0; i < DC_RANGES.length; i++) {
        if (p.c >= DC_RANGES[i][0] && p.c <= DC_RANGES[i][1]) {
          return ROOT + DC_RANGES[i][2] + '#' + anchor;
        }
      }
      return ROOT + 'doctrine-and-covenants/index.html#' + anchor;
    }
    if (p.s === 'od') {
      return ROOT + 'doctrine-and-covenants/official-declarations/index.html#' + anchor;
    }
    if (PGP_PAGES[p.s]) {
      return ROOT + PGP_PAGES[p.s] + '#' + anchor;
    }
    if (window.BOM_BOOKS && window.BOM_BOOKS[p.s]) {
      return window.BOM_BOOKS[p.s] + '#' + anchor;
    }
    if (BOM_SLUGS[p.s]) {
      return ROOT + 'book-of-mormon/index.html#' + anchor;
    }
    if (window.BOM_ELSEWHERE) {
      return window.BOM_ELSEWHERE + '#' + anchor;
    }
    return '#' + anchor;
  }

  function normSpaces(s) {
    return (s || '').replace(/\s+/g, ' ').trim();
  }

  function normQuotes(s) {
    return s.replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"');
  }

  function trunc(s, maxLen) {
    s = normSpaces(s);
    if (s.length <= maxLen) return s;
    return s.slice(0, maxLen - 1).trimEnd() + '…';
  }

  // --- Verse index on this page ---
  var VS = Array.prototype.slice.call(textRoot.querySelectorAll('.vn[id], .cn[id]'));
  var VI = {};
  for (var vi = 0; vi < VS.length; vi++) {
    VI[VS[vi].id] = vi;
  }

  function getVerseTextMap(anchor) {
    var idx = VI[anchor];
    if (idx == null) return null;
    var startEl = VS[idx];
    var endEl = VS[idx + 1] || null;

    var walker = document.createTreeWalker(textRoot, NodeFilter.SHOW_TEXT, null);
    walker.currentNode = startEl;

    var chars = [];
    var out = '';
    var pendingSpace = null;

    var node;
    while ((node = walker.nextNode())) {
      if (endEl && (node === endEl || endEl.contains(node) || (endEl.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING))) {
        break;
      }
      if (startEl.contains(node)) continue;
      var pe = node.parentElement;
      if (!pe || pe.closest(SKIP_SEL)) continue;
      var val = node.nodeValue || '';
      for (var k = 0; k < val.length; k++) {
        var ch = val.charAt(k);
        if (/\s/.test(ch)) {
          if (out.length > 0 && !pendingSpace) pendingSpace = { node: node, offset: k };
        } else {
          if (pendingSpace) {
            out += ' ';
            chars.push({ node: pendingSpace.node, offset: pendingSpace.offset, syntheticSpace: false });
            pendingSpace = false;
          }
          out += ch;
          chars.push({ node: node, offset: k, syntheticSpace: false });
        }
      }
    }
    return { text: out, chars: chars, startEl: startEl };
  }

  function findOccurrence(haystack, needle, occ) {
    needle = normSpaces(needle);
    if (!needle) return null;
    occ = Math.max(0, parseInt(occ, 10) || 0);
    var pos = -1, count = 0, from = 0;
    while ((pos = haystack.indexOf(needle, from)) >= 0) {
      if (count === occ) return { start: pos, end: pos + needle.length };
      count++;
      from = pos + 1;
    }
    var hq = normQuotes(haystack);
    var nq = normQuotes(needle);
    count = 0; from = 0;
    while ((pos = hq.indexOf(nq, from)) >= 0) {
      if (count === occ) return { start: pos, end: pos + nq.length };
      count++;
      from = pos + 1;
    }
    return null;
  }

  // --- Shared data + localStorage overlay ---
  var sharedConnections = [];

  function readOverlay() {
    try {
      var raw = localStorage.getItem(OVERLAY_KEY);
      if (!raw) return {};
      var obj = JSON.parse(raw);
      return obj && typeof obj === 'object' ? obj : {};
    } catch (e) {
      return {};
    }
  }

  function writeOverlay(obj) {
    try {
      if (!obj || Object.keys(obj).length === 0) localStorage.removeItem(OVERLAY_KEY);
      else localStorage.setItem(OVERLAY_KEY, JSON.stringify(obj));
    } catch (e) {}
  }

  function mergeConnections(baseList) {
    var byId = {};
    var order = [];
    (baseList || []).forEach(function (c) {
      if (!c || !c.id) return;
      byId[c.id] = c;
      order.push(c.id);
    });

    var overlay = readOverlay();
    var changedOverlay = false;
    Object.keys(overlay).forEach(function (id) {
      var op = overlay[id];
      if (!op || !op.action) return;
      var shared = byId[id];
      if (op.action === 'remove') {
        if (!shared) {
          delete overlay[id];
          changedOverlay = true;
        } else {
          delete byId[id];
        }
      } else if (op.action === 'add' || op.action === 'edit') {
        var c = op.connection;
        if (!c || !c.id) return;
        if (shared && shared.updated && c.updated && shared.updated >= c.updated) {
          delete overlay[id];
          changedOverlay = true;
        } else {
          var copy = Object.assign({}, c, { _pending: true });
          if (!byId[id]) order.push(id);
          byId[id] = copy;
        }
      }
    });
    if (changedOverlay) writeOverlay(overlay);

    var merged = [];
    order.forEach(function (id) {
      if (byId[id]) merged.push(byId[id]);
    });
    return merged;
  }

  // --- DOM cleanup & rendering ---
  function clearRendered() {
    var cites = textRoot.querySelectorAll('.uc-cite');
    for (var i = 0; i < cites.length; i++) {
      if (cites[i].parentNode) cites[i].parentNode.removeChild(cites[i]);
    }
    var spans = textRoot.querySelectorAll('span.uc-span');
    var parents = [];
    for (var j = 0; j < spans.length; j++) {
      var sp = spans[j];
      var p = sp.parentNode;
      if (!p) continue;
      while (sp.firstChild) p.insertBefore(sp.firstChild, sp);
      p.removeChild(sp);
      if (parents.indexOf(p) < 0) parents.push(p);
    }
    for (var k = 0; k < parents.length; k++) {
      try { parents[k].normalize(); } catch (e) {}
    }
  }

  function wrapVerseIntervals(vmap, intervals) {
    if (!intervals.length) return;
    var ptsSet = {};
    intervals.forEach(function (iv) {
      ptsSet[iv.start] = true;
      ptsSet[iv.end] = true;
    });
    var pts = Object.keys(ptsSet).map(Number).sort(function (a, b) { return a - b; });
    var segments = [];
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1];
      if (b <= a) continue;
      var ids = [];
      for (var j = 0; j < intervals.length; j++) {
        if (intervals[j].start <= a && intervals[j].end >= b) {
          if (ids.indexOf(intervals[j].connId) < 0) ids.push(intervals[j].connId);
        }
      }
      if (ids.length) segments.push({ start: a, end: b, ids: ids });
    }
    if (!segments.length) return;

    var byNode = new Map();
    segments.forEach(function (seg) {
      var curNode = null, curStart = -1, curEnd = -1;
      for (var ci = seg.start; ci < seg.end; ci++) {
        var ch = vmap.chars[ci];
        if (!ch || ch.syntheticSpace) continue;
        if (ch.node !== curNode) {
          if (curNode !== null && curEnd > curStart) {
            if (!byNode.has(curNode)) byNode.set(curNode, []);
            byNode.get(curNode).push({ start: curStart, end: curEnd, ids: seg.ids });
          }
          curNode = ch.node;
          curStart = ch.offset;
          curEnd = ch.offset + 1;
        } else {
          curEnd = ch.offset + 1;
        }
      }
      if (curNode !== null && curEnd > curStart) {
        if (!byNode.has(curNode)) byNode.set(curNode, []);
        byNode.get(curNode).push({ start: curStart, end: curEnd, ids: seg.ids });
      }
    });

    byNode.forEach(function (slices, textNode) {
      if (!textNode.parentNode) return;
      slices.sort(function (x, y) { return y.start - x.start; });
      slices.forEach(function (sl) {
        var len = textNode.nodeValue.length;
        var s = Math.max(0, Math.min(sl.start, len));
        var e = Math.max(s, Math.min(sl.end, len));
        if (e <= s) return;
        if (e < textNode.nodeValue.length) textNode.splitText(e);
        var mid = s > 0 ? textNode.splitText(s) : textNode;
        var span = document.createElement('span');
        span.className = 'uc-span';
        span.setAttribute('data-uc-ids', sl.ids.join(' '));
        span.setAttribute('tabindex', '0');
        span.setAttribute('title', 'Connected phrase — click to highlight connection in margin');
        mid.parentNode.insertBefore(span, mid);
        span.appendChild(mid);
      });
    });
  }

  function insertMarginCard(startEl, cardEl) {
    var intro = startEl.closest('.intro');
    if (intro && intro.parentNode) {
      intro.parentNode.insertBefore(cardEl, intro.nextSibling);
      return;
    }
    var block = startEl.closest('p, li, td, div.chi, div.qa-q, div.qa-a, div.qa-rq');
    if (block) {
      var cur = startEl;
      while (cur.parentNode && cur.parentNode !== block) cur = cur.parentNode;
      if (cur.parentNode === block) {
        block.insertBefore(cardEl, cur.nextSibling);
        return;
      }
    }
    if (startEl.parentNode) {
      startEl.parentNode.insertBefore(cardEl, startEl.nextSibling);
    }
  }

  function setActiveConn(connId) {
    var prev = textRoot.querySelectorAll('.uc-active');
    for (var i = 0; i < prev.length; i++) prev[i].classList.remove('uc-active');
    if (!connId) return;
    var spans = textRoot.querySelectorAll('.uc-span[data-uc-ids]');
    for (var j = 0; j < spans.length; j++) {
      var list = (spans[j].getAttribute('data-uc-ids') || '').split(/\s+/);
      if (list.indexOf(connId) >= 0) spans[j].classList.add('uc-active');
    }
    var items = textRoot.querySelectorAll('.uc-item[data-uc-id="' + connId + '"]');
    for (var k = 0; k < items.length; k++) items[k].classList.add('uc-active');
  }

  function render() {
    clearRendered();
    var all = mergeConnections(sharedConnections);
    if (!all.length) return;

    var byAnchor = {};
    all.forEach(function (conn) {
      if (!conn || !conn.from || !conn.to) return;
      if (VI[conn.from.anchor] != null) {
        if (!byAnchor[conn.from.anchor]) byAnchor[conn.from.anchor] = [];
        byAnchor[conn.from.anchor].push({ conn: conn, side: 'from', here: conn.from, there: conn.to });
      }
      if (VI[conn.to.anchor] != null && !(conn.to.anchor === conn.from.anchor && conn.to.text === conn.from.text && conn.to.occ === conn.from.occ)) {
        if (!byAnchor[conn.to.anchor]) byAnchor[conn.to.anchor] = [];
        byAnchor[conn.to.anchor].push({ conn: conn, side: 'to', here: conn.to, there: conn.from });
      }
    });

    Object.keys(byAnchor).forEach(function (anchor) {
      var entries = byAnchor[anchor];
      var vmap = getVerseTextMap(anchor);
      if (!vmap) return;

      var intervals = [];
      entries.forEach(function (entry) {
        var found = findOccurrence(vmap.text, entry.here.text, entry.here.occ);
        if (found) {
          intervals.push({ start: found.start, end: found.end, connId: entry.conn.id });
        }
      });
      wrapVerseIntervals(vmap, intervals);

      var card = document.createElement('span');
      card.className = 'cite uc-cite ed';
      card.setAttribute('data-uc-anchor', anchor);

      var head = document.createElement('span');
      head.className = 'uc-head';
      head.textContent = entries.length > 1 ? 'Connections' : 'Connection';
      card.appendChild(head);

      entries.forEach(function (entry) {
        var item = document.createElement('span');
        item.className = 'uc-item';
        item.setAttribute('data-uc-id', entry.conn.id);
        item.setAttribute('data-uc-side', entry.side);

        var fromEl = document.createElement('span');
        fromEl.className = 'uc-from';
        fromEl.textContent = '“' + trunc(entry.here.text, 34) + '”';
        fromEl.title = entry.here.text;
        item.appendChild(fromEl);

        var link = document.createElement('a');
        link.className = 'uc-link xref';
        link.href = anchorToUrl(entry.there.anchor);
        link.textContent = anchorToRef(entry.there.anchor);
        link.setAttribute('data-uc-target', entry.conn.id);
        link.addEventListener('click', function () {
          try { sessionStorage.setItem(FOCUS_KEY, entry.conn.id); } catch (e) {}
        });
        item.appendChild(link);

        if (entry.conn._pending) {
          var pend = document.createElement('span');
          pend.className = 'uc-pending-tag';
          pend.textContent = '(local)';
          pend.title = 'Saved on this device; will become shared once the GitHub connection issue is applied.';
          item.appendChild(pend);
        }

        if (entry.there.text) {
          var toPh = document.createElement('span');
          toPh.className = 'uc-to-phrase';
          toPh.textContent = trunc(entry.there.text, 40);
          toPh.title = entry.there.text;
          item.appendChild(toPh);
        }

        if (entry.conn.note) {
          var noteEl = document.createElement('span');
          noteEl.className = 'uc-note';
          noteEl.textContent = entry.conn.note;
          item.appendChild(noteEl);
        }

        card.appendChild(item);
      });

      insertMarginCard(vmap.startEl, card);
    });

    try {
      var focusId = sessionStorage.getItem(FOCUS_KEY);
      if (focusId) {
        sessionStorage.removeItem(FOCUS_KEY);
        setActiveConn(focusId);
      }
    } catch (e) {}
  }

  textRoot.addEventListener('click', function (ev) {
    var sp = ev.target.closest && ev.target.closest('.uc-span');
    if (sp) {
      var ids = (sp.getAttribute('data-uc-ids') || '').trim().split(/\s+/).filter(Boolean);
      if (ids.length) {
        setActiveConn(ids[0]);
        var marginItem = textRoot.querySelector('.uc-item[data-uc-id="' + ids[0] + '"]');
        if (marginItem && marginItem.scrollIntoView) {
          var r = marginItem.getBoundingClientRect();
          if (r.top < 80 || r.bottom > window.innerHeight - 40) {
            marginItem.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          }
        }
      }
      return;
    }
    var item = ev.target.closest && ev.target.closest('.uc-item');