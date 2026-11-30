(function () {
  var hd = document.getElementById('hd');
  if (hd) {
    var onScroll = function () { hd.classList.toggle('is-sticky', window.scrollY > 80); };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    var burger = hd.querySelector('.hd-burger');
    if (burger) burger.addEventListener('click', function () { hd.classList.toggle('is-open'); burger.setAttribute('aria-expanded', hd.classList.contains('is-open')); });
    hd.querySelectorAll('.hd-tgl').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var item = a.parentElement; var mobile = window.matchMedia('(max-width: 1060px)').matches; // same width as the CSS burger
        if (mobile || a.getAttribute('href') === '#') { e.preventDefault(); var was = item.classList.contains('open'); hd.querySelectorAll('.hd-item.open').forEach(function (i) { i.classList.remove('open'); }); if (!was) item.classList.add('open'); }
      });
    });
    document.addEventListener('click', function (e) { if (!e.target.closest('.hd-item')) hd.querySelectorAll('.hd-item.open').forEach(function (i) { i.classList.remove('open'); }); });
  }
  document.querySelectorAll('.hero-pause').forEach(function (b) {
    b.addEventListener('click', function () { var v = b.parentElement.querySelector('video'); if (!v) return; if (v.paused) { v.play(); b.textContent = '❚❚'; b.setAttribute('aria-label', 'Pause video'); } else { v.pause(); b.textContent = '▶'; b.setAttribute('aria-label', 'Play video'); } });
  });
  var top = document.querySelector('.totop');
  if (top) { window.addEventListener('scroll', function () { top.classList.toggle('is-on', window.scrollY > 600); }, { passive: true }); top.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); }); }
  // ---- screenshot viewer: thumbnails swap the main image; it advances by itself every N seconds ----
  // N = data-interval on .gv (ms, default 5000). Pauses while hovered, focused or off-screen; off with reduced motion.
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('.gv').forEach(function (g) {
    var main = g.querySelector('.gv-main'); var img = main && main.querySelector('img'); var cap = g.querySelector('.gv-cap');
    var thumbs = [].slice.call(g.querySelectorAll('.gv-thumb')); if (!img || !thumbs.length) return;
    var ms = parseInt(g.getAttribute('data-interval') || '5000', 10); g.style.setProperty('--gv-ms', ms + 'ms');
    var i = 0, timer = null, hover = false, visible = true;
    var show = function (n) {
      i = (n + thumbs.length) % thumbs.length; var t = thumbs[i];
      img.classList.add('is-fading');
      setTimeout(function () { img.src = t.getAttribute('data-src'); img.alt = t.getAttribute('data-title'); main.href = t.getAttribute('data-full'); if (cap) cap.textContent = t.getAttribute('data-title'); img.classList.remove('is-fading'); }, 180);
      thumbs.forEach(function (x) { x.classList.toggle('is-on', x === t); x.classList.remove('is-playing'); });
      void t.offsetWidth; if (timer) t.classList.add('is-playing');
    };
    var stop = function () { clearInterval(timer); timer = null; g.classList.add('is-paused'); };
    var start = function () { if (reduce || hover || !visible || thumbs.length < 2) return; stop(); g.classList.remove('is-paused'); timer = setInterval(function () { show(i + 1); }, ms); thumbs[i].classList.remove('is-playing'); void thumbs[i].offsetWidth; thumbs[i].classList.add('is-playing'); };
    thumbs.forEach(function (t, n) { t.addEventListener('click', function () { show(n); start(); }); });
    g.addEventListener('mouseenter', function () { hover = true; stop(); });
    g.addEventListener('mouseleave', function () { hover = false; start(); });
    g.addEventListener('focusin', function () { hover = true; stop(); });
    g.addEventListener('focusout', function () { hover = false; start(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) start(); else stop(); }, { threshold: 0.3 }).observe(g);
    start();
  });
  // ---- prototype viewer state (no real accounts: any input logs in) ----
  var root = document.documentElement;
  // site root, so the demo also works from a sub-folder (GitHub Pages)
  var siteJs = document.querySelector('script[src*="assets/site.js"]'); var SITE = siteJs ? siteJs.src.replace(/assets\/site\.js.*$/, '') : '/';
  var getV = function () { return root.getAttribute('data-viewer') || 'guest'; };
  var mountPlayers = function () { if (getV() !== 'approved') return; document.querySelectorAll('.wb-player[data-embed]').forEach(function (p) { if (p.querySelector('iframe')) return; p.innerHTML = '<iframe src="' + p.getAttribute('data-embed') + '" title="' + (p.getAttribute('data-title') || '') + '" allow="fullscreen; picture-in-picture" allowfullscreen></iframe>'; }); };
  var setV = function (v) { try { localStorage.setItem('pnv-viewer', v); } catch (e) {} root.setAttribute('data-viewer', v); document.querySelectorAll('.pv-switch button').forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-v') === v); }); mountPlayers(); };
  var sw = document.createElement('div'); sw.className = 'pv-switch'; sw.setAttribute('aria-label', 'Prototype: view the site as');
  sw.innerHTML = '<span>Prototype · view as</span><button type="button" data-v="guest">Guest</button><button type="button" data-v="pending">Awaiting approval</button><button type="button" data-v="approved">Member</button>';
  document.body.appendChild(sw); sw.querySelectorAll('button').forEach(function (b) { b.addEventListener('click', function () { setV(b.getAttribute('data-v')); }); }); setV(getV());
  document.querySelectorAll('a[data-logout]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); setV('guest'); location.href = SITE; }); });
  document.querySelectorAll('form').forEach(function (f) { f.addEventListener('submit', function (e) {
    e.preventDefault();
    if (f.classList.contains('fm-login')) { setV('approved'); if (/\/login\/$/.test(location.pathname)) location.href = SITE + 'user-area/'; }
    else if (/\/register\/$/.test(location.pathname)) { setV('pending'); location.href = SITE; }
  }); });
  // GUI Highlights viewer: the list picks the part of the screen; moves on by itself, pauses on hover/focus and when off screen.
  // Same screenshot: the picture pans/zooms to the new spot. Another screenshot: crossfade — the old one grows and fades, the new one eases in.
  // When the box appears, the picture quickly zooms in by 4 % towards it (0.7 s) and holds (none with reduced motion).
  document.querySelectorAll('[data-gui-viewer]').forEach(function (w) {
    var tabs = [].slice.call(w.querySelectorAll('[role=tab]')), view = w.querySelector('.gv2-view'), stage = view.querySelector('.gv2-stage'), drift = view.querySelector('.gv2-drift'), hl = view.querySelector('.gv2-hl'), open = view.querySelector('.gv2-open');
    var i = 0, timer = null, swapT = null, driftT = null, cur = null, ms = +w.getAttribute('data-interval') || 5000, paused = false, seen = true;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var BG = 'background-size .6s ease, background-position .6s ease';
    function setVars(t) { drift.style.setProperty('--img', 'url("' + t.dataset.img + '")'); drift.style.setProperty('--size', t.dataset.size); drift.style.setProperty('--x', t.dataset.x + '%'); drift.style.setProperty('--y', t.dataset.y + '%'); if (open) open.href = t.dataset.img; }
    // the box: same maths as background-size / background-position
    function rect(t) { if (!t.dataset.r) return null;
      var W = view.clientWidth, H = view.clientHeight, nw = +t.dataset.nw, nh = +t.dataset.nh, sz = t.dataset.size;
      var bw = /%$/.test(sz) ? W * parseFloat(sz) / 100 : parseFloat(sz), bh = bw * nh / nw, ox = (W - bw) * t.dataset.x / 100, oy = (H - bh) * t.dataset.y / 100;
      var r = t.dataset.r.split(',').map(Number), pad = 4, l = Math.max(4, ox + r[0] / 100 * bw - pad), tp = Math.max(4, oy + r[1] / 100 * bh - pad), rr = Math.min(W - 4, ox + r[2] / 100 * bw + pad), bb = Math.min(H - 4, oy + r[3] / 100 * bh + pad);
      return { l: l, t: tp, w: Math.max(0, rr - l), h: Math.max(0, bb - tp) }; }
    function place() { var r = rect(tabs[i]); if (!r) { hl.classList.remove('on'); return false; } hl.style.left = r.l + 'px'; hl.style.top = r.t + 'px'; hl.style.width = r.w + 'px'; hl.style.height = r.h + 'px'; return true; }
    function creep() { clearTimeout(driftT); if (reduce) return; var r = rect(tabs[i]), W = view.clientWidth, H = view.clientHeight;
      drift.style.transition = BG; drift.style.transformOrigin = (r ? r.l + r.w / 2 : W / 2) + 'px ' + (r ? r.t + r.h / 2 : H / 2) + 'px'; void drift.offsetWidth;
      drift.style.transition = BG + ', transform .7s cubic-bezier(.2,.7,.2,1)'; drift.style.transform = 'scale(1.04)'; }
    function unCreep() { drift.style.transition = BG + ', transform .6s ease'; drift.style.transform = 'scale(1)'; }
    function runBar() { var t = tabs[i]; t.classList.remove('run'); if (!reduce && !paused && seen) { void t.offsetWidth; t.style.setProperty('--t', ms + 'ms'); t.classList.add('run'); } }
    function show(n) {
      i = (n + tabs.length) % tabs.length; tabs.forEach(function (t, k) { t.setAttribute('aria-selected', k === i ? 'true' : 'false'); t.classList.remove('run'); });
      var t = tabs[i], other = cur !== null && cur !== t.dataset.img, first = cur === null; cur = t.dataset.img;
      clearTimeout(swapT); clearTimeout(driftT); runBar();
      if (first || reduce) { stage.classList.add('jump'); setVars(t); if (place()) hl.classList.add('on'); void stage.offsetWidth; stage.classList.remove('jump'); driftT = setTimeout(creep, 50); return; }
      if (other) {
        // crossfade, no blank frame: the old picture (a copy on top) grows a little and fades; the new one, underneath, eases in from 96 % to 100 %
        stage.querySelectorAll('.gv2-ghost').forEach(function (g) { g.remove(); });
        var ghost = drift.cloneNode(true), gh = ghost.querySelector('.gv2-hl'); if (gh) gh.remove();
        ghost.className = 'gv2-drift gv2-ghost'; ghost.removeAttribute('aria-hidden'); ghost.style.transition = 'none'; ghost.style.transform = getComputedStyle(drift).transform; stage.appendChild(ghost);
        hl.classList.remove('on'); stage.classList.add('jump'); drift.style.transform = 'scale(.96)'; drift.style.transformOrigin = '50% 50%'; setVars(t); var has = place(); void stage.offsetWidth; stage.classList.remove('jump');
        drift.style.transition = BG + ', transform .6s cubic-bezier(.2,.7,.2,1)'; drift.style.transform = 'scale(1)';
        ghost.style.transition = 'opacity .45s ease, transform .45s ease'; ghost.style.opacity = '0'; ghost.style.transform = 'scale(1.05)';
        swapT = setTimeout(function () { ghost.remove(); if (has) hl.classList.add('on'); creep(); }, 620);
        return;
      }
      unCreep(); setVars(t); if (place()) hl.classList.add('on'); driftT = setTimeout(creep, 620);
    }
    window.addEventListener('resize', function () { place(); });
    function tick() { clearTimeout(timer); if (reduce || paused || !seen) return; timer = setTimeout(function () { show(i + 1); tick(); }, ms); }
    tabs.forEach(function (t, k) { t.addEventListener('click', function () { if (k !== i) show(k); tick(); }); });
    w.addEventListener('mouseenter', function () { paused = true; clearTimeout(timer); tabs[i].classList.remove('run'); });
    w.addEventListener('mouseleave', function () { paused = false; runBar(); tick(); });
    w.addEventListener('focusin', function () { paused = true; clearTimeout(timer); });
    w.addEventListener('focusout', function () { paused = false; tick(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; if (seen) { runBar(); tick(); } else clearTimeout(timer); }).observe(w);
    // load every screenshot up front, so a swap never shows an empty frame under the fading one
    var seenImg = {}; tabs.forEach(function (t) { if (!seenImg[t.dataset.img]) { seenImg[t.dataset.img] = 1; new Image().src = t.dataset.img; } });
    show(0); tick();
  });
  // Pagination: [data-paged=N] shows N of its children per page; [data-paged-groups=N] packs whole groups (years) into pages of at most N cards.
  // One page = no bar. Changing page brings the top of the list back into view.
  var ICP = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
  var ICN = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  function pager(list, pages) {
    if (pages.length < 2) return;
    var nav = document.createElement('nav'); nav.className = 'pager'; nav.setAttribute('aria-label', 'Pagination'); list.parentNode.insertBefore(nav, list.nextSibling);
    var cur = 0;
    function go(p, scroll) {
      cur = Math.max(0, Math.min(pages.length - 1, p));
      pages.forEach(function (pg, k) { pg.forEach(function (el) { el.hidden = k !== cur; }); });
      var before = 0, size = function (pg) { return pg.reduce(function (n, el) { return n + (el.querySelectorAll('article').length || 1); }, 0); };
      for (var q = 0; q < cur; q++) before += size(pages[q]);
      var total = pages.reduce(function (n, pg) { return n + size(pg); }, 0);
      var h = '<span class="pg-count">' + (before + 1) + '–' + (before + size(pages[cur])) + ' / ' + total + '</span><span class="pg-btns">' + '<button type="button" class="pg-arrow" data-p="' + (cur - 1) + '" aria-label="Previous page"' + (cur ? '' : ' disabled') + '>' + ICP + '</button>';
      for (var k = 0; k < pages.length; k++) h += '<button type="button" class="pg-num" data-p="' + k + '" aria-label="Page ' + (k + 1) + '"' + (k === cur ? ' aria-current="page"' : '') + '>' + (k + 1) + '</button>';
      h += '<button type="button" class="pg-arrow" data-p="' + (cur + 1) + '" aria-label="Next page"' + (cur < pages.length - 1 ? '' : ' disabled') + '>' + ICN + '</button></span>';
      nav.innerHTML = h;
      if (scroll) { var top = list.getBoundingClientRect().top; if (top < 80) window.scrollBy({ top: top - 120, behavior: 'smooth' }); }
    }
    nav.addEventListener('click', function (e) { var b = e.target.closest('button[data-p]'); if (b && !b.disabled) go(+b.dataset.p, true); });
    go(0, false);
  }
  document.querySelectorAll('[data-paged]').forEach(function (list) {
    var n = +list.getAttribute('data-paged'), items = [].slice.call(list.children), pages = [];
    for (var k = 0; k < items.length; k += n) pages.push(items.slice(k, k + n));
    pager(list, pages);
  });
  document.querySelectorAll('[data-paged-groups]').forEach(function (list) {
    var n = +list.getAttribute('data-paged-groups'), pages = [], pg = [], count = 0;
    [].slice.call(list.children).forEach(function (g) { var c = g.querySelectorAll('article').length; if (pg.length && count + c > n) { pages.push(pg); pg = []; count = 0; } pg.push(g); count += c; });
    if (pg.length) pages.push(pg);
    pager(list, pages);
  });
  // review checklist: OK / comment per block, kept in localStorage; «copy» puts a plain-text summary on the clipboard
  document.querySelectorAll('[data-review]').forEach(function (rv) {
    var KEY = 'pnv-review', data = {};
    try { data = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { data = {}; }
    var items = [].slice.call(rv.querySelectorAll('.rv-item'));
    function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} }
    function paint() { var done = 0; items.forEach(function (it) { var d = data[it.dataset.id] || {}, ok = !!d.ok, note = (d.note || '').trim();
      it.classList.toggle('is-ok', ok && !note); it.classList.toggle('has-note', !!note); it.querySelector('.rv-ok').setAttribute('aria-pressed', ok ? 'true' : 'false');
      it.querySelector('.rv-state').textContent = note ? 'є коментар' : ok ? 'ок' : ''; if (ok || note) done++; });
      rv.querySelector('[data-rv-done]').textContent = done; }
    items.forEach(function (it) { var id = it.dataset.id, d = data[id] || (data[id] = {}), ta = it.querySelector('.rv-note');
      ta.value = d.note || '';
      ta.addEventListener('input', function () { d.note = ta.value; save(); paint(); });
      it.querySelector('.rv-ok').addEventListener('click', function () { d.ok = !d.ok; save(); paint(); }); });
    rv.querySelector('[data-rv-copy]').addEventListener('click', function () {
      var lines = items.map(function (it, k) { var d = data[it.dataset.id] || {}, t = it.querySelector('h3').textContent, note = (d.note || '').trim();
        return (k + 1) + '. ' + t + ': ' + (note ? 'КОМЕНТАР — ' + note : d.ok ? 'ок' : 'не переглянуто'); });
      var text = 'Перегляд прототипу\n' + lines.join('\n'), msg = rv.querySelector('[data-rv-copied]');
      var done = function () { msg.hidden = false; setTimeout(function () { msg.hidden = true; }, 3000); };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () { window.prompt('Скопіюй:', text); }); else window.prompt('Скопіюй:', text);
    });
    paint();
  });
  // every screenshot opens full size the same way (article figures, the module viewer, the GUI Highlights viewer); click, Esc or the close button returns
  document.addEventListener('click', function (e) {
    var z = e.target.closest('.fig-zoom, .gv-main, .gv2-open'); if (!z || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
    e.preventDefault(); var lb = document.createElement('div'); lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true');
    lb.innerHTML = '<img src="' + z.getAttribute('href') + '" alt=""><button class="lb-x" type="button" aria-label="Close">×</button>';
    var close = function () { lb.remove(); document.removeEventListener('keydown', esc); z.focus(); };
    var esc = function (k) { if (k.key === 'Escape') close(); };
    lb.addEventListener('click', close); document.addEventListener('keydown', esc); document.body.appendChild(lb); lb.querySelector('.lb-x').focus();
  });
  document.querySelectorAll('.pc-play').forEach(function (p) { p.addEventListener('click', function (e) { e.preventDefault(); var m = p.parentElement; var src = p.getAttribute('data-embed'); if (!src) return; m.innerHTML = '<iframe src="' + src + (src.indexOf('?') > -1 ? '&' : '?') + 'autoplay=1" allow="autoplay; fullscreen" allowfullscreen></iframe>'; }); });
})();
