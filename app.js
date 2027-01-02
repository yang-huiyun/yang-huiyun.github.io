(function () {
  'use strict';

  var CATS = [
    { id: 'drawing', ko: '드로잉', en: 'Drawing' },
    { id: 'sculpture', ko: '조각', en: 'Sculpture' },
    { id: 'installation', ko: '설치', en: 'Installation' },
    { id: 'video', ko: '영상', en: 'Video' }
  ];
  var KINDS = [
    { id: 'note', ko: '작가노트', en: "Artist's Notes" },
    { id: 'text', ko: '서문 · 글', en: 'Texts' },
    { id: 'review', ko: '리뷰', en: 'Reviews' },
    { id: 'press', ko: '보도', en: 'Press' }
  ];

  var D = {};
  var lang = 'ko';
  try { lang = localStorage.getItem('lang') === 'en' ? 'en' : 'ko'; } catch (e) {}
  var app = document.getElementById('app');

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  // images saved by the admin page start with "/"; keep paths relative so the site works anywhere
  function S(p) { return esc(String(p || '').replace(/^\/+/, '')); }
  function T(ko, en) { return lang === 'en' ? en : ko; }
  // English field when EN is on and it is filled; otherwise Korean
  function L(o, k) {
    if (!o) return '';
    if (lang === 'en' && o[k + '_en'] && String(o[k + '_en']).trim()) return o[k + '_en'];
    return o[k] || '';
  }
  function paras(s) {
    return String(s || '').split(/\n\s*\n/).filter(function (p) { return p.trim(); })
      .map(function (p) { return '<p>' + esc(p.trim()) + '</p>'; }).join('');
  }
  function wTitle(o) { var t = L(o, 'title'); return lang === 'en' ? t : '〈' + t + '〉'; }
  function eTitle(o) { var t = esc(L(o, 'title')); return lang === 'en' ? '<i>' + t + '</i>' : '《' + t + '》'; }
  function catName(id) {
    var c = CATS.filter(function (x) { return x.id === id; })[0];
    return c ? T(c.ko, c.en) : id;
  }
  function byYear(list) { return list.slice().sort(function (a, b) { return (b.year || 0) - (a.year || 0); }); }
  function groupYears(list) {
    var out = [], cur = null;
    byYear(list).forEach(function (x) {
      if (!cur || cur.year !== x.year) { cur = { year: x.year, items: [] }; out.push(cur); }
      cur.items.push(x);
    });
    return out;
  }
  function ytEmbed(url) {
    var m = String(url || '').match(/(?:v=|youtu\.be\/|embed\/)([\w-]{6,})/);
    return m ? 'https://www.youtube-nocookie.com/embed/' + m[1] : '';
  }
  function slugNote(n) { return 'note-' + n.year; }
  function exById(id) { return (D.exhibitions || []).filter(function (e) { return e.id === id; })[0]; }

  // captions: drop "installation view" lines everywhere; on a work's own page also drop the line that repeats its title
  var VIEW_LINE = /(전시\s*전경|Installation view)/i;
  function cleanCap(cap, work) {
    var lines = String(cap || '').split('\n').map(function (l) { return l.trim(); })
      .filter(function (l) { return l && !VIEW_LINE.test(l); });
    if (work) {
      var ko = '〈' + work.title + '〉', en = (work.title_en || '').toLowerCase();
      lines = lines.filter(function (l) {
        var b = l.replace(/^[^:：]{0,12}[:：]\s*/, '');
        return !(b.indexOf(ko) === 0 || (en && b.toLowerCase().indexOf(en) === 0));
      });
    }
    return lines.join('\n');
  }
  function figs(images, alt, work) {
    return '<div class="figs">' + (images || []).map(function (im) {
      var cap = cleanCap(L(im, 'caption'), work);
      return '<figure><img loading="lazy" src="' + S(im.src) + '" alt="' + esc(alt) + '" data-cap="' + esc(cap) + '">' +
        (cap ? '<figcaption>' + esc(cap) + '</figcaption>' : '') + '</figure>';
    }).join('') + '</div>';
  }
  function sec(ko, en, extra) {
    return '<div class="sec"><h2>' + T(ko, en) + '</h2>' + (extra || '') + '</div>';
  }

  /* ---------- views ---------- */

  function viewHome() {
    var s = D.site || {};
    return '<section class="home">' + (s.cover ? '<a href="#/y/' + (years()[0] || '') + '"><img src="' + S(s.cover) + '" alt="' + esc(L(s, 'name')) + '"></a>' : '') + '</section>';
  }

  function viewExhibitions() {
    var list = byYear(D.exhibitions || []);
    if (!list.length) return '<p class="empty">' + T('아직 전시가 없습니다.', 'No exhibitions yet.') + '</p>';
    return '<div class="grid">' + list.map(function (e) {
      return '<a class="card" href="#/e/' + esc(e.id) + '"><div class="thumb">' +
        (e.poster ? '<img loading="lazy" src="' + S(e.poster) + '" alt="">' : '') + '</div>' +
        '<div class="meta">' + eTitle(e) + ', ' + esc(e.year) + '<br><span class="m">' + esc(L(e, 'venue')) + '</span></div></a>';
    }).join('') + '</div>';
  }

  // works shown in an exhibition: the order written in the exhibition's 출품작 순서, then the rest by year
  function exWorks(e) {
    var ws = (D.works || []).filter(function (w) { return (w.exhibitions || []).indexOf(e.id) > -1; });
    var order = (e.works_order || []).map(function (x) { return String(x || '').trim(); }).filter(Boolean);
    var rank = function (w) { var i = order.indexOf(w.id); return i < 0 ? 1e6 : i; };
    return ws.slice().sort(function (a, b) { return (rank(a) - rank(b)) || ((b.year || 0) - (a.year || 0)); });
  }
  function workCap(w) {
    return [wTitle(w), w.year, L(w, 'info')].filter(Boolean).join(', ');
  }
  function plain(images) {
    return '<div class="figs">' + (images || []).map(function (im) {
      return '<figure><img loading="lazy" src="' + S(im.src) + '" alt=""></figure>';
    }).join('') + '</div>';
  }

  function viewExhibition(id) {
    var e = exById(id);
    if (!e) return notFound();
    var works = exWorks(e);
    var h = '<article class="split"><div class="side"><div class="side-in">';
    h += '<h1>' + eTitle(e) + '</h1>';
    h += '<p>' + [L(e, 'dates') || e.year, L(e, 'venue'), e.type === 'solo' ? T('개인전', 'Solo exhibition') : ''].filter(Boolean).map(esc).join('<br>') + '</p>';
    var snaps = (e.snapshots || []).filter(function (p) { return p && p.src; });
    var groups = [], byName = {};
    snaps.forEach(function (p) {
      var k = (L(p, 'credit') || '').trim();
      if (!byName[k]) { byName[k] = { name: k, items: [] }; groups.push(byName[k]); }
      byName[k].items.push(p);
    });
    var cr = (e.credits || []).filter(function (c) { return c && (c.name || c.name_en); });
    if (cr.length) {
      h += '<p class="credits">' + cr.map(function (c) {
        return esc(L(c, 'role')) + (L(c, 'role') ? ': ' : '') + esc(L(c, 'name'));
      }).join('<br>') + '</p>';
    }
    var named = groups.map(function (g, gi) { return { g: g, gi: gi }; }).filter(function (x) { return x.g.name; });
    if (named.length) {
      h += '<p class="credits">' + named.map(function (x) {
        return '<button type="button" class="jump" data-post="post-' + x.gi + '">' + esc(T('사진: ', 'Photo: ') + x.g.name) + ' ↓</button>';
      }).join('<br>') + '</p>';
    }
    if (works.length) {
      h += '<div class="exlist"><p class="m">' + T('출품작', 'Works') + '</p>' + works.map(function (w) {
        return '<p><a href="#/w/' + esc(w.id) + '">' + esc(workCap(w)) + '</a></p>';
      }).join('') + '</div>';
    }
    h += '</div></div><div class="main">';
    var ims = (e.images || []).slice();
    if (e.poster && !ims.some(function (i) { return i.src === e.poster; })) ims.unshift({ src: e.poster });
    h += plain(ims);
    // photos taken by others: one swipeable set per photographer, like a post
    groups.forEach(function (g, gi) {
      var n = g.items.length;
      h += '<div class="post" id="post-' + gi + '"><div class="post-track">' + g.items.map(function (p) {
        return '<div class="post-slide"><img src="' + S(p.src) + '" alt="" data-cap="' + esc(g.name ? T('사진: ', 'Photo: ') + g.name : '') + '"></div>';
      }).join('') + '</div>' +
        (n > 1 ? '<button type="button" class="post-nav prev" aria-label="' + T('이전', 'Previous') + '">‹</button><button type="button" class="post-nav next" aria-label="' + T('다음', 'Next') + '">›</button>' : '') +
        '<p class="post-cap">' + (g.name ? esc(T('사진: ', 'Photo: ') + g.name) : '') + (n > 1 ? '<span class="post-count">1 / ' + n + '</span>' : '') + '</p></div>';
    });
    return h + '</div></article>';
  }

  function viewWorks() {
    var list = D.works || [];
    if (!list.length) return '<p class="empty">' + T('아직 작업이 없습니다.', 'No works yet.') + '</p>';
    var h = '<div class="index">';
    groupYears(list).forEach(function (g) {
      h += '<div class="yr">' + esc(g.year) + '</div><ul>';
      g.items.forEach(function (w) {
        var im = w.images && w.images[0] ? w.images[0].src : '';
        var ex = (w.exhibitions || []).map(exById).filter(Boolean).map(function (e) { return eTitle(e); }).join(', ');
        var tag = w.video ? '<span class="tag">' + T('영상', 'Video') + '</span>' : '';
        h += '<li><a href="#/w/' + esc(w.id) + '" data-img="' + S(im) + '"><span class="t">' + esc(wTitle(w)) + tag + '</span>' +
          '<span class="c">' + ex + '</span></a></li>';
      });
      h += '</ul>';
    });
    return h + '</div>';
  }

  function viewWork(id) {
    var w = (D.works || []).filter(function (x) { return x.id === id; })[0];
    if (!w) return notFound();
    var video = w.video && ytEmbed(w.video);
    var ex = (w.exhibitions || []).map(exById).filter(Boolean);
    var inEx = {};
    ex.forEach(function (e) { (e.images || []).forEach(function (i) { inEx[i.src] = e.id; }); if (e.poster) inEx[e.poster] = inEx[e.poster] || e.id; });
    var h = '<article class="split"><div class="side"><div class="side-in">';
    h += '<h1>' + esc(wTitle(w)) + '</h1>';
    h += '<p>' + esc(w.year) + (L(w, 'info') ? '<br>' + esc(L(w, 'info')).replace(/\n/g, '<br>') : '') + '</p>';
    if (L(w, 'text')) h += '<div class="prose">' + paras(L(w, 'text')) + '</div>';
    h += '</div></div><div class="main">';
    if (video) h += '<div class="video"><iframe src="' + video + '" allowfullscreen title="' + esc(L(w, 'title')) + '"></iframe></div>';
    // the work's own photos that are not already part of an exhibition's views
    var own = (w.images || []).filter(function (i) { return !inEx[i.src]; });
    if (own.length) h += plain(own);
    // one view per exhibition it was installed in
    if (ex.length) {
      h += '<div class="installs">' + ex.map(function (e) {
        var pick = (w.images || []).filter(function (i) { return inEx[i.src] === e.id; })[0];
        var src = pick ? pick.src : e.poster;
        return '<a class="inst" href="#/e/' + esc(e.id) + '">' + (src ? '<img loading="lazy" src="' + S(src) + '" alt="">' : '') +
          '<span>' + eTitle(e) + ', ' + esc(e.year) + ' →</span></a>';
      }).join('') + '</div>';
    } else if (!own.length && !video) {
      h += '';
    }
    return h + '</div></article>';
  }

  /* ---------- year pages ---------- */
  var PATTERN = ['l', 'm', 's', 'm'];
  function sizeOf(im, i) {
    var v = String((im && im.size) || '').toLowerCase();
    if (v === 'large' || v === 'l') return 'l';
    if (v === 'medium' || v === 'm') return 'm';
    if (v === 'small' || v === 's') return 's';
    return i === 0 ? 'l' : PATTERN[i % PATTERN.length];
  }
  var PREVIEW = 6;
  var PLUS = '<svg class="plus" viewBox="0 0 24 24" aria-hidden="true"><path class="h" d="M5 12h14"/><path class="v" d="M12 5v14"/></svg>';
  function sized(images, first) {
    var list = (images || []).filter(function (im) { return im && im.src; });
    var n = Math.max(1, parseInt(first, 10) || PREVIEW);
    var fig = function (im) {
      var cap = cleanCap(L(im, 'caption'));
      return '<figure><img loading="lazy" src="' + S(im.src) + '" alt="" data-cap="' + esc(cap) + '">' +
        (cap ? '<figcaption>' + esc(cap) + '</figcaption>' : '') + '</figure>';
    };
    var h = '<div class="flowset">' + list.slice(0, n).map(fig).join('') + '</div>';
    if (list.length > n) {
      h += '<div class="flowset more" hidden>' + list.slice(n).map(fig).join('') + '</div>' +
        '<div class="more-wrap"><button type="button" class="more-toggle" aria-expanded="false" title="' + T('사진 더 보기', 'More photos') + '">' +
        PLUS + '</button></div>';
    }
    return h;
  }
  function years() {
    var ys = {};
    (D.exhibitions || []).forEach(function (e) { if (e.year) ys[e.year] = 1; });
    (D.works || []).forEach(function (w) { if (w.year) ys[w.year] = 1; });
    return Object.keys(ys).map(Number).sort(function (a, b) { return b - a; });
  }
  function exInfo(e, groups) {
    var works = exWorks(e);
    var h = '<p>' + [L(e, 'dates'), L(e, 'venue'), e.type === 'solo' ? T('개인전', 'Solo exhibition') : ''].filter(Boolean).map(esc).join('<br>') + '</p>';
    var cr = (e.credits || []).filter(function (c) { return c && (c.name || c.name_en); });
    if (cr.length) h += '<p>' + cr.map(function (c) { return esc(L(c, 'role')) + (L(c, 'role') ? ': ' : '') + esc(L(c, 'name')); }).join('<br>') + '</p>';
    var named = groups.filter(function (g) { return g.name; });
    if (named.length) h += '<p>' + named.map(function (g) {
      return '<button type="button" class="jump" data-post="' + g.id + '">' + esc(T('사진: ', 'Photo: ') + g.name) + ' ↓</button>';
    }).join('<br>') + '</p>';
    if (works.length) h += '<p><span class="m">' + T('출품작', 'Works') + '</span><br>' + works.map(function (w) {
      return '<a href="#/w/' + esc(w.id) + '">' + esc(workCap(w)) + '</a>';
    }).join('<br>') + '</p>';
    return h;
  }
  function posts(groups) {
    return groups.map(function (g) {
      var n = g.items.length;
      return '<div class="post" id="' + g.id + '"><div class="post-track">' + g.items.map(function (p) {
        return '<div class="post-slide"><img src="' + S(p.src) + '" alt="" data-cap="' + esc(g.name ? T('사진: ', 'Photo: ') + g.name : '') + '"></div>';
      }).join('') + '</div>' +
        (n > 1 ? '<button type="button" class="post-nav prev" aria-label="' + T('이전', 'Previous') + '">‹</button><button type="button" class="post-nav next" aria-label="' + T('다음', 'Next') + '">›</button>' : '') +
        '<p class="post-cap">' + (g.name ? esc(T('사진: ', 'Photo: ') + g.name) : '') + (n > 1 ? '<span class="post-count">1 / ' + n + '</span>' : '') + '</p></div>';
    }).join('');
  }
  function groupSnaps(e) {
    var groups = [], by = {};
    (e.snapshots || []).filter(function (p) { return p && p.src; }).forEach(function (p) {
      var k = (L(p, 'credit') || '').trim();
      if (!by[k]) { by[k] = { name: k, items: [], id: 'post-' + e.id + '-' + groups.length }; groups.push(by[k]); }
      by[k].items.push(p);
    });
    return groups;
  }
  var KEY = '<svg class="key" viewBox="0 0 24 12" aria-hidden="true"><circle cx="5" cy="6" r="3.6"/><path d="M8.6 6H22M17.5 6v3.2M20.5 6v2.4"/></svg>';
  function viewYear(y) {
    y = Number(y);
    var exs = (D.exhibitions || []).filter(function (e) { return Number(e.year) === y; });
    var exIds = {};
    (D.exhibitions || []).forEach(function (e) { exIds[e.id] = 1; });
    var loose = (D.works || []).filter(function (w) {
      return Number(w.year) === y && !(w.exhibitions || []).some(function (id) { return exIds[id]; });
    });
    var h = '<div class="year"><h1 class="year-no">' + esc(y) + '</h1>';
    exs.forEach(function (e) {
      var groups = groupSnaps(e);
      var ims = (e.images || []).slice();
      if (e.poster && !ims.some(function (i) { return i.src === e.poster; })) ims.unshift({ src: e.poster });
      h += '<section class="block" id="ex-' + esc(e.id) + '"><div class="block-head"><h2><button type="button" class="info-toggle" aria-expanded="false" title="' + T('정보 보기', 'Show info') + '">' + eTitle(e) + KEY + '</button></h2></div>' +
        '<div class="block-info" hidden>' + exInfo(e, groups) + '</div>' +
        (ims.length ? sized(ims, e.preview) : '') + (groups.length ? '<div class="posts">' + posts(groups) + '</div>' : '') + '</section>';
    });
    loose.forEach(function (w) {
      var video = w.video && ytEmbed(w.video);
      h += '<section class="block"><div class="block-head"><h2><button type="button" class="info-toggle" aria-expanded="false" title="' + T('정보 보기', 'Show info') + '">' + esc(wTitle(w)) + KEY + '</button></h2></div>' +
        '<div class="block-info" hidden><p><a href="#/w/' + esc(w.id) + '">' + esc(workCap(w)) + '</a></p>' + (L(w, 'text') ? paras(L(w, 'text')) : '') + '</div>' +
        (video ? '<div class="flowset"><div class="video sz-l"><iframe src="' + video + '" allowfullscreen loading="lazy" title="' + esc(L(w, 'title')) + '"></iframe></div></div>' : '') +
        sized(w.images) + '</section>';
    });
    if (!exs.length && !loose.length) h += '<p class="empty">' + T('아직 내용이 없습니다.', 'Nothing here yet.') + '</p>';
    return h + '</div>';
  }

  function viewTexts() {
    var h = '';
    KINDS.forEach(function (k) {
      var items = byYear((D.texts || []).filter(function (t) { return t.kind === k.id; }));
      if (!items.length) return;
      h += '<div class="yr">' + T(k.ko, k.en) + '</div><ul class="tlist">';
      items.forEach(function (t) {
        var src = [t.author, t.source !== '작가노트' ? t.source : '', t.year].filter(Boolean).join(', ');
        var link = (t.kind === 'note' || (!t.url && t.body))
          ? '<a href="#/t/' + esc(slugNote(t)) + '">' + esc(L(t, 'title')) + '</a>'
          : (t.url ? '<a class="ext" href="' + esc(t.url) + '" target="_blank" rel="noopener">' + esc(L(t, 'title')) + '</a>' : esc(L(t, 'title')));
        h += '<li>' + link + '<span class="m">' + esc(src) + '</span></li>';
      });
      h += '</ul>';
    });
    return '<div class="index">' + (h || '<p class="empty">' + T('아직 글이 없습니다.', 'No texts yet.') + '</p>') + '</div>';
  }

  function viewNote(slug) {
    var t = (D.texts || []).filter(function (x) { return slugNote(x) === slug; })[0];
    if (!t) return notFound();
    var h = '<article class="reading">';
    h += '<h1>' + esc(L(t, 'title')) + '</h1><p class="m">' + esc([t.source, t.year].filter(Boolean).join(', ')) + '</p>';
    if (lang === 'en' && !(t.body_en || '').trim()) h += '<p class="m">This text is available in Korean only.</p>';
    return h + '<div class="prose">' + paras(L(t, 'body')) + '</div></article>';
  }

  function viewPhotos() {
    var list = byYear(D.photos || []);
    if (!list.length) return '<p class="empty">' + T('준비 중입니다.', 'Coming soon.') + '</p>';
    return '<div class="photos">' + list.map(function (p) {
      var cap = [L(p, 'title'), p.year].filter(Boolean).join(', ');
      var extra = L(p, 'caption');
      return '<figure><img loading="lazy" src="' + S(p.src) + '" alt="' + esc(L(p, 'title')) + '" data-cap="' + esc(cap) + '">' +
        (cap || extra ? '<figcaption>' + esc(cap) + (extra ? '\n' + esc(extra) : '') + '</figcaption>' : '') + '</figure>';
    }).join('') + '</div>';
  }

  function emails() {
    return String((D.site && D.site.email) || '').split(/[,\s]+/).filter(function (e) { return e.indexOf('@') > 0; });
  }
  function viewAbout() {
    var s = D.site || {};
    var h = '<article class="split"><div class="side"><div class="side-in">';
    h += '<div class="prose">' + paras(L(s, 'bio')) + '</div><p class="m list">';
    emails().forEach(function (e) { h += '<a href="mailto:' + esc(e) + '">' + esc(e) + '</a><br>'; });
    if (s.instagram) h += '<a href="https://www.instagram.com/' + esc(s.instagram) + '" target="_blank" rel="noopener">Instagram @' + esc(s.instagram) + '</a>';
    h += '</p></div></div><div class="main cv">';
    (s.cv || []).forEach(function (sec) {
      h += '<div class="yr">' + esc(L(sec, 'heading')) + '</div><ul>';
      sec.items.forEach(function (it) {
        h += '<li><span class="m">' + esc(it.year) + '</span><span>' + esc(L(it, 'text')) + '</span></li>';
      });
      h += '</ul>';
    });
    return h + '</div></article>';
  }

  function notFound() {
    return '<p class="empty">' + T('페이지를 찾을 수 없습니다.', 'Page not found.') + ' <a href="#/">←</a></p>';
  }

  /* ---------- router ---------- */
  function route() {
    var parts = (location.hash.replace(/^#\/?/, '') || 'home').split('/').map(function (x) {
      try { return decodeURIComponent(x); } catch (err) { return x; }
    });
    var p = parts[0], html, nav = p;
    if (p === 'home') { html = viewHome(); nav = ''; }
    else if (p === 'y') { html = viewYear(parts[1]); nav = 'y' + parts[1]; }
    else if (p === 'exhibitions') html = viewExhibitions();
    else if (p === 'e') { html = viewExhibition(parts[1]); var ee = exById(parts[1]); nav = ee ? 'y' + ee.year : ''; }
    else if (p === 'work') html = viewWorks();
    else if (p === 'w') { html = viewWork(parts[1]); var ww = (D.works || []).filter(function (x) { return x.id === parts[1]; })[0]; nav = ww ? 'y' + ww.year : ''; }
    else if (p === 'texts') html = viewTexts();
    else if (p === 't') { html = viewNote(parts[1]); nav = 'texts'; }
    else if (p === 'photographs') html = viewPhotos();
    else if (p === 'about') html = viewAbout();
    else html = notFound();
    app.innerHTML = html;
    document.body.setAttribute('data-page', p);
    document.querySelectorAll('[data-nav]').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-nav') === nav); });
    var h1 = app.querySelector('h1');
    document.title = (h1 ? h1.textContent + ' — ' : '') + T('양희윤', 'Yang Huiyun');
  }

  function setLang(l) {
    lang = l;
    try { localStorage.setItem('lang', l); } catch (e) {}
    document.documentElement.lang = l;
    document.querySelectorAll('[data-ko]').forEach(function (el) { el.textContent = el.getAttribute('data-' + l); });
    document.querySelectorAll('[data-lang]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-lang') === l); });
    if (D.works) { var y = window.scrollY; route(); window.scrollTo(0, y); }
  }

  /* ---------- hover preview on the works index (mouse only) ---------- */
  var peek = document.getElementById('peek');
  var peekImg = peek.querySelector('img');
  app.addEventListener('mouseover', function (e) {
    var a = e.target.closest('.index a[data-img]');
    if (!a || !a.getAttribute('data-img') || !window.matchMedia('(hover: hover)').matches) return;
    peekImg.src = a.getAttribute('data-img');
    peek.hidden = false;
  });
  app.addEventListener('mouseout', function (e) {
    if (e.target.closest('.index a[data-img]')) peek.hidden = true;
  });
  window.addEventListener('hashchange', function () { peek.hidden = true; });

  /* ---------- swipeable photo sets ---------- */
  app.addEventListener('click', function (e) {
    var b = e.target.closest('.post-nav');
    if (!b) return;
    var t = b.parentNode.querySelector('.post-track');
    t.scrollBy({ left: (b.classList.contains('next') ? 1 : -1) * t.clientWidth, behavior: 'smooth' });
  });
  app.addEventListener('scroll', function (e) {
    var t = e.target;
    if (!t.classList || !t.classList.contains('post-track')) return;
    var c = t.parentNode.querySelector('.post-count');
    if (!c) return;
    var n = t.children.length, i = Math.round(t.scrollLeft / Math.max(1, t.clientWidth)) + 1;
    c.textContent = Math.min(n, Math.max(1, i)) + ' / ' + n;
  }, true);

  // each set takes the shape of its first photo, like a post
  app.addEventListener('load', function (e) {
    var img = e.target;
    if (!img.closest || !img.closest('.post-slide')) return;
    var slide = img.closest('.post-slide');
    if (slide !== slide.parentNode.firstElementChild || !img.naturalWidth) return;
    var r = img.naturalWidth / img.naturalHeight;
    slide.parentNode.style.aspectRatio = Math.max(0.8, Math.min(1.91, r)).toFixed(3);
  }, true);

  app.addEventListener('click', function (e) {
    var j = e.target.closest('.jump');
    if (!j) return;
    var t = document.getElementById(j.getAttribute('data-post'));
    if (t) t.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  app.addEventListener('click', function (e) {
    var b = e.target.closest('.info-toggle');
    if (!b) return;
    var box = b.closest('.block').querySelector('.block-info');
    var open = box.hidden;
    box.hidden = !open;
    b.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  app.addEventListener('click', function (e) {
    var b = e.target.closest('.more-toggle');
    if (!b) return;
    var more = b.parentNode.previousElementSibling;
    var open = more.hidden;
    more.hidden = !open;
    b.setAttribute('aria-expanded', open ? 'true' : 'false');
    b.title = open ? T('사진 접기', 'Fewer photos') : T('사진 더 보기', 'More photos');
    if (!open) b.closest('.block').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  /* ---------- lightbox ---------- */
  var lb = document.getElementById('lightbox');
  app.addEventListener('click', function (e) {
    var img = e.target.closest('.figs img, .photos img, .post-slide img, .flowset img');
    if (!img) return;
    lb.querySelector('img').src = img.src;
    lb.querySelector('p').textContent = img.getAttribute('data-cap') || '';
    lb.hidden = false;
  });
  lb.addEventListener('click', function () { lb.hidden = true; });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') lb.hidden = true; });

  document.querySelectorAll('[data-lang]').forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.getAttribute('data-lang')); });
  });
  window.addEventListener('hashchange', function () { route(); window.scrollTo(0, 0); });

  function get(n) {
    return fetch('data/' + n + '.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : (n === 'site' ? {} : []); });
  }
  Promise.all(['site', 'works', 'exhibitions', 'texts', 'photos'].map(get)).then(function (r) {
    D = { site: r[0] || {}, works: r[1] || [], exhibitions: r[2] || [], texts: r[3] || [], photos: r[4] || [] };
    var ym = document.getElementById('years');
    if (ym) ym.innerHTML = years().map(function (y) { return '<a href="#/y/' + y + '" data-nav="y' + y + '">' + y + '</a>'; }).join('');
    setLang(lang);
  }).catch(function () {
    app.innerHTML = '<p class="empty">데이터를 불러오지 못했습니다.</p>';
  });
})();
