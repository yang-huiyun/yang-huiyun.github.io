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

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  // pick English field when EN is on and it is filled; otherwise Korean
  function L(o, k) {
    if (!o) return '';
    if (lang === 'en' && o[k + '_en'] && String(o[k + '_en']).trim()) return o[k + '_en'];
    return o[k] || '';
  }
  // images saved by the admin page start with "/"; keep paths relative so the site works anywhere
  function S(p) { return esc(String(p || '').replace(/^\/+/, '')); }
  function T(ko, en) { return lang === 'en' ? en : ko; }
  function paras(s) {
    return String(s || '').split(/\n\s*\n/).filter(function (p) { return p.trim(); })
      .map(function (p) { return '<p>' + esc(p.trim()) + '</p>'; }).join('');
  }
  function title(o) {
    var t = L(o, 'title');
    return lang === 'en' ? t : '〈' + t + '〉';
  }
  function exTitle(o) {
    var t = L(o, 'title');
    return lang === 'en' ? '<i>' + esc(t) + '</i>' : '《' + esc(t) + '》';
  }
  function catName(id) {
    var c = CATS.filter(function (x) { return x.id === id; })[0];
    return c ? T(c.ko, c.en) : id;
  }
  function sec(ko, en, extra) {
    return '<div class="sec"><h2>' + T(ko, en) + '</h2>' + (extra || '') + '</div>';
  }
  function slugNote(n) { return 'note-' + n.year; }
  function ytEmbed(url) {
    var m = String(url || '').match(/(?:v=|youtu\.be\/|embed\/)([\w-]{6,})/);
    return m ? 'https://www.youtube-nocookie.com/embed/' + m[1] : '';
  }
  function byYear(list) {
    return list.slice().sort(function (a, b) { return (b.year || 0) - (a.year || 0); });
  }
  function groupYears(list) {
    var out = [], cur = null;
    byYear(list).forEach(function (x) {
      if (!cur || cur.year !== x.year) { cur = { year: x.year, items: [] }; out.push(cur); }
      cur.items.push(x);
    });
    return out;
  }
  function figs(images, alt) {
    return '<div class="figs">' + (images || []).map(function (im) {
      var cap = L(im, 'caption');
      return '<figure class="fig"><img loading="lazy" src="' + S(im.src) + '" alt="' + esc(alt) +
        '" data-cap="' + esc(cap) + '">' + (cap ? '<figcaption>' + esc(cap) + '</figcaption>' : '') + '</figure>';
    }).join('') + '</div>';
  }
  function card(href, img, line1, line2, cls) {
    return '<a class="card ' + (cls || '') + '" href="' + href + '"><div class="thumb">' +
      (img ? '<img loading="lazy" src="' + S(img) + '" alt="">' : '') + '</div>' +
      '<div class="meta">' + line1 + (line2 ? '<br><span class="y">' + line2 + '</span>' : '') + '</div></a>';
  }

  /* ---------- views ---------- */

  function viewWorks(cat, mode) {
    var list = byYear(D.works.filter(function (w) { return !cat || (w.categories || []).indexOf(cat) > -1; }));
    var base = '#/work' + (cat ? '/' + cat : '');
    var h = '<div class="filters">';
    h += '<a href="#/work' + (mode === 'flow' ? '/all/flow' : '') + '" class="' + (!cat ? 'on' : '') + '">' + T('전체', 'All') + '</a>';
    CATS.forEach(function (c) {
      h += '<a href="#/work/' + c.id + (mode === 'flow' ? '/flow' : '') + '" class="' + (cat === c.id ? 'on' : '') + '">' + T(c.ko, c.en) + '</a>';
    });
    var b = cat ? base : '#/work/all';
    h += '<span class="bar">|</span>';
    h += '<a href="' + (cat ? base : '#/work') + '" class="' + (mode !== 'flow' ? 'on' : '') + '">' + T('목록', 'Index') + '</a>';
    h += '<a href="' + b + '/flow" class="' + (mode === 'flow' ? 'on' : '') + '">' + T('이어 보기', 'Scroll') + '</a>';
    h += '</div>';
    h = sec('작업', 'Work', h);

    if (!list.length) return h + '<p class="empty">' + T('아직 작업이 없습니다.', 'No works yet.') + '</p>';

    if (mode === 'flow') {
      h += '<div class="flow">' + list.map(function (w) {
        var ims = w.images || [];
        var video = w.video && ytEmbed(w.video);
        return '<section class="flow-work"><h3><a href="#/w/' + esc(w.id) + '">' + esc(title(w)) + '</a><span class="y">' + esc(w.year) + '</span></h3>' +
          (video ? '<div class="video"><iframe src="' + video + '" allowfullscreen loading="lazy" title="' + esc(L(w, 'title')) + '"></iframe></div>' : '') +
          figs(video ? ims.slice(0, 1) : ims, L(w, 'title')) + '</section>';
      }).join('') + '</div>';
      return h;
    }
    h += '<div class="grid">' + list.map(function (w) {
      var im = w.images && w.images[0] ? w.images[0].src : '';
      return card('#/w/' + w.id, im, esc(title(w)), esc(w.year));
    }).join('') + '</div>';
    return h;
  }

  function viewWork(id) {
    var w = D.works.filter(function (x) { return x.id === id; })[0];
    if (!w) return notFound();
    var video = w.video && ytEmbed(w.video);
    var cats = (w.categories || []).map(function (c) {
      return '<a href="#/work/' + esc(c) + '">' + esc(catName(c)) + '</a>';
    }).join(', ');
    var h = '<article class="detail">';
    h += '<a class="back" href="javascript:history.back()">← ' + T('뒤로', 'Back') + '</a>';
    h += '<h1>' + esc(title(w)) + ', ' + esc(w.year) + '</h1>';
    h += '<p class="info">' + esc(L(w, 'info')) + '</p>';
    h += '<p class="sub">' + cats + '</p>';
    if (L(w, 'text')) h += '<div class="prose">' + paras(L(w, 'text')) + '</div>';
    if (video) h += '<div class="video"><iframe src="' + video + '" allowfullscreen title="' + esc(L(w, 'title')) + '"></iframe></div>';
    h += figs(w.images, L(w, 'title'));
    var ex = (w.exhibitions || []).map(function (eid) { return D.exhibitions.filter(function (e) { return e.id === eid; })[0]; }).filter(Boolean);
    if (ex.length) {
      h += '<div class="related">' + T('전시', 'Exhibited in') + ' — ' + ex.map(function (e) {
        return '<a href="#/e/' + esc(e.id) + '">' + exTitle(e) + '</a> (' + esc(e.year) + ')';
      }).join(', ') + '</div>';
    }
    return h + '</article>';
  }

  function viewExhibitions() {
    var h = '';
    groupYears(D.exhibitions).forEach(function (g, i) {
      h += '<div class="year-head' + (i ? '' : ' first') + '">' + esc(g.year) + '</div><div class="grid poster">';
      h += g.items.map(function (e) {
        var kind = e.type === 'solo' ? T('개인전', 'Solo') : T('단체전', 'Group');
        return card('#/e/' + e.id, e.poster, exTitle(e), esc(L(e, 'venue')) + ' · ' + kind);
      }).join('');
      h += '</div>';
    });
    return sec('전시', 'Exhibitions') + (h || '<p class="empty">' + T('아직 전시가 없습니다.', 'No exhibitions yet.') + '</p>');
  }

  function viewExhibition(id) {
    var e = D.exhibitions.filter(function (x) { return x.id === id; })[0];
    if (!e) return notFound();
    var works = byYear(D.works.filter(function (w) { return (w.exhibitions || []).indexOf(id) > -1; }));
    var h = '<article class="detail">';
    h += '<a class="back" href="#/exhibitions">← ' + T('전시', 'Exhibitions') + '</a>';
    h += '<h1>' + exTitle(e) + '</h1>';
    h += '<p class="sub">' + esc(L(e, 'venue')) + ', ' + esc(e.year) + ' · ' + (e.type === 'solo' ? T('개인전', 'Solo exhibition') : T('단체전', 'Group exhibition')) + '</p>';
    if (L(e, 'text')) h += '<div class="prose">' + paras(L(e, 'text')) + '</div>';
    var ims = (e.images || []).slice();
    if (e.poster && !ims.some(function (i) { return i.src === e.poster; })) ims.unshift({ src: e.poster });
    h += figs(ims, L(e, 'title'));
    if (works.length) {
      h += '<div class="related">' + T('출품작', 'Works') + ' — ' + works.map(function (w) {
        return '<a href="#/w/' + esc(w.id) + '">' + esc(title(w)) + '</a>';
      }).join(', ') + '</div>';
    }
    return h + '</article>';
  }

  function viewTexts() {
    var h = '', n = 0;
    KINDS.forEach(function (k) {
      var items = byYear(D.texts.filter(function (t) { return t.kind === k.id; }));
      if (!items.length) return;
      h += '<div class="year-head' + (n++ ? '' : ' first') + '">' + T(k.ko, k.en) + '</div><ul class="tlist">';
      items.forEach(function (t) {
        var src = [t.author, t.source !== '작가노트' ? t.source : '', t.year].filter(Boolean).join(', ');
        var link = t.kind === 'note' || (!t.url && t.body)
          ? '<a href="#/t/' + esc(slugNote(t)) + '">' + esc(L(t, 'title')) + '</a>'
          : (t.url ? '<a class="ext" href="' + esc(t.url) + '" target="_blank" rel="noopener">' + esc(L(t, 'title')) + '</a>' : esc(L(t, 'title')));
        h += '<li>' + link + '<span class="src">' + esc(src) + '</span></li>';
      });
      h += '</ul>';
    });
    return sec('글', 'Texts') + (h || '<p class="empty">' + T('아직 글이 없습니다.', 'No texts yet.') + '</p>');
  }

  function viewNote(slug) {
    var t = D.texts.filter(function (x) { return slugNote(x) === slug; })[0];
    if (!t) return notFound();
    var h = '<article class="detail">';
    h += '<a class="back" href="#/texts">← ' + T('글', 'Texts') + '</a>';
    h += '<h1>' + esc(L(t, 'title')) + '</h1>';
    h += '<p class="sub">' + esc([t.source, t.year].filter(Boolean).join(', ')) + '</p>';
    if (lang === 'en' && !(t.body_en || '').trim()) h += '<p class="notice">This text is available in Korean only.</p>';
    h += '<div class="prose">' + paras(L(t, 'body')) + '</div>';
    return h + '</article>';
  }

  function viewPhotos() {
    var list = byYear(D.photos || []);
    if (!list.length) return sec('사진', 'Photographs') + '<p class="empty">' + T('준비 중입니다.', 'Coming soon.') + '</p>';
    return sec('사진', 'Photographs') + '<div class="flow">' + list.map(function (p) {
      var cap = [L(p, 'title'), p.year].filter(Boolean).join(', ');
      var extra = L(p, 'caption');
      return '<figure class="fig"><img loading="lazy" src="' + S(p.src) + '" alt="' + esc(L(p, 'title')) + '" data-cap="' + esc(cap) + '">' +
        '<figcaption>' + esc(cap) + (extra ? '\n' + esc(extra) : '') + '</figcaption></figure>';
    }).join('') + '</div>';
  }

  function viewAbout() {
    var s = D.site;
    var h = sec('소개', 'About') + '<div class="about">';
    h += '<div class="prose bio">' + paras(L(s, 'bio')) + '</div>';
    h += '<div class="cv">';
    (s.cv || []).forEach(function (sec) {
      h += '<h3>' + esc(L(sec, 'heading')) + '</h3><ul>';
      sec.items.forEach(function (it) {
        h += '<li><span class="y">' + esc(it.year) + '</span><span>' + esc(L(it, 'text')) + '</span></li>';
      });
      h += '</ul>';
    });
    h += '</div><div class="contact">';
    h += contactLinks();
    return h + '</div></div>';
  }

  // email field may hold several addresses separated by commas
  function emails() {
    return String((D.site && D.site.email) || '').split(/[,\s]+/).filter(function (e) { return e.indexOf('@') > 0; });
  }
  function contactLinks() {
    var s = D.site || {}, h = '';
    emails().forEach(function (e) { h += '<div><a href="mailto:' + esc(e) + '">' + esc(e) + '</a></div>'; });
    if (s.instagram) h += '<div><a href="https://www.instagram.com/' + esc(s.instagram) + '" target="_blank" rel="noopener">Instagram @' + esc(s.instagram) + '</a></div>';
    return h;
  }

  function viewHome() {
    var s = D.site || {};
    var h = '<section class="home">';
    if (s.cover) h += '<a class="home-img" href="#/work"><img src="' + S(s.cover) + '" alt="' + esc(L(s, 'name')) + '"></a>';
    return h + '</section>';
  }

  function notFound() {
    return '<p class="empty">' + T('페이지를 찾을 수 없습니다.', 'Page not found.') + ' <a href="#/">←</a></p>';
  }

  /* ---------- router ---------- */

  function route() {
    var parts = (location.hash.replace(/^#\/?/, '') || 'home').split('/');
    var p = parts[0], html, nav = p;
    if (p === 'home') { html = viewHome(); nav = ''; }
    else if (p === 'work') {
      var cat = parts[1] && parts[1] !== 'all' ? parts[1] : '';
      html = viewWorks(cat, parts[2] === 'flow' || parts[1] === 'flow' ? 'flow' : '');
    } else if (p === 'w') { html = viewWork(parts[1]); nav = 'work'; }
    else if (p === 'exhibitions') html = viewExhibitions();
    else if (p === 'e') { html = viewExhibition(parts[1]); nav = 'exhibitions'; }
    else if (p === 'texts') html = viewTexts();
    else if (p === 't') { html = viewNote(parts[1]); nav = 'texts'; }
    else if (p === 'photographs') html = viewPhotos();
    else if (p === 'about') html = viewAbout();
    else html = notFound();
    app.innerHTML = html;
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

  /* ---------- lightbox ---------- */
  var lb = document.getElementById('lightbox');
  app.addEventListener('click', function (e) {
    var img = e.target.closest('.fig img');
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
    return fetch('data/' + n + '.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : (n === 'photos' ? [] : {}); });
  }
  Promise.all(['site', 'works', 'exhibitions', 'texts', 'photos'].map(get)).then(function (r) {
    D = { site: r[0], works: r[1] || [], exhibitions: r[2] || [], texts: r[3] || [], photos: r[4] || [] };
    setLang(lang);
  }).catch(function () {
    app.innerHTML = '<p class="empty">데이터를 불러오지 못했습니다.</p>';
  });
})();
