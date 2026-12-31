(function () {
  'use strict';

  var textRoot = document.getElementById('text');
  if (!textRoot) return;

  var scriptEl = document.currentScript || document.querySelector('script[src*="assets/connections.js"]');
  var ROOT = '';
  if (scriptEl) {
    var srcAttr = scriptEl.getAttribute('src') || '';
    var idx = srcAttr.indexOf('assets/connections.js');
    if (idx >= 0) ROOT = srcAttr.slice(0, idx);
  }

  var REPO = 'https://github.com/javert2004/book-of-mormon-readers-edition';
  var OVERLAY_KEY = 're-conn-overlay';
  var PENDING_KEY = 're-conn-pending';
  var FOCUS_KEY = 're-conn-focus';
  var SKIP_SEL = '.ed, .cite, .lit-note, .qtip, .sp, .chi-lab, .vn, .cn, .xr, .ln-mark, .nest-lab, .uc-cite';
  var BT = String.fromCharCode(96);
  var FENCE = BT + BT + BT;

  var EXTRA_BOOKS = [{"n":"Doctrine and Covenants","s":"dc","a":"D&C","c":[39,3,20,7,35,37,8,12,14,70,30,9,1,11,6,6,9,47,41,84,12,4,7,19,16,2,18,16,50,11,13,5,18,12,27,8,4,42,24,3,12,93,35,6,75,33,4,6,28,46,20,44,7,10,6,20,16,65,24,17,39,9,66,43,6,13,14,35,8,18,11,26,6,7,36,119,15,22,4,5,7,24,6,120,12,11,8,141,21,37,6,2,53,17,17,9,28,48,8,17,101,34,40,86,41,8,100,8,80,16,11,34,10,2,19,1,16,6,7,1,46,9,17,145,4,3,12,25,9,23,8,66,74,12,7,42,10,60]},{"n":"Joseph Smith—History","s":"jsh","a":"JS—H","c":[75]},{"n":"Joseph Smith—Matthew","s":"jsm","a":"JS—M","c":[55]},{"n":"Moses","s":"moses","a":"Moses","c":[42,31,25,32,59,68,69,30]},{"n":"Abraham","s":"abr","a":"Abr.","c":[31,25,28,31,21]},{"n":"Articles of Faith","s":"aof","a":"A of F","c":[13]},{"n":"Official Declaration","s":"od","a":"OD","c":[15,15]}];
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

  var BOOK_KEYS = [];
  BOOKS.forEach(function (b) {
    var ks = [b.n, b.a, b.s].map(function (k) { return (k || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }).filter(Boolean);
    if (b.s === 'wofm') ks.push('wom', 'wm');
    if (b.s === 'dc') ks.push('dc', 'dandc', 'doctrineandcovenants');
    if (b.s === 'jsh') ks.push('jsh', 'josephsmithhistory');
    if (b.s === 'jsm') ks.push('jsm', 'josephsmithmatthew');
    if (b.s === 'aof') ks.push('aof', 'articlesoffaith');
    if (b.s === 'od') ks.push('od', 'officialdeclaration', 'officialdeclarations');
    BOOK_KEYS.push({ b: b, ks: ks, full: ks[0] });
  });

  function findBook(raw) {
    var t = (raw || '').toLowerCase()
      .replace(/^(i{1,3}|iv)\s+(?=[a-z])/, function (m) {
        return { 'i ': '1', 'ii ': '2', 'iii ': '3', 'iv ': '4' }[m] || m;
      })
      .replace(/[^a-z0-9]/g, '');
    if (!t) return null;
    var exact = BOOK_KEYS.filter(function (k) { return k.ks.indexOf(t) >= 0; });
    if (exact.length === 1) return exact[0].b;
    var pre = BOOK_KEYS.filter(function (k) {
      return k.full.indexOf(t) === 0 || k.ks.some(function (x) { return x.indexOf(t) === 0; });
    });
    if (pre.length === 1) return pre[0].b;
    return null;
  }

  function parseAnchor(anchor) {
    if (!anchor || typeof anchor !== 'string') return null;
    var m = anchor.match(/^([a-z0-9]+)-(\d+)-(\d+)$/);
    if (!m) return null;
    return { s: m[1], c: parseInt(m[2], 10), v: parseInt(m[3], 10) };
  }

  function parseRef(input) {
    var raw = (input || '').trim();
    if (!raw) return { error: 'Enter a verse reference (e.g. Alma 32:21 or Josh 1:6).' };
    var pa = parseAnchor(raw.toLowerCase());
    if (pa && BY_SLUG[pa.s]) {
      var bb = BY_SLUG[pa.s];
      if (pa.c >= 1 && pa.c <= bb.c.length && pa.v >= 1 && pa.v <= bb.c[pa.c - 1]) {
        var anc0 = pa.s + '-' + pa.c + '-' + pa.v;
        return { anchor: anc0, ref: anchorToRef(anc0) };
      }
    }
    var s = raw.replace(/[.,]/g, ' ').replace(/\s+/g, ' ').trim();
    var m = s.match(/^(.+?)\s+(\d+)\s*[: ]\s*(\d+)$/);
    var bookStr, ch, vs;
    if (m) {
      bookStr = m[1];
      ch = parseInt(m[2], 10);
      vs = parseInt(m[3], 10);
    } else {
      var m1 = s.match(/^(.+?)\s+(\d+)$/);
      if (!m1) return { error: 'Could not read reference “' + raw + '”. Use “Book chapter:verse”, e.g. Alma 32:21.' };
      bookStr = m1[1];
      ch = 1;
      vs = parseInt(m1[2], 10);
    }
    var b = findBook(bookStr);
    if (!b) return { error: 'Book not found on this site: “' + bookStr + '”.' };
    if (b.c.length > 1 && !m) {
      return { error: b.n + ' has multiple chapters — include chapter and verse (e.g. ' + (b.a || b.n) + ' ' + vs + ':1).' };
    }
    if (ch < 1 || ch > b.c.length) {
      return { error: b.n + ' has chapters 1–' + b.c.length + ' (got ' + ch + ').' };
    }
    var maxV = b.c[ch - 1];
    if (vs < 1 || vs > maxV) {
      return { error: b.n + ' ' + ch + ' has verses 1–' + maxV + ' (got ' + vs + ').' };
    }
    var anchor = b.s + '-' + ch + '-' + vs;
    return { anchor: anchor, ref: anchorToRef(anchor) };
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

  function genId() {
    var d = new Date();
    var y = d.getUTCFullYear();
    var mo = String(d.getUTCMonth() + 1).padStart(2, '0');
    var da = String(d.getUTCDate()).padStart(2, '0');
    var rand = '';
    if (window.crypto && crypto.getRandomValues) {
      var a = new Uint8Array(4);
      crypto.getRandomValues(a);
      for (var i = 0; i < a.length; i++) rand += a[i].toString(16).padStart(2, '0');
    } else {
      rand = Math.random().toString(16).slice(2, 10);
    }
    return 'conn-' + y + mo + da + '-' + rand.slice(0, 6);
  }

  var VS = Array.prototype.slice.call(textRoot.querySelectorAll('.vn[id], .cn[id]'));
  var VI = {};
  for (var vi = 0; vi < VS.length; vi++) {
    VI[VS[vi].id] = vi;
  }

  function verseAnchorForNode(node, offset) {
    if (!node) return null;
    var probe = node;
    if (node.nodeType === 1) {
      var kids = node.childNodes;
      if (typeof offset === 'number' && offset > 0 && kids[offset - 1]) probe = kids[offset - 1];
      else if (typeof offset === 'number' && offset < kids.length && kids[offset]) probe = kids[offset];
    }
    var el = probe.nodeType === 1 ? probe : probe.parentElement;
    if (!el || !textRoot.contains(el)) return null;
    var hit = el.closest && el.closest('#text .vn[id], #text .cn[id]');
    if (hit) return hit.id;
    var best = null;
    for (var i = 0; i < VS.length; i++) {
      if (VS[i] === probe || VS[i].contains(probe)) { best = VS[i].id; continue; }
      var pos = VS[i].compareDocumentPosition(probe);
      if (pos & Node.DOCUMENT_POSITION_FOLLOWING) best = VS[i].id;
      if ((pos & Node.DOCUMENT_POSITION_PRECEDING) && !VS[i].contains(probe)) break;
    }
    return best;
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
            pendingSpace = null;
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

  function scriptureInRange(range) {
    var frag = range.cloneContents();
    var kill = frag.querySelectorAll(SKIP_SEL);
    for (var i = 0; i < kill.length; i++) {
      if (kill[i].parentNode) kill[i].parentNode.removeChild(kill[i]);
    }
    return normSpaces(frag.textContent || '');
  }

  function readSelectionPhrase() {
    var sel = window.getSelection && window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
    var range = sel.getRangeAt(0);
    var sc = range.startContainer, ec = range.endContainer;
    var se = sc.nodeType === 1 ? sc : sc.parentElement;
    var ee = ec.nodeType === 1 ? ec : ec.parentElement;
    if (!se || !ee || !textRoot.contains(se) || !textRoot.contains(ee)) return null;
    if (se.closest('.uc-cite, .cite, .qtip') || ee.closest('.uc-cite, .cite, .qtip')) return null;

    var text = scriptureInRange(range);
    if (!text) return null;

    var startAnchor = verseAnchorForNode(sc, range.startOffset);
    var endAnchor = verseAnchorForNode(ec, range.endOffset);
    if (!startAnchor) return null;
    if (endAnchor && endAnchor !== startAnchor) {
      return { crossVerse: true, startAnchor: startAnchor, endAnchor: endAnchor, text: text };
    }

    var vmap = getVerseTextMap(startAnchor);
    if (!vmap) return null;

    var selCharIdx = -1;
    for (var i = 0; i < vmap.chars.length; i++) {
      var c = vmap.chars[i];
      if (c.node === sc && c.offset >= range.startOffset) {
        selCharIdx = i;
        break;
      }
      var cmp = range.comparePoint(c.node, c.offset);
      if (cmp >= 0) {
        selCharIdx = i;
        break;
      }
    }

    var occ = 0;
    if (selCharIdx >= 0) {
      var pos = -1, from = 0;
      while ((pos = vmap.text.indexOf(text, from)) >= 0) {
        if (pos >= selCharIdx - 1) break;
        occ++;
        from = pos + 1;
      }
    }
    if (!findOccurrence(vmap.text, text, occ)) {
      if (findOccurrence(vmap.text, text, 0)) occ = 0;
      else return null;
    }

    var rects = range.getClientRects ? Array.prototype.slice.call(range.getClientRects()) : [];
    return {
      anchor: startAnchor,
      ref: anchorToRef(startAnchor),
      text: text,
      occ: occ,
      rects: rects
    };
  }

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

  function readPending() {
    try {
      var raw = localStorage.getItem(PENDING_KEY);
      if (!raw) return null;
      var obj = JSON.parse(raw);
      return obj && obj.anchor && obj.text ? obj : null;
    } catch (e) {
      return null;
    }
  }

  function writePending(obj) {
    try {
      if (!obj) localStorage.removeItem(PENDING_KEY);
      else localStorage.setItem(PENDING_KEY, JSON.stringify(obj));
    } catch (e) {}
    updatePendingBar();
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

  function buildConnectionIssue(action, conn) {
    var fromRef = anchorToRef(conn.from.anchor);
    var toRef = anchorToRef(conn.to.anchor);
    var title = 'Connection (' + action + '): ' + fromRef + ' ↔ ' + toRef;
    var payload = {
      action: action,
      id: conn.id,
      from: { anchor: conn.from.anchor, text: conn.from.text, occ: conn.from.occ || 0 },
      to: { anchor: conn.to.anchor, text: conn.to.text, occ: conn.to.occ || 0 },
      note: conn.note || '',
      created: conn.created || conn.updated,
      updated: conn.updated
    };
    var lines = [
      '## Phrase connection (' + action + ')',
      '',
      '- **ID:** ' + BT + conn.id + BT,
      '- **From:** ' + fromRef + ' (' + BT + conn.from.anchor + BT + ', occ ' + (conn.from.occ || 0) + ') — “' + conn.from.text + '”',
      '- **To:** ' + toRef + ' (' + BT + conn.to.anchor + BT + ', occ ' + (conn.to.occ || 0) + ') — “' + conn.to.text + '”',
      '- **Note:** ' + (conn.note || '(none)'),
      '',
      FENCE + 'json',
      JSON.stringify(payload, null, 2),
      FENCE
    ];
    var body = lines.join('\n');
    var url = REPO + '/issues/new?title=' + encodeURIComponent(title)
      + '&body=' + encodeURIComponent(body)
      + '&labels=' + encodeURIComponent('connection')
      + '&assignees=' + encodeURIComponent('javert2004');
    return { title: title, body: body, url: url, payload: payload };
  }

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