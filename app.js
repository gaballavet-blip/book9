/* Chapter 9 · Gastrointestinal Tract — interactive reader */
(function () {
  var STUDENTS_URL = /\.pages\.dev$/.test(location.hostname) ? "https://gaballavet-site.pages.dev/students" : "https://gaballavet-blip.github.io/site/students.html";
  'use strict';

  var B = window.BOOK;
  var app = document.getElementById('app');
  var barTitle = document.getElementById('bartitle');
  var searchEl = document.getElementById('search');
  var qEl = document.getElementById('search-input');
  var resEl = document.getElementById('results');
  var lb = document.getElementById('lightbox');
  var lbimg = document.getElementById('lbimg');

  /* ------------------------------------------------ helpers */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function topicByNum(n) {
    for (var i = 0; i < B.topics.length; i++) if (B.topics[i].n === n) return B.topics[i];
    return null;
  }
  var NUMW=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'];
  function numword(n) {
    if (n<=20) return NUMW[n];
    var t=Math.floor(n/10), u=n%10, tens=['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
    return tens[t]+(u?'-'+NUMW[u]:'');
  }
  function pad2(n) { return n < 10 ? '0' + n : String(n); }
  function sentence(s) {
    if (!s) return s;
    var t = String(s).trim();
    if (t === t.toUpperCase()) t = t.toLowerCase();
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  /* paragraphs: chain, bullet list, or plain */
  function para(t) {
    var txt = String(t || '').trim();
    if (!txt) return '';
    if (txt.indexOf('\u2192') > -1) {
      var parts = txt.split('\u2192').map(function (s) { return s.trim(); });
      var lead = parts.shift();
      var head = '';
      var m = lead.match(/^([A-Z][^.]{1,48})\.\s*(.*)$/);
      if (m && parts.length > 1) { head = m[1]; lead = m[2]; }
      var items = [];
      if (lead) items.push(lead);
      parts.forEach(function (p) { items.push(p.replace(/^and\s+/, '')); });
      var h = '<div class="chain">';
      if (head) h += '<div class="lead">' + esc(head) + '</div>';
      h += '<ol>' + items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ol></div>';
      return h;
    }
    if (txt.split(' \u00b7 ').length >= 3) {
      var bits = txt.split(' \u00b7 ');
      var first = bits.shift();
      var lm = first.match(/^([A-Z][^.]{1,48})\.\s*(.*)$/);
      var leadTxt = first, headTxt = '';
      if (lm) { headTxt = lm[1]; leadTxt = lm[2]; }
      var out = '';
      if (headTxt) out += '<p><b>' + esc(headTxt) + '.</b> ' + esc(leadTxt) + '</p>';
      else out += '<p>' + esc(leadTxt) + '</p>';
      out += '<ul class="plain">' + bits.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul>';
      return out;
    }
    return '<p>' + esc(txt) + '</p>';
  }

  function table(rows, caption) {
    if (!rows || rows.length < 2) return '';
    var head = rows[0], body = rows.slice(1);
    var cap = caption ? '<div class="table-cap">Table \u00b7 ' + esc(caption) + '</div>' : '';
    if (head.length <= 2) {
      var t = '<table class="t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>';
      body.forEach(function (r) {
        t += '<tr>' + head.map(function (_, i) { return '<td>' + esc(r[i] || '') + '</td>'; }).join('') + '</tr>';
      });
      return '<div class="tablewrap two">' + cap + t + '</tbody></table></div>';
    }
    var s = '<div class="tablewrap">' + cap + '<div class="tstack">';
    body.forEach(function (r) {
      s += '<div class="row"><div class="rk">' + esc(r[0] || '') + '</div><dl>';
      for (var i = 1; i < head.length; i++) {
        if (!r[i]) continue;
        s += '<dt>' + esc(head[i]) + '</dt><dd>' + esc(r[i]) + '</dd>';
      }
      s += '</dl></div>';
    });
    return s + '</div></div>';
  }

  function callout(c) {
    var cls = /keep|one line/i.test(c.head || '') ? 'callout keep' : 'callout';
    return '<aside class="' + cls + '">' +
      (c.head ? '<span class="ch">' + esc(c.head) + '</span>' : '') +
      esc(c.text) + '</aside>';
  }

  function imgTag(src, alt) {
    return '<img src="img/' + esc(src) + '" alt="' + esc(alt) + '" loading="lazy" decoding="async" data-zoom="' + esc(src) + '">';
  }

  /* ------------------------------------------------ blocks */
  function blockPlate(b, t) {
    var h = '<section class="block" id="' + b.id + '">';
    h += '<div class="eyebrow">' + esc(b.src || 'Plate') + '<span class="dash"></span></div>';
    if (b.label) h += '<h2 class="sec">' + esc(b.label) + '</h2>';
    if (b.img) h += '<figure class="drawing">' + imgTag(b.img, b.label || t.title) + '<figcaption>Tap the plate to enlarge</figcaption></figure>';
    if (b.legend && b.legend.length) {
      h += '<ol class="legend">' + b.legend.map(function (l) {
        return '<li><span class="n">' + l.n + '</span><div><b>' + esc(l.head) + '</b><span>' + esc(l.text) + '</span></div></li>';
      }).join('') + '</ol>';
    }
    (b.paras || []).forEach(function (p) { h += para(p); });
    (b.tables || []).forEach(function (tb) { h += table(tb.rows, tb.caption); });
    (b.calls || []).forEach(function (c) { h += callout(c); });
    return h + '</section>';
  }

  function blockDrawing(b, t) {
    var h = '<section class="block" id="' + b.id + '">';
    h += '<div class="eyebrow">Plate<span class="dash"></span></div>';
    if (b.caption) h += '<h2 class="sec">' + esc(b.caption) + '</h2>';
    if (b.img) h += '<figure class="drawing">' + imgTag(b.img, b.caption || t.title) + '<figcaption>Tap the plate to enlarge</figcaption></figure>';
    return h + '</section>';
  }

  function blockFigures(b, t) {
    var h = '<section class="block" id="' + b.id + '">';
    h += '<div class="eyebrow">The figures<span class="dash"></span></div>';
    h += '<h2 class="sec">The slide, the gross, and the sequence</h2>';
    b.figs.forEach(function (f) {
      h += '<div class="figcard">';
      h += '<div class="fh"><span class="n">' + f.n + '</span><b>' + esc(f.title) + '</b>' + (f.tag ? '<i>' + esc(f.tag) + '</i>' : '') + '</div>';
      h += imgTag(f.img, f.title);
      if (f.legend && f.legend.length) {
        h += '<ol class="legend">' + f.legend.map(function (l) {
          return '<li><span class="n">' + l.n + '</span><div><span>' + esc(l.text) + '</span></div></li>';
        }).join('') + '</ol>';
      }
      h += '</div>';
    });
    if (b.foot) h += callout({ head: '', text: b.foot });
    return h + '</section>';
  }

  function blockText(b, t) {
    var h = '<section class="block" id="' + b.id + '">';
    h += '<div class="eyebrow">Notes<span class="dash"></span></div>';
    if (b.title) h += '<h2 class="sec">' + esc(b.title) + '</h2>';
    b.sections.forEach(function (s) {
      h += '<h3 class="sub"><span class="n">' + s.num + '</span>' + esc(s.head) + '</h3>';
      (s.figs || []).forEach(function (f) {
        h += '<figure class="drawing">' + imgTag(f.img, s.head) + '</figure>';
        if (f.items && f.items.length) {
          h += '<ol class="legend">' + f.items.map(function (i) {
            return '<li><span class="n">' + i.n + '</span><div><span>' + esc(i.text) + '</span></div></li>';
          }).join('') + '</ol>';
        }
      });
      (s.paras || []).forEach(function (p) { h += para(p); });
      (s.tables || []).forEach(function (tb) { h += table(tb.rows, tb.caption); });
      (s.calls || []).forEach(function (c) { h += callout(c); });
    });
    return h + '</section>';
  }

  function blockWorksheet(b, t) {
    var key = 'ws-' + t.n;
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem(key) || '{}'); } catch (e) { saved = {}; }
    var h = '<section class="block" id="' + b.id + '">';
    h += '<div class="eyebrow">Write it out<span class="dash"></span></div>';
    if (b.title) h += '<h2 class="sec">' + esc(b.title) + '</h2>';
    h += '<div class="ws">';
    if (b.instruct) h += '<div class="instruct">' + esc(b.instruct) + '</div>';
    h += '<table><thead><tr><th>#</th><th>The feature</th><th>Which phase</th></tr></thead><tbody>';
    for (var i = 1; i <= 5; i++) {
      h += '<tr><td class="n">' + i + '</td>' +
        '<td><input data-ws="f' + i + '" value="' + esc(saved['f' + i] || '') + '" placeholder="the feature"></td>' +
        '<td><input data-ws="p' + i + '" value="' + esc(saved['p' + i] || '') + '" placeholder="phase"></td></tr>';
    }
    h += '</tbody></table>';
    h += '<div class="drawbox"><label>Your drawing</label><textarea data-ws="draw" placeholder="Draw it on paper, then note here what you drew and what you marked.">' + esc(saved['draw'] || '') + '</textarea></div>';
    if (b.ask && b.ask.length) {
      h += '<div class="ask">Ask yourself:</div><ol>' + b.ask.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ol>';
    }
    h += '</div></section>';
    return h;
  }

  function blockQuestions(b, t) {
    var ans = t.answers || {};
    var h = '<section class="block" id="' + b.id + '">';
    h += '<div class="eyebrow">Questions<span class="dash"></span></div>';
    h += '<h2 class="sec">' + esc(b.title || 'Questions') + '</h2>';
    if (b.intro) h += '<p>' + esc(b.intro) + '</p>';
    b.mcq.forEach(function (q, qi) {
      var qid = 'Q' + (qi + 1);
      var a = ans[qid] || null;
      var letter = a ? (a.answer.match(/^([A-D])/) || [])[1] : null;
      h += '<div class="qcard" data-qid="' + qid + '">';
      h += '<div class="qk">Question ' + (qi + 1) + '</div>';
      h += '<p class="stem">' + esc(q.stem) + '</p>';
      h += '<div class="opts">' + q.opts.map(function (o) {
        return '<button class="opt" data-k="' + o.k + '"><span class="k">' + o.k + '</span><span>' + esc(o.text) + '</span></button>';
      }).join('') + '</div>';
      h += '<button class="reveal">Show answer</button>';
      if (a) {
        h += '<div class="ans" hidden><span class="ah">Answer</span><b>' + esc(a.answer) + '</b><br>' + esc(a.why) + '</div>';
      }
      h += '</div>';
    });
    if (b.case) {
      h += '<div class="case">';
      h += '<div class="eyebrow">One case</div>';
      h += '<p class="stem">' + esc(b.case.stem) + '</p>';
      b.case.qs.forEach(function (cq) {
        var a = ans[cq.k] || null;
        h += '<div class="cq" data-qid="' + cq.k + '">';
        h += '<p><span class="ck">' + cq.k + '</span>' + esc(cq.text) + '</p>';
        h += '<button class="reveal">Show answer</button>';
        if (a) h += '<div class="ans" hidden><span class="ah">Answer</span><b>' + esc(a.answer) + '</b><br>' + esc(a.why) + '</div>';
        h += '</div>';
      });
      h += '</div>';
    }
    return h + '</section>';
  }

  function blockMap(b, t) {
    var h = '<section class="block" id="' + b.id + '">';
    h += '<div class="eyebrow">The map<span class="dash"></span></div>';
    h += '<h2 class="sec">' + esc(t.title) + ', end to end</h2>';
    h += '<div class="axes">' + b.axes.map(function (a) {
      return '<div class="axis"><div class="ah"><span class="n">' + a.n + '</span><b>' + esc(a.title) + '</b></div>' +
        '<ul>' + a.items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul></div>';
    }).join('') + '</div>';
    if (b.foot) h += '<div style="height:14px"></div>' + callout({ head: 'One line to keep', text: b.foot });
    return h + '</section>';
  }

  /* ------------------------------------------------ pages */
  function home() {
    var h = '<div class="hero">';
    h += '<span class="kicker">Pathology with Sketches</span>';
    h += '<h1>' + esc(B.title.split(' ').slice(0,-1).join(' ') || B.title) + '<br>' + esc(B.title.split(' ').slice(-1)[0]) + '</h1>';
    h += '<p>Chapter ' + B.chapter + ' \u00b7 ' + numword(B.topics.length) + ' topics, with the plates, the figures, the notes and the questions.</p>';
    h += '</div>';
    h += '<button class="searchbox" id="homeSearch"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 16l4.5 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>Search the chapter</span></button>';
    B.groups.forEach(function (g) {
      h += '<div class="group"><h2>' + esc(g.label) + '</h2><div class="topics">';
      g.topics.forEach(function (n) {
        var t = topicByNum(n);
        if (!t) return;
        h += '<a class="topic" href="#/t/' + t.n + '"><span class="num">' + t.n + '</span>' +
          '<span class="tt"><b>' + esc(t.title) + '</b>' +
          (t.asked ? '<span>' + esc(sentence(t.asked)) + '</span>' : '') + '</span>' +
          '<span class="chev"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span></a>';
      });
      h += '</div></div>';
    });
    h += '<div class="maprow"><a class="pill" href="#/map">The chapter map</a><a class="pill ghost" href="#/t/1">Start at topic 1</a></div>';
    h += '<footer class="foot"><span>Chapter ' + B.chapter + ' \u00b7 ' + esc(B.title) + '</span><span>Pathology with Sketches</span></footer>';
    return h;
  }

  function topicPage(n, anchor) {
    var t = topicByNum(n);
    if (!t) return home();
    var h = '<div class="thead">';
    h += '<span class="kicker">Topic ' + t.n + ' of ' + B.topics.length + '</span>';
    h += '<h1>' + esc(t.title) + '</h1>';
    if (t.asked) h += '<span class="asked"><b>Asked as</b> \u00b7 ' + esc(t.asked) + '</span>';
    h += '</div>';
    // jump bar
    var jumps = [], np = 0, nf = 0, nt = 0;
    t.blocks.forEach(function (b) {
      if (b.type === 'plate' || b.type === 'drawing') { np++; jumps.push([b.id, 'Plate ' + np]); }
      else if (b.type === 'figures') { nf++; jumps.push([b.id, nf > 1 ? 'Figures ' + nf : 'Figures']); }
      else if (b.type === 'text') { nt++; jumps.push([b.id, nt > 1 ? 'Notes ' + nt : 'Notes']); }
      else if (b.type === 'worksheet') jumps.push([b.id, 'Write it out']);
      else if (b.type === 'questions') jumps.push([b.id, 'Questions']);
      else if (b.type === 'map') jumps.push([b.id, 'Map']);
    });
    if (jumps.length) {
      h += '<nav class="jump">' + jumps.map(function (j) {
        return '<a href="#/t/' + t.n + '/' + j[0] + '">' + j[1] + '</a>';
      }).join('') + '</nav>';
    }
    t.blocks.forEach(function (b) {
      if (b.type === 'plate') h += blockPlate(b, t);
      else if (b.type === 'drawing') h += blockDrawing(b, t);
      else if (b.type === 'figures') h += blockFigures(b, t);
      else if (b.type === 'text') h += blockText(b, t);
      else if (b.type === 'worksheet') h += blockWorksheet(b, t);
      else if (b.type === 'questions') h += blockQuestions(b, t);
      else if (b.type === 'map') h += blockMap(b, t);
    });
    var idx = B.topics.map(function (x) { return x.n; }).indexOf(t.n);
    var prev = B.topics[idx - 1], next = B.topics[idx + 1];
    h += '<footer class="foot">';
    h += prev ? '<a href="#/t/' + prev.n + '">\u2190 ' + prev.n + ' \u00b7 ' + esc(prev.title) + '</a>' : '<span></span>';
    h += next ? '<a href="#/t/' + next.n + '" style="text-align:right">' + next.n + ' \u00b7 ' + esc(next.title) + ' \u2192</a>' : '<span></span>';
    h += '</footer>';
    return h;
  }

  function axisIndex() {
    // chapter map = the chapter's own axes (B.groups), each with its topics
    return B.groups.map(function (g) { return { label: g.label, topics: g.topics }; });
  }

  function mapPage(axis) {
    var groups = axisIndex();
    var keys = groups.map(function (g) { return g.label; });
    var chosen = axis && keys.indexOf(axis) >= 0 ? axis : keys[0];
    var g = groups[keys.indexOf(chosen)];
    var h = '<div class="thead"><span class="kicker">Chapter map</span><h1>Jump by axis</h1>';
    h += '<span class="asked"><b>How to read it</b> \u00b7 the chapter has six axes. Pick one to see every topic under it, and tap a topic to open its own map.</span></div>';
    h += '<div class="chips">' + keys.map(function (k) {
      return '<a class="' + (k === chosen ? 'on' : '') + '" href="#/map/' + encodeURIComponent(k) + '">' + esc(k) + '</a>';
    }).join('') + '</div>';
    h += '<div class="axisgroup"><div class="tg"><span style="font-family:Barlow Semi Condensed,sans-serif;font-size:19px;letter-spacing:.08em;text-transform:uppercase;color:var(--teal)">' + esc(chosen) + '</span><span>' + g.topics.length + ' topics</span></div></div>';
    g.topics.forEach(function (n) {
      var t = topicByNum(n);
      if (!t) return;
      var mb = null;
      t.blocks.forEach(function (b) { if (b.type === 'map') mb = b; });
      h += '<div class="axisgroup"><div class="tg"><a href="#/t/' + t.n + '/map">' + t.n + ' \u00b7 ' + esc(t.title) + '</a></div>';
      if (mb) h += '<ul>' + mb.axes.map(function (a) { return '<li><a href="#/t/' + t.n + '/map">' + esc(a.title) + '</a></li>'; }).join('') + '</ul>';
      h += '</div>';
    });
    h += '<footer class="foot"><a href="#/">All ' + B.topics.length + ' topics</a><span>Chapter ' + B.chapter + ' \u00b7 ' + esc(B.title) + '</span></footer>';
    return h;
  }

  /* ------------------------------------------------ search index */
  var index = null;
  function buildIndex() {
    if (index) return index;
    index = [];
    B.topics.forEach(function (t) {
      function add(a, kind, text) {
        if (!text) return;
        index.push({ n: t.n, a: a, k: kind, x: String(text), title: t.title });
      }
      add('', 'Topic', t.title);
      t.blocks.forEach(function (b) {
        if (b.type === 'plate') {
          add(b.id, 'Plate', b.label);
          (b.legend || []).forEach(function (l) { add(b.id, 'Plate', l.head + ' ' + l.text); });
          (b.paras || []).forEach(function (p) { add(b.id, 'Plate', p); });
          (b.tables || []).forEach(function (tb) { tb.rows.forEach(function (r) { add(b.id, 'Table', r.join(' \u00b7 ')); }); });
          (b.calls || []).forEach(function (c) { add(b.id, 'Note', c.text); });
        } else if (b.type === 'figures') {
          b.figs.forEach(function (f) {
            add(b.id, 'Figure', f.title);
            (f.legend || []).forEach(function (l) { add(b.id, 'Figure', l.text); });
          });
        } else if (b.type === 'text') {
          b.sections.forEach(function (s) {
            add(b.id, 'Notes', s.head);
            (s.paras || []).forEach(function (p) { add(b.id, 'Notes', p); });
            (s.tables || []).forEach(function (tb) { tb.rows.forEach(function (r) { add(b.id, 'Table', r.join(' \u00b7 ')); }); });
            (s.calls || []).forEach(function (c) { add(b.id, 'Note', c.text); });
          });
        } else if (b.type === 'questions') {
          b.mcq.forEach(function (q) {
            add(b.id, 'Question', q.stem);
            q.opts.forEach(function (o) { add(b.id, 'Question', o.text); });
          });
          if (b.case) {
            add(b.id, 'Question', b.case.stem);
            b.case.qs.forEach(function (q) { add(b.id, 'Question', q.text); });
          }
        } else if (b.type === 'map') {
          b.axes.forEach(function (a) {
            add(b.id, 'Map', a.title);
            a.items.forEach(function (i) { add(b.id, 'Map', i); });
          });
        } else if (b.type === 'worksheet') {
          (b.ask || []).forEach(function (a) { add(b.id, 'Worksheet', a); });
        }
      });
    });
    return index;
  }

  function doSearch(q) {
    var term = q.trim().toLowerCase();
    if (term.length < 2) { resEl.innerHTML = '<div class="empty">Type at least two letters.</div>'; return; }
    var idx = buildIndex();
    var hits = [];
    for (var i = 0; i < idx.length; i++) {
      var e = idx[i];
      var pos = e.x.toLowerCase().indexOf(term);
      if (pos < 0) continue;
      hits.push({ e: e, pos: pos });
      if (hits.length > 400) break;
    }
    if (!hits.length) { resEl.innerHTML = '<div class="empty">Nothing in chapter 8 matches \u201c' + esc(q) + '\u201d.</div>'; return; }
    var html = '', last = null, count = 0;
    hits.forEach(function (h) {
      var e = h.e;
      if (count++ > 80) return;
      var start = Math.max(0, h.pos - 40);
      var snippet = (start > 0 ? '\u2026' : '') + e.x.slice(start, h.pos) +
        '<mark>' + esc(e.x.substr(h.pos, term.length)) + '</mark>' + esc(e.x.slice(h.pos + term.length, h.pos + term.length + 90)) + '\u2026';
      html += '<a class="res" href="#/t/' + e.n + (e.a ? '/' + e.a : '') + '">' +
        '<div class="rt">' + e.n + ' \u00b7 ' + esc(e.title) + ' \u00b7 ' + esc(e.k) + '</div>' +
        '<div class="rx">' + snippet + '</div></a>';
    });
    resEl.innerHTML = html;
  }

  /* ------------------------------------------------ motion */
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function setApp(html) {
    if (reduceMotion) { app.innerHTML = html; return; }
    if (document.startViewTransition) {
      document.startViewTransition(function () { app.innerHTML = html; });
      return;
    }
    app.innerHTML = html;
    app.classList.remove('app-in');
    void app.offsetWidth;
    app.classList.add('app-in');
  }

  /* ------------------------------------------------ router */
  function route() {
    var hash = location.hash.replace(/^#/, '');
    var parts = hash.split('/').filter(function (x) { return x !== ''; });
    document.body.classList.remove('sub');
    if (parts[0] === 't' && parts[1]) {
      var n = parseInt(parts[1], 10);
      setApp(topicPage(n, parts[2]));
      document.body.classList.add('sub');
      var t = topicByNum(n);
      barTitle.innerHTML = '<span class="bar-kicker">Topic ' + n + '</span><span class="bar-name">' + esc(t ? t.title : '') + '</span>';
      document.title = (t ? t.title : 'Topic ' + n) + ' \u2014 Chapter ' + B.chapter;
      window.scrollTo(0, 0);
      if (parts[2]) {
        var el = document.getElementById(parts[2]);
        if (el) setTimeout(function () { el.scrollIntoView({ block: 'start' }); }, 30);
      }
    } else if (parts[0] === 'map') {
      var axis = parts[1] ? decodeURIComponent(parts[1]) : '';
      setApp(mapPage(axis));
      document.body.classList.add('sub');
      barTitle.innerHTML = '<span class="bar-kicker">Chapter ' + B.chapter + '</span><span class="bar-name">The chapter map</span>';
      document.title = 'The chapter map \u2014 Chapter ' + B.chapter;
      window.scrollTo(0, 0);
    } else {
      setApp(home());
      barTitle.innerHTML = '<span class="bar-kicker">Chapter ' + B.chapter + '</span><span class="bar-name">' + esc(B.title) + '</span>';
      document.title = 'Chapter ' + B.chapter + ' \u00b7 ' + B.title + ' \u2014 Pathology with Sketches';
      window.scrollTo(0, 0);
    }

    var bk = document.getElementById("back");
    if (bk) bk.setAttribute("href", (parts[0] === "t" || parts[0] === "map") ? "#/" : STUDENTS_URL);
  }

  /* ------------------------------------------------ events */
  document.addEventListener('click', function (ev) {
    var t = ev.target;

    var zoom = t.closest && t.closest('img[data-zoom]');
    if (zoom) {
      lbimg.src = 'img/' + zoom.getAttribute('data-zoom');
      lb.hidden = false;
      return;
    }
    if (t === lb) { lb.hidden = true; return; }

    var opt = t.closest && t.closest('.opt');
    if (opt) {
      var card = opt.closest('.qcard');
      card.querySelectorAll('.opt').forEach(function (o) { o.classList.remove('sel'); });
      opt.classList.add('sel');
      return;
    }

    var rev = t.closest && t.closest('.reveal');
    if (rev) {
      var box = rev.parentNode;
      var ans = box.querySelector('.ans');
      if (!ans) return;
      ans.hidden = false;
      var card2 = rev.closest('.qcard');
      var qid = box.getAttribute('data-qid');
      var topicN = (location.hash.match(/#\/t\/(\d+)/) || [])[1];
      var tp = topicN ? topicByNum(parseInt(topicN, 10)) : null;
      if (card2 && tp && tp.answers && tp.answers[qid]) {
        var a = tp.answers[qid].answer;
        var letter = (a.match(/^([A-D])/) || [])[1];
        card2.querySelectorAll('.opt').forEach(function (o) {
          if (o.getAttribute('data-k') === letter) o.classList.add('right');
          else if (o.classList.contains('sel')) o.classList.add('wrong');
        });
      }
      rev.style.display = 'none';
      return;
    }

    var hs = t.closest && t.closest('#homeSearch');
    if (hs) { openSearch(); return; }
  });

  document.addEventListener('input', function (ev) {
    var i = ev.target;
    if (i.matches && i.matches('[data-ws]')) {
      var sec = i.closest('section.block');
      var topicN = (location.hash.match(/#\/t\/(\d+)/) || [])[1];
      if (!topicN) return;
      var key = 'ws-' + topicN;
      var saved = {};
      try { saved = JSON.parse(localStorage.getItem(key) || '{}'); } catch (e) { saved = {}; }
      saved[i.getAttribute('data-ws')] = i.value;
      try { localStorage.setItem(key, JSON.stringify(saved)); } catch (e) {}
    }
    if (i === qEl) doSearch(i.value);
  });

  function openSearch() {
    searchEl.hidden = false;
    qEl.value = '';
    resEl.innerHTML = '<div class="empty">Search a word, a sign, a disease, an exam trap.</div>';
    setTimeout(function () { qEl.focus(); }, 50);
  }
  document.getElementById('searchbtn').addEventListener('click', openSearch);
  document.getElementById('closeSearch').addEventListener('click', function () { searchEl.hidden = true; });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { searchEl.hidden = true; lb.hidden = true; } });
  searchEl.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.res');
    if (a) searchEl.hidden = true;
  });


  /* ------------------------------------------------ zoom and pan in the lightbox */
  (function () {
    var scale = 1, tx = 0, ty = 0, startDist = 0, startScale = 1, startX = 0, startY = 0, panning = false;
    function apply() {
      lbimg.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + scale + ')';
      lbimg.style.cursor = scale > 1 ? 'grab' : 'zoom-in';
    }
    function reset() { scale = 1; tx = 0; ty = 0; apply(); }
    function clampPan() {
      var r = lbimg.getBoundingClientRect();
      var maxX = Math.max(0, (r.width - lb.clientWidth) / 2);
      var maxY = Math.max(0, (r.height - lb.clientHeight) / 2);
      tx = Math.min(maxX, Math.max(-maxX, tx));
      ty = Math.min(maxY, Math.max(-maxY, ty));
    }
    function dist(t) { return Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY); }
    lb.addEventListener('touchstart', function (e) {
      if (e.touches.length === 2) { startDist = dist(e.touches); startScale = scale; e.preventDefault(); }
      else if (e.touches.length === 1 && scale > 1) {
        panning = true; startX = e.touches[0].clientX - tx; startY = e.touches[0].clientY - ty; e.preventDefault();
      }
    }, { passive: false });
    lb.addEventListener('touchmove', function (e) {
      if (e.touches.length === 2 && startDist) {
        scale = Math.min(5, Math.max(1, startScale * dist(e.touches) / startDist));
        apply(); e.preventDefault();
      } else if (panning && e.touches.length === 1) {
        tx = e.touches[0].clientX - startX; ty = e.touches[0].clientY - startY;
        clampPan(); apply(); e.preventDefault();
      }
    }, { passive: false });
    lb.addEventListener('touchend', function (e) {
      if (e.touches.length === 0) { panning = false; startDist = 0; if (scale < 1.05) reset(); }
    });
    lb.addEventListener('wheel', function (e) {
      if (!lb.hidden) { e.preventDefault(); scale = Math.min(5, Math.max(1, scale * (e.deltaY < 0 ? 1.12 : 0.89))); if (scale < 1.05) reset(); else { clampPan(); apply(); } }
    }, { passive: false });
    lb.addEventListener('dblclick', function (e) {
      if (e.target !== lbimg) return;
      if (scale > 1) reset(); else { scale = 2.2; apply(); }
    });
    var lastTap = 0;
    lbimg.addEventListener('touchend', function () {
      var now = Date.now();
      if (now - lastTap < 300) { if (scale > 1) reset(); else scale = 2.2, apply(); }
      lastTap = now;
    });
    var _open = null;
    document.addEventListener('click', function (ev) {
      var z = ev.target.closest && ev.target.closest('img[data-zoom]');
      if (z) { reset(); }
    }, true);
  })();

  window.addEventListener('hashchange', route);
  route();
})();
