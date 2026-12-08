/* ============================================================
   MoraDash cheat — standalone. Runs on the game page.
   Loaded by the short "loader" bookmarklet, or pasted into
   the game's HTML file before </body>.
   ============================================================ */
(function () {
  if (window.__MCHEAT) { window.__MCHEAT = null; return; }
  window.__MCHEAT = 1;

  var W = window, D = document;
  var S = { spd: 1, jmp: 1, coin: 0, cval: 999999, fling: 1, god: 0 };
  var E = [], SH = 0, PL = null, PLN = '', COINS = [], FOUND = 'scanning…';

  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function add(e) { E.push(e); }

  /* ---- status box (always visible so you know it ran) ---- */
  var box = D.createElement('div');
  box.style.cssText = 'position:fixed;left:10px;top:10px;z-index:2147483001;background:rgba(4,8,16,.92);' +
    'color:#7CFFB2;font:12px/1.6 ui-monospace,Menlo,Consolas,monospace;padding:9px 12px;border-radius:9px;' +
    'border:1px solid rgba(124,255,178,.45);max-width:min(460px,92vw);white-space:pre-wrap;pointer-events:none;' +
    'box-shadow:0 10px 34px rgba(0,0,0,.6)';
  try { D.body.appendChild(box); } catch (e) {}
  function say(m, secs) {
    if (!box.parentNode) return;
    box.textContent = m;
    clearTimeout(say.t);
    say.t = setTimeout(refresh, (secs || 2) * 1000);
  }
  function refresh() {
    if (!box.parentNode) return;
    box.textContent =
      '⚡ MoraDash cheat ON\n' +
      'player: ' + (PLN || 'NOT FOUND') + '\n' +
      'coins:  ' + (COINS.length ? COINS.join(', ') : 'none found') + '\n' +
      'spd ' + S.spd + 'x   jmp ' + S.jmp + 'x   coins ' + (S.coin ? 'ON' : 'off') + '\n' +
      'T tornado  N nuke  K meteors  Q quake\n' +
      '[ ] speed   - = jump   C coins   Z reset   F heal';
  }

  /* ---- overlay canvas ---- */
  var cv = D.createElement('canvas'), cx = cv.getContext('2d');
  cv.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483000';
  function mount() { try { D.body.appendChild(cv); } catch (e) { try { D.documentElement.appendChild(cv); } catch (e2) {} } }
  mount();
  function size() { cv.width = W.innerWidth; cv.height = W.innerHeight; }
  size(); W.addEventListener('resize', size);

  function vis() {
    var c = null, b = 0, x = D.querySelectorAll('canvas'), i, r, a;
    for (i = 0; i < x.length; i++) {
      if (x[i] === cv) continue;
      r = x[i].getBoundingClientRect(); a = r.width * r.height;
      if (a > b) { b = a; c = x[i]; }
    }
    r = c ? c.getBoundingClientRect() : { left: 0, top: 0, width: W.innerWidth, height: W.innerHeight };
    return { c: c, l: r.left, t: r.top, w: r.width, h: r.height };
  }

  function V(o) {
    var r = {};
    ['vx', 'velX', 'dx', 'xv', 'speedX', 'velocityX'].forEach(function (k) { if (r.x === undefined && typeof o[k] === 'number') { r.o = o; r.x = k; } });
    ['vy', 'velY', 'dy', 'yv', 'speedY', 'velocityY'].forEach(function (k) { if (r.y === undefined && typeof o[k] === 'number') { r.o = o; r.y = k; } });
    if (o.vel && typeof o.vel.x === 'number') { r.o = o.vel; r.x = 'x'; r.y = 'y'; }
    else if (o.velocity && typeof o.velocity.x === 'number') { r.o = o.velocity; r.x = 'x'; r.y = 'y'; }
    return r;
  }

  /* ---- discovery ---- */
  var NAMES = [];
  function find() {
    var nat = {}, f = D.createElement('iframe'), g = [], c = [];
    try {
      f.style.display = 'none'; D.body.appendChild(f);
      Object.getOwnPropertyNames(f.contentWindow).forEach(function (k) { nat[k] = 1; });
      f.parentNode.removeChild(f);
    } catch (e) {}
    try {
      NAMES = Object.getOwnPropertyNames(W).filter(function (k) { return !nat[k]; });
    } catch (e) { NAMES = []; }

    function isPlayer(o, name) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return 0;
      if (typeof o.x !== 'number' || typeof o.y !== 'number') return 0;
      var s = 0;
      if (/^(player|hero|mora|me|dasher|plr|p1|char|cube|bird|ball|avatar|you|sprite)$/i.test(name)) s += 6;
      else if (/player|hero|mora|dasher|avatar|character/i.test(name)) s += 4;
      if (/cam|enem|coin|part|bg|bull|proj|spike|obst|boss|star|cloud|mob|item/i.test(name)) s -= 8;
      var v = V(o); if (v.x) s += 2; if (v.y) s += 2;
      if (typeof o.w === 'number' || typeof o.width === 'number') s += 1;
      return s;
    }

    var best = null, bestS = 1;
    NAMES.forEach(function (k) {
      var v;
      try { v = W[k]; } catch (e) { return; }
      if (typeof v === 'number' && /(coin|gold|money|cash|gem|dollar|wallet)/i.test(k) && !/(price|cost|need|rate|spawn|time)/i.test(k)) c.push(k);
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        var s = isPlayer(v, k);
        if (s > bestS) { bestS = s; best = k; }
        var ks;
        try { ks = Object.keys(v); } catch (e) { ks = []; }
        for (var i = 0; i < ks.length && i < 60; i++) {
          var sub;
          try { sub = v[ks[i]]; } catch (e) { continue; }
          if (sub && typeof sub === 'object') {
            if (typeof sub.x === 'number' && typeof sub.y === 'number') {
              var s2 = isPlayer(sub, ks[i]) + (s > 0 ? 3 : 0);
              if (s2 > bestS) { bestS = s2; best = k + '.' + ks[i]; }
            }
          }
          if (typeof sub === 'number' && /(coin|gold|money|cash|gem)/i.test(ks[i])) c.push(k + '.' + ks[i]);
        }
      }
    });

    PLN = best; PL = null;
    if (best) { try { PL = best.split('.').reduce(function (o, k) { return o[k]; }, W); } catch (e) { PL = null; } }
    COINS = c;
    FOUND = NAMES.length + ' globals, ' + c.length + ' coin vars';
    if (!box.parentNode) mount();
    refresh();
  }

  /* ---- effects ---- */
  function blast(x, y, rad, f) {
    if (!PL) return;
    var v = V(PL), dx = PL.x - x, dy = PL.y - y, d = Math.hypot(dx, dy) || 1, k = Math.max(0, 1 - d / rad) * f;
    if (k <= 0) return;
    if (v.x !== undefined) v.o[v.x] += dx / d * k;
    if (v.y !== undefined) v.o[v.y] += dy / d * 0.5 * k - k * 0.6;
  }
  function boom(x, y, s, big) {
    var t = 0;
    add({
      u: function (dt) { t += dt; return t < (big ? 7 : 1.1); },
      d: function (c) {
        var k = Math.min(1, t / (big ? 0.7 : 0.35)), e = 1 - Math.pow(1 - k, 3),
            fa = big ? cl(1 - t / 5, 0, 1) : cl(1 - t / 1.1, 0, 1),
            r = (big ? 300 : 110) * s * (0.2 + 0.8 * e),
            g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(255,255,230,' + fa + ')');
        g.addColorStop(0.4, 'rgba(255,150,40,' + fa * 0.85 + ')');
        g.addColorStop(1, 'rgba(80,20,0,0)');
        c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 6.284); c.fill();
        if (big) {
          var sw = 38 * s, hh = 330 * s * e;
          c.fillStyle = 'rgba(90,50,25,.9)'; c.beginPath(); c.moveTo(x - sw * 0.6, y);
          c.quadraticCurveTo(x, y - hh * 0.55, x - sw * 0.5, y - hh);
          c.lineTo(x + sw * 0.5, y - hh);
          c.quadraticCurveTo(x, y - hh * 0.55, x + sw * 0.6, y); c.fill();
        }
      }
    });
    SH = Math.max(SH, big ? 26 : 8);
    blast(x, y, big ? 900 : 200, big ? 20 : 8);
  }
  function tornado(x) {
    var v = vis(), H = Math.min(500, v.h * 0.8), W0 = H * 0.42,
        o = { x: x == null ? v.l + v.w * rnd(0.15, 0.85) : x, by: v.t + v.h * 0.95, t: 0, life: rnd(9, 13),
              dir: Math.random() < 0.5 ? -1 : 1, sd: rnd(0, 9), k: 0, d: [] }, i;
    for (i = 0; i < 30; i++) o.d.push({ a: rnd(0, 6.28), f: Math.random(), s: rnd(2, 5), z: rnd(2, 6) });
    add({
      u: function (dt) {
        o.t += dt;
        if (o.x < v.l + 40) o.dir = 1; else if (o.x > v.l + v.w - 40) o.dir = -1;
        o.x += (o.dir * 55 + Math.sin(o.t * 0.9 + o.sd) * 60) * dt;
        o.k = Math.min(1, o.t / 1.2, (o.life - o.t) / 1.8);
        if (S.fling && PL) {
          var q = V(PL), f = cl((o.by - PL.y) / H, 0, 1), hw = 8 + (W0 - 8) * Math.pow(f, 1.7) + 60, dx = o.x - PL.x;
          if (q.x !== undefined && Math.abs(dx) < hw) {
            var st = (1 - Math.abs(dx) / hw) * o.k;
            q.o[q.x] += dx / hw * 1.2 * st;
            if (q.y !== undefined) q.o[q.y] -= 1.4 * st;
          }
        }
        return o.t < o.life;
      },
      d: function (c) {
        var k = Math.max(0, o.k), N = 26, j, f, hw, px, py;
        c.save();
        for (j = 0; j < N; j++) {
          f = j / (N - 1); hw = 8 + (W0 - 8) * Math.pow(f, 1.7);
          px = o.x + Math.sin(o.t * 2.2 + f * 5 + o.sd) * (6 + f * 30); py = o.by - f * H;
          c.fillStyle = 'rgba(' + (88 + f * 30 | 0) + ',' + (94 + f * 30 | 0) + ',' + (108 + f * 25 | 0) + ',' + 0.16 * k + ')';
          c.beginPath(); c.ellipse(px, py, hw, Math.max(3, hw * 0.24), 0, 0, 6.284); c.fill();
        }
        o.d.forEach(function (d) {
          var an = d.a + o.t * d.s * 1.6, ff = (d.f + o.t * 0.08) % 1, hh = 8 + (W0 - 8) * Math.pow(ff, 1.7);
          c.fillStyle = 'rgba(45,38,30,' + 0.9 * k + ')';
          c.fillRect(o.x + Math.cos(an) * hh * 1.05, o.by - ff * H, d.z, d.z * 0.6);
        });
        c.restore();
      }
    });
  }
  function nuke() {
    var v = vis(), tx = v.l + v.w * rnd(0.25, 0.75), ty = v.t + v.h * rnd(0.5, 0.8), t = 0;
    add({
      u: function (dt) { t += dt; if (t > 1) { boom(tx, ty, 1.4, 1); return 0; } return 1; },
      d: function (c) {
        var my = ty - 760 * (1 - Math.min(1, t));
        c.strokeStyle = 'rgba(255,120,40,' + 0.5 * (1 - t) + ')'; c.lineWidth = 6;
        c.beginPath(); c.moveTo(tx, my); c.lineTo(tx, 0); c.stroke();
        c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(tx, my, 8, 0, 6.284); c.fill();
      }
    });
  }
  function meteors(x) {
    var v = vis(), n = 12, i;
    for (i = 0; i < n; i++) (function (i) {
      var d = i * 0.2, tx = (x == null ? v.l + rnd(0, v.w) : x + rnd(-220, 220)),
          ty = v.t + v.h * rnd(0.55, 0.95), t = -d;
      add({
        u: function (dt) { t += dt; if (t > 0.6) { boom(tx, ty, 0.4, 0); return 0; } return 1; },
        d: function (c) {
          if (t < 0) return;
          var k = cl(t / 0.6, 0, 1), px = tx - 260 * (1 - k), py = ty - 620 * (1 - k);
          c.strokeStyle = 'rgba(255,200,90,.9)'; c.lineWidth = 5;
          c.beginPath(); c.moveTo(px - 60, py - 140); c.lineTo(px, py); c.stroke();
          c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(px, py, 6, 0, 6.284); c.fill();
        }
      });
    })(i);
  }
  function quake() { var t = 0; add({ u: function (dt) { t += dt; SH = Math.max(SH, 14 * cl(1 - t / 3, 0, 1)); return t < 3; }, d: function () {} }); }

  /* ---- per-frame cheats ---- */
  function step() {
    if (S.coin && COINS.length) {
      COINS.forEach(function (p) {
        try {
          if (p.indexOf('.') > -1) { var o = p.split('.').reduce(function (a, k) { return a[k]; }, W); o[p.split('.').pop()] = S.cval; }
          else W[p] = S.cval;
        } catch (e) {}
      });
    }
    if (S.god && PL) {
      var ks; try { ks = Object.keys(PL); } catch (e) { ks = []; }
      ks.forEach(function (k) {
        try {
          if (/^(dead|isDead|died|dying)$/i.test(k) && PL[k] === true) PL[k] = false;
          if (/^(hp|health|lives|life|hearts)$/i.test(k) && typeof PL[k] === 'number') PL[k] = Math.max(PL[k], 100);
        } catch (e) {}
      });
    }
    if (PL && typeof PL.x === 'number') {
      var v = V(PL);
      if (S.spd !== 1 && v.x !== undefined) {
        var dx = PL.x - (S._x === undefined ? PL.x : S._x);
        if (dx && Math.abs(dx) < 200) PL.x = S._x + dx * S.spd;
      }
      S._x = PL.x;
      if (S.jmp !== 1 && v.y !== undefined && S._y !== undefined) {
        var dv = v.o[v.y] - S._y;
        if (dv < -3 && Math.abs(dv) < 25) v.o[v.y] = S._y + dv * S.jmp;
      }
      if (v.y !== undefined) S._y = v.o[v.y];
    }
  }

  var lt = 0;
  (function tk(n) {
    var dt = Math.min((n - lt) / 1000, 0.05); lt = n;
    try { step(); } catch (e) {}
    try {
      cx.clearRect(0, 0, cv.width, cv.height);
      var keep = [];
      E.forEach(function (e) { if (e.u(dt)) { e.d(cx); keep.push(e); } });
      E = keep;
      var g = vis().c;
      if (SH > 0.4) { if (g) g.style.transform = 'translate(' + rnd(-SH, SH).toFixed(1) + 'px,' + rnd(-SH, SH).toFixed(1) + 'px)'; SH *= 0.9; }
      else if (g && g.style.transform) g.style.transform = '';
    } catch (e) {}
    W.requestAnimationFrame(tk);
  })(0);

  W.addEventListener('keydown', function (e) {
    if (e.repeat) return;
    var c = (e.key || '').toLowerCase();
    if (c === ' ') e.preventDefault();
    if (c === 't') tornado();
    else if (c === 'n') nuke();
    else if (c === 'k') meteors();
    else if (c === 'q') quake();
    else if (c === 'c') { S.coin = !S.coin; find(); say('Infinite coins ' + (S.coin ? 'ON' : 'OFF') + ' — ' + COINS.length + ' coin variables found'); }
    else if (c === ']') { S.spd = cl(S.spd + 0.5, 0.5, 10); say('Speed ' + S.spd + 'x'); }
    else if (c === '[') { S.spd = cl(S.spd - 0.5, 0.5, 10); say('Speed ' + S.spd + 'x'); }
    else if (c === '=') { S.jmp = cl(S.jmp + 0.5, 0.5, 6); say('Jump ' + S.jmp + 'x'); }
    else if (c === '-') { S.jmp = cl(S.jmp - 0.5, 0.5, 6); say('Jump ' + S.jmp + 'x'); }
    else if (c === 'f') { S.god = !S.god; say('God mode ' + (S.god ? 'ON' : 'OFF')); }
    else if (c === 'z') { S.spd = 1; S.jmp = 1; S.coin = 0; S.god = 0; find(); say('Cheats reset'); }
    else if (c === ' ' && PL) { var v = V(PL); if (v.y !== undefined) v.o[v.y] = -12 * S.jmp; }
  }, true);

  if (W.top !== W.self) say('⚠ this page is inside an iframe — run the cheat on the top-level game page', 6);
  find();
  setTimeout(find, 1500);
  setTimeout(refresh, 3000);
})();
