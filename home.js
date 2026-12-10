(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Header: stuck state, scroll progress, Pune clock */
  var hd = document.querySelector('[data-hd]');
  var bar = document.querySelector('[data-progress]');
  function onScroll() {
    var y = window.scrollY;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    hd.classList.toggle('is-stuck', y > 8);
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(y / max, 1) : 0) + ')';
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Pune time: the desk clock and its label in the hero */
  var clock = document.querySelector('[data-clock]');
  var hands = { h: document.querySelector('[data-hand="h"]'), m: document.querySelector('[data-hand="m"]') };
  var fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false });
  function tick() {
    var t = fmt.format(new Date());
    if (clock) clock.textContent = t + ' IST';
    var hm = t.split(':'), hh = +hm[0] % 12, mm = +hm[1];
    [['h', hh * 30 + mm * 0.5], ['m', mm * 6]].forEach(function (p) {
      var g = hands[p[0]];
      if (g) g.setAttribute('transform', g.getAttribute('transform').replace(/rotate\([^ ]+/, 'rotate(' + p[1]));
    });
  }
  tick();
  setInterval(tick, 20000);

  /* Nav: highlighter follows the active section and the hovered link */
  var nav = document.querySelector('[data-nav]');
  var ink = nav.querySelector('.hd-ink');
  var links = Array.prototype.slice.call(nav.querySelectorAll('a'));
  var active = null;
  function place(a) {
    if (!a) { ink.style.opacity = '0'; return; }
    ink.style.opacity = '1';
    ink.style.width = a.offsetWidth + 'px';
    ink.style.transform = 'translateX(' + a.offsetLeft + 'px)';
  }
  function setActive(id) {
    active = null;
    links.forEach(function (a) {
      var on = !!id && a.dataset.sec === id;
      a.classList.toggle('is-on', on);
      if (on) { active = a; a.setAttribute('aria-current', 'true'); } else { a.removeAttribute('aria-current'); }
    });
    place(active);
  }
  links.forEach(function (a) {
    a.addEventListener('mouseenter', function () { place(a); });
    a.addEventListener('focus', function () { place(a); });
  });
  nav.addEventListener('mouseleave', function () { place(active); });
  window.addEventListener('resize', function () { place(active); });

  var ids = ['now', 'profile', 'work', 'projects', 'studio', 'writing', 'contact'];
  var secs = ids.map(function (id) { return document.getElementById(id); });
  function spy() {
    var line = window.innerHeight * 0.35, current = null;
    secs.forEach(function (s) { if (s.getBoundingClientRect().top <= line) current = s.id; });
    if (current === 'contact') current = 'writing';
    if (current === 'now' || current === 'profile') current = null;
    if ((active ? active.dataset.sec : null) !== current) setActive(current);
  }
  window.addEventListener('scroll', spy, { passive: true });
  if (document.fonts) document.fonts.ready.then(spy);
  spy();

  /* Hero drawing: freeze its motion when the visitor asks for less */

  /* Hero pass: a verlet strap with the card on the end. Drag to swing, click to flip */
  var stage = document.querySelector('[data-pass]');
  if (stage) {
    var card = stage.querySelector('[data-pass-card]');
    var strap = stage.querySelector('[data-strap]');
    var edge = stage.querySelector('[data-strap-edge]');
    var N = 9, SEG = 17, pts = [], drag = null, moved = 0, running = false, last = 0;
    function anchor() { return { x: stage.clientWidth / 2, y: 7 }; }
    function reset(kick) {
      var a = anchor(); pts = [];
      var th = kick ? 0.55 : 0;
      for (var i = 0; i < N; i++) {
        var x = a.x + Math.sin(th) * i * SEG, y = a.y + Math.cos(th) * i * SEG;
        pts.push({ x: x, y: y, px: x, py: y });
      }
    }
    function step() {
      var a = anchor();
      for (var i = 1; i < N; i++) {
        var p = pts[i], vx = (p.x - p.px) * 0.975, vy = (p.y - p.py) * 0.975;
        vx = Math.max(-14, Math.min(14, vx)); vy = Math.max(-14, Math.min(14, vy));
        p.px = p.x; p.py = p.y;
        p.x += vx; p.y += vy + 0.55;
      }
      for (var k = 0; k < 24; k++) {
        pts[0].x = a.x; pts[0].y = a.y;
        if (drag) { pts[N - 1].x = drag.x; pts[N - 1].y = drag.y; }
        for (var j = 0; j < N - 1; j++) {
          var p1 = pts[j], p2 = pts[j + 1], dx = p2.x - p1.x, dy = p2.y - p1.y;
          var d = Math.sqrt(dx * dx + dy * dy) || 1, diff = (d - SEG) / d;
          if (d < SEG && j < N - 2) continue;
          var f1 = j === 0 ? 0 : 0.5, f2 = j === 0 ? 1 : 0.5;
          if (drag && j + 1 === N - 1) { f1 = j === 0 ? 0 : 1; f2 = 0; }
          p1.x += dx * diff * f1; p1.y += dy * diff * f1;
          p2.x -= dx * diff * f2; p2.y -= dy * diff * f2;
        }
      }
    }
    function draw() {
      var e = pts[N - 1], b = pts[N - 3];
      var ang = Math.atan2(e.x - b.x, e.y - b.y);
      var vx = e.x - e.px;
      var w = card.offsetWidth;
      card.style.transform = 'translate(' + (e.x - w / 2).toFixed(1) + 'px,' + (e.y + 4).toFixed(1) + 'px) rotate(' + (-ang * 0.9).toFixed(4) + 'rad) rotateY(' + Math.max(-18, Math.min(18, vx * 1.4)).toFixed(2) + 'deg)';
      var d = 'M' + pts[0].x + ' ' + pts[0].y;
      for (var i = 1; i < N - 1; i++) {
        var mx = (pts[i].x + pts[i + 1].x) / 2, my = (pts[i].y + pts[i + 1].y) / 2;
        d += ' Q' + pts[i].x.toFixed(1) + ' ' + pts[i].y.toFixed(1) + ' ' + mx.toFixed(1) + ' ' + my.toFixed(1);
      }
      d += ' L' + e.x.toFixed(1) + ' ' + e.y.toFixed(1);
      strap.setAttribute('d', d); edge.setAttribute('d', d);
    }
    function loop(t) {
      if (!running) return;
      var n = last ? Math.min(8, Math.max(1, Math.round((t - last) / 16.7))) : 1;
      last = t;
      while (n--) step();
      draw();
      requestAnimationFrame(loop);
    }
    function start() { if (!running && !reduce) { running = true; requestAnimationFrame(loop); } }
    function local(ev) { var r = stage.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }
    reset(!reduce);
    if (reduce) { for (var s = 0; s < 400; s++) step(); draw(); }
    draw();
    card.addEventListener('pointerdown', function (ev) {
      if (reduce) return;
      var p = local(ev), e = pts[N - 1];
      drag = { x: e.x, y: e.y, ox: p.x - e.x, oy: p.y - e.y, sx: p.x, sy: p.y };
      moved = 0;
      card.setPointerCapture(ev.pointerId);
    });
    card.addEventListener('pointermove', function (ev) {
      if (!drag) return;
      var p = local(ev);
      moved = Math.max(moved, Math.abs(p.x - drag.sx) + Math.abs(p.y - drag.sy));
      drag.x = p.x - drag.ox; drag.y = p.y - drag.oy;
    });
    function release() { drag = null; }
    card.addEventListener('pointerup', release);
    card.addEventListener('pointercancel', release);
    card.addEventListener('click', function () {
      if (moved > 6) { moved = 0; return; }
      card.classList.toggle('is-flipped');
      var e = pts[N - 1]; e.px -= 6;
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { if (en[0].isIntersecting) start(); else { running = false; last = 0; } }).observe(stage);
    } else { start(); }
    window.addEventListener('resize', function () { reset(false); draw(); });
  }

  /* Mobile menu */
  var btn = document.querySelector('[data-menu-btn]');
  var menu = document.querySelector('[data-menu]');
  function toggleMenu(open) {
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.querySelector('span').textContent = open ? 'Close' : 'Menu';
    menu.hidden = !open;
    document.body.classList.toggle('menu-open', open);
  }
  btn.addEventListener('click', function () { toggleMenu(menu.hidden); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) toggleMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { toggleMenu(false); btn.focus(); } });

  /* Slideshows: crossfade, thumbnails, autoplay while in view, swipe, arrow keys */
  document.querySelectorAll('[data-slides]').forEach(function (box) {
    var stage = box.querySelector('.slides-stage');
    var imgs = Array.prototype.slice.call(stage.querySelectorAll('img'));
    if (imgs.length < 2) { box.classList.add('is-single'); return; }
    var cap = box.querySelector('[data-cap-out]');
    var count = box.querySelector('[data-count]');
    var thumbs = box.querySelector('[data-thumbs]');
    var i = 0, timer = null, inView = false, paused = false;
    var DELAY = 4800;
    var pad = function (n) { return String(n).padStart(2, '0'); };

    var tbtns = imgs.map(function (img, n) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Show photo ' + (n + 1) + ': ' + img.dataset.cap);
      b.innerHTML = '<img src="' + img.getAttribute('src') + '" alt="" loading="lazy" decoding="async"' +
        (img.style.objectPosition ? ' style="object-position:' + img.style.objectPosition + '"' : '') + ' /><i></i>';
      b.addEventListener('click', function () { show(n, true); });
      thumbs.appendChild(b);
      return b;
    });

    function show(n, user) {
      imgs[i].classList.remove('is-on');
      tbtns[i].classList.remove('is-on');
      i = (n + imgs.length) % imgs.length;
      imgs[i].classList.add('is-on');
      tbtns[i].classList.add('is-on');
      cap.textContent = imgs[i].dataset.cap;
      count.textContent = pad(i + 1) + ' / ' + pad(imgs.length);
      if (user) restart();
    }
    function restart() {
      clearInterval(timer);
      box.classList.remove('is-playing');
      if (reduce || !inView || paused) return;
      void box.offsetWidth; /* restart the progress animation */
      box.classList.add('is-playing');
      timer = setInterval(function () { show(i + 1); void box.offsetWidth; }, DELAY);
    }
    box.style.setProperty('--delay', DELAY + 'ms');
    tbtns[0].classList.add('is-on');

    box.querySelector('[data-prev]').addEventListener('click', function () { show(i - 1, true); });
    box.querySelector('[data-next]').addEventListener('click', function () { show(i + 1, true); });
    stage.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(i - 1, true); }
      if (e.key === 'ArrowRight') { e.preventDefault(); show(i + 1, true); }
    });
    box.addEventListener('mouseenter', function () { paused = true; restart(); });
    box.addEventListener('mouseleave', function () { paused = false; restart(); });

    var x0 = null;
    stage.addEventListener('pointerdown', function (e) { x0 = e.clientX; });
    stage.addEventListener('pointerup', function (e) {
      if (x0 === null) return;
      var dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) show(dx < 0 ? i + 1 : i - 1, true);
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        inView = es[0].isIntersecting;
        restart();
      }, { threshold: 0.6 }).observe(box);
    }
  });
})();
