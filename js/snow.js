// ---------------------------------------------------------------------
//  Landing page: falling snow that is drawn to the cursor. A click gathers
//  it into a ring with three labels; Work and Contact unfurl waving threads
//  that end in links. Text and links come from js/config.js.
// ---------------------------------------------------------------------
{
const SITE = window.SITE || { contact: [], work: [] };
const cv = document.getElementById('snow');
const ctx = cv.getContext('2d');
const ui = document.getElementById('ui');
const hint = document.getElementById('hint');
const centre = document.getElementById('centre');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const FLAKE = 3;            // every snowflake is a FLAKE x FLAKE white square
const labels = {
  about:   document.getElementById('l-about'),
  work:    document.getElementById('l-work'),
  contact: document.getElementById('l-contact')
};

let W = 0, H = 0, DPR = 1, narrow = false;
let mode = 'fall';          // 'fall' | 'ring'
let branch = null;          // null | 'work' | 'contact'
let ringAt = 0;             // time the ring formed
const ring = { x: 0, y: 0, r: 100, tx: 0, ty: 0, tr: 100 };
const mouse = { x: -1e4, y: -1e4, on: false };
let flakes = [];

// ---------- link groups (threads + floating endpoints) ----------
function makeGroup(key, items) {
  const g = { key, open: false, t: -1e9, items: [] };
  items.forEach((it, i) => {
    const a = document.createElement('a');
    a.className = 'lnk';
    a.href = it.href;
    a.tabIndex = -1;
    const b = document.createElement('b'); b.textContent = it.label; a.appendChild(b);
    if (it.text) { const s = document.createElement('small'); s.textContent = it.text; a.appendChild(s); }
    if (key === 'contact' && /^https?:/.test(it.href)) { a.target = '_blank'; a.rel = 'noopener'; }
    if (key === 'work') a.addEventListener('click', e => { e.preventDefault(); leaveTo(it.href); });
    a.addEventListener('click', e => e.stopPropagation());
    ui.appendChild(a);
    g.items.push({ el: a, ph: Math.random() * 6.28, ax: 0, ay: 0, bx: 0, by: 0, fx: 0, fy: 0, side: 1, p: 0 });
  });
  return g;
}
const groups = { work: makeGroup('work', SITE.work), contact: makeGroup('contact', SITE.contact) };

if (SITE.name) centre.textContent = SITE.name;

// ---------- sizing ----------
function flakeCount() { return Math.round(Math.max(140, Math.min(420, W * H / 4000)) * (reduce ? 0.5 : 1)); }

function newFlake(top) {
  const z = Math.random();                       // depth: 0 far, 1 near
  return {
    x: Math.random() * W, y: top ? -10 - Math.random() * H * 0.2 : Math.random() * H,
    vx: 0, vy: 0, z,
    fall: 0.35 + z * 1.1,
    ang: Math.random() * Math.PI * 2,
    rOff: gauss() * 7,
    w: 0.0017 + Math.random() * 0.00025,
    delay: Math.random() * 450
  };
}
function gauss() { let u = 1 - Math.random(), v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283 * v); }

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  narrow = W < 860;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const n = flakeCount();
  while (flakes.length < n) flakes.push(newFlake(false));
  flakes.length = n;
  flakes.forEach((f, i) => { f.ang = (i / n) * Math.PI * 2 + gauss() * 0.04; });
  layoutRing(true);
}

function layoutRing(snap) {
  if (narrow) {
    ring.tr = Math.max(70, Math.min(W * 0.24, H * 0.16));
    ring.tx = W / 2;
    ring.ty = branch ? Math.max(ring.tr + 70, H * 0.27) : H * 0.46;
  } else {
    ring.tr = Math.max(95, Math.min(175, Math.min(W, H) * 0.18));
    ring.ty = H / 2;
    ring.tx = branch === 'work' ? W * 0.63 : branch === 'contact' ? W * 0.37 : W / 2;
  }
  if (snap) { ring.x = ring.tx; ring.y = ring.ty; ring.r = ring.tr; }
}

// ---------- state changes ----------
function formRing() {
  mode = 'ring'; ringAt = performance.now();
  flakes.forEach(f => { f.delay = Math.random() * 450; });
  for (const k in labels) { labels[k].tabIndex = 0; }
  setTimeout(() => { if (mode === 'ring') { for (const k in labels) labels[k].classList.add('on'); centre.style.opacity = 1; } }, 550);
  hint.textContent = 'click outside the ring to let it snow';
  hint.style.opacity = 0;
  setTimeout(() => { if (mode === 'ring') hint.style.opacity = 0.55; }, 1600);
}

function release() {
  closeBranch();
  mode = 'fall';
  for (const k in labels) { labels[k].classList.remove('on'); labels[k].tabIndex = -1; }
  centre.style.opacity = 0;
  flakes.forEach(f => {
    const dx = f.x - ring.x, dy = f.y - ring.y, d = Math.hypot(dx, dy) || 1, k = 1 + Math.random() * 2.5;
    f.vx += dx / d * k; f.vy += dy / d * k - 0.5;
  });
  hint.textContent = 'click anywhere';
  hint.style.opacity = 0.7;
  history.replaceState(null, '', location.pathname);
}

function openBranch(k) {
  if (branch === k) { closeBranch(); return; }
  closeBranch();
  branch = k;
  const g = groups[k];
  g.open = true; g.t = performance.now();
  g.items.forEach(it => it.el.tabIndex = 0);
  labels[k].setAttribute('aria-expanded', 'true');
  layoutRing(false);
  history.replaceState(null, '', '#' + k);
  hint.style.opacity = 0;
}

function closeBranch() {
  if (!branch) return;
  const g = groups[branch];
  g.open = false; g.t = performance.now();
  g.items.forEach(it => { it.el.tabIndex = -1; it.el.classList.remove('live'); });
  labels[branch].setAttribute('aria-expanded', 'false');
  branch = null;
  layoutRing(false);
  history.replaceState(null, '', '#ring');
}

function leaveTo(href) {
  document.body.classList.add('leaving');
  setTimeout(() => { location.href = href; }, 420);
}

// ---------- input ----------
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; } });
document.addEventListener('pointerleave', () => { mouse.on = false; });
addEventListener('blur', () => { mouse.on = false; });

document.addEventListener('click', e => {
  if (e.target.closest('.lbl, .lnk')) return;
  if (mode === 'fall') formRing();
  else if (branch) closeBranch();
  else release();
});

for (const k in labels) {
  labels[k].addEventListener('click', e => {
    e.stopPropagation();
    if (k === 'about') leaveTo('about/index.html');
    else openBranch(k);
  });
}

addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (branch) closeBranch(); else if (mode === 'ring') release(); }
  else if ((e.key === 'Enter' || e.key === ' ') && mode === 'fall') { e.preventDefault(); formRing(); setTimeout(() => labels.about.focus(), 600); }
});
addEventListener('resize', resize);

// ---------- geometry for labels and threads ----------
const easeOut = x => 1 - Math.pow(1 - x, 3);
const clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x;

function placeLabels() {
  const angs = narrow ? { about: -90, work: 150, contact: 30 } : { about: -90, work: 180, contact: 0 };
  const pos = {};
  for (const k in labels) {
    const el = labels[k], a = angs[k] * Math.PI / 180;
    const hw = el.offsetWidth / 2, hh = el.offsetHeight / 2;
    const d = ring.r + 22 + Math.abs(Math.cos(a)) * hw + Math.abs(Math.sin(a)) * hh;
    const x = ring.x + Math.cos(a) * d, y = ring.y + Math.sin(a) * d;
    el.style.transform = `translate(${x - hw}px, ${y - hh}px)`;
    pos[k] = { x, y, hw, hh };
  }
  centre.style.transform = `translate(${ring.x - centre.offsetWidth / 2}px, ${ring.y - centre.offsetHeight / 2}px)`;
  return pos;
}

function placeGroup(g, lp, now) {
  const n = g.items.length;
  g.items.forEach((it, i) => {
    // progress: staggered grow on open, quick retract on close
    const p = g.open
      ? easeOut(clamp01((now - g.t - i * 110) / 800))
      : Math.min(it.p, 1 - clamp01((now - g.t - (n - 1 - i) * 45) / 420));
    it.p = p;
    if (p <= 0.001) { it.el.style.opacity = 0; return; }

    let ax, ay, bx, by, side;
    if (narrow) {
      const m = Math.max(18, W * 0.06);
      const top = Math.max(ring.y + ring.r + 92, lp.y + 70);
      const step = Math.min(66, (H - top - 30) / Math.max(1, n));
      side = g.key === 'work' ? 1 : -1;
      ax = side > 0 ? lp.x - lp.hw + 6 : lp.x + lp.hw - 6; ay = lp.y + lp.hh - 6;
      bx = side > 0 ? m : W - m; by = top + i * step;
    } else if (g.key === 'work') {
      ax = lp.x - lp.hw - 6; ay = lp.y;
      bx = ax - Math.min(230, W * 0.15);
      const step = Math.min(78, H * 0.11);
      by = ay + (i - (n - 1) / 2) * step;
      side = -1;
    } else {
      ax = lp.x + lp.hw + 6; ay = lp.y;
      bx = ax + Math.min(200, W * 0.13);
      const step = Math.min(78, H * 0.11);
      by = ay + (i - (n - 1) / 2) * step;
      side = 1;
    }
    const t = now / 1000, fl = reduce ? 0 : 1;
    it.ax = ax; it.ay = ay; it.side = side;
    it.fx = bx + Math.sin(t * 0.6 + it.ph) * 6 * fl;
    it.fy = by + Math.cos(t * 0.8 + it.ph * 1.3) * 8 * fl;

    const el = it.el;
    const show = clamp01((p - 0.7) / 0.3);
    el.style.opacity = show;
    el.classList.toggle('live', show > 0.8 && g.open);
    el.classList.toggle('r', side < 0);
    const maxW = side < 0 ? Math.max(120, it.fx - 26) : Math.max(120, W - it.fx - 26);
    el.style.maxWidth = maxW + 'px';
    const w = el.offsetWidth, h = el.offsetHeight;
    const gap = narrow ? 18 : 14;
    const ex = side < 0 ? it.fx - gap - w : it.fx + gap;
    el.style.transform = `translate(${ex}px, ${it.fy - h / 2}px)`;
  });
}

function drawThreads(g, now) {
  const t = now / 1000;
  g.items.forEach((it, i) => {
    const p = it.p;
    if (p <= 0.001) return;
    const ax = it.ax, ay = it.ay, bx = it.fx, by = it.fy;
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
    // cubic base curve: horizontal tangents on wide screens, vertical on narrow
    const p1x = narrow ? ax : ax + dx * 0.5, p1y = narrow ? ay + dy * 0.5 : ay;
    const p2x = narrow ? bx : bx - dx * 0.5, p2y = narrow ? by - dy * 0.5 : by;
    const waves = Math.max(1.2, len / 110);
    const amp = narrow ? Math.min(4, len * 0.03) : Math.min(8, len * 0.05);
    const N = 70, end = Math.max(2, Math.round(N * p));
    ctx.beginPath();
    let lx = ax, ly = ay;
    for (let j = 0; j <= end; j++) {
      const s = j / N, u = 1 - s;
      const x = u*u*u*ax + 3*u*u*s*p1x + 3*u*s*s*p2x + s*s*s*bx;
      const y = u*u*u*ay + 3*u*u*s*p1y + 3*u*s*s*p2y + s*s*s*by;
      let tx = 3*u*u*(p1x-ax) + 6*u*s*(p2x-p1x) + 3*s*s*(bx-p2x);
      let ty = 3*u*u*(p1y-ay) + 6*u*s*(p2y-p1y) + 3*s*s*(by-p2y);
      const tl = Math.hypot(tx, ty) || 1;
      const off = reduce ? 0 : Math.sin(6.283 * waves * s - t * 2.1 + it.ph) * amp * Math.sin(Math.PI * s);
      lx = x - ty / tl * off; ly = y + tx / tl * off;
      j ? ctx.lineTo(lx, ly) : ctx.moveTo(lx, ly);
    }
    ctx.strokeStyle = `rgba(232,242,255,${0.22 + 0.4 * p})`;
    ctx.lineWidth = 1;
    ctx.stroke();
    // tip: one square, like a snowflake
    ctx.fillStyle = '#fff';
    ctx.fillRect(Math.round(lx - 2), Math.round(ly - 2), 4, 4);
  });
}

// ---------- main loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(2.5, (now - last) / 16.67); last = now;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);

  // ring follows its target position
  ring.x += (ring.tx - ring.x) * 0.06 * dt;
  ring.y += (ring.ty - ring.y) * 0.06 * dt;
  ring.r += (ring.tr - ring.r) * 0.06 * dt;

  const tt = now * 0.0003;
  for (const f of flakes) {
    if (mode === 'fall') {
      const wind = Math.sin(tt + f.y * 0.006 + f.z * 3) * 0.45 * (0.5 + f.z);
      f.vx += (wind - f.vx) * 0.02 * dt;
      f.vy += (f.fall - f.vy) * 0.02 * dt;
      if (mouse.on) {
        const dx = mouse.x - f.x, dy = mouse.y - f.y, d = Math.hypot(dx, dy);
        const R = 240;
        if (d < R && d > 0.1) {
          const k = (1 - d / R) * (0.09 + f.z * 0.08) * dt;
          const ux = dx / d, uy = dy / d;
          f.vx += (ux - uy * 0.85) * k;      // pull in + swirl
          f.vy += (uy + ux * 0.85) * k;
          if (d < 16) { f.vx -= ux * 0.4 * dt; f.vy -= uy * 0.4 * dt; }
        }
      }
      const sp = Math.hypot(f.vx, f.vy);
      if (sp > 5) { f.vx *= 5 / sp; f.vy *= 5 / sp; }
      f.x += f.vx * dt; f.y += f.vy * dt;
      if (f.y > H + 8) { f.y = -8; f.x = Math.random() * W; f.vy = f.fall; f.vx = 0; }
      if (f.y < -40) f.y = -40;
      if (f.x < -8) f.x = W + 8; else if (f.x > W + 8) f.x = -8;
    } else {
      f.ang += f.w * dt * (reduce ? 0.3 : 1);
      const rr = ring.r + f.rOff + (reduce ? 0 : Math.sin(now * 0.0015 + f.ang * 5) * 1.5);
      let tx = ring.x + Math.cos(f.ang) * rr, ty = ring.y + Math.sin(f.ang) * rr;
      if (now - ringAt > f.delay) {
        f.vx += (tx - f.x) * 0.012 * dt; f.vy += (ty - f.y) * 0.012 * dt;
      }
      if (mouse.on) {                        // cursor ruffles the ring
        const dx = f.x - mouse.x, dy = f.y - mouse.y, d = Math.hypot(dx, dy);
        if (d < 60 && d > 0.1) { const k = (1 - d / 60) * 0.6 * dt; f.vx += dx / d * k; f.vy += dy / d * k; }
      }
      const damp = Math.pow(0.9, dt);
      f.vx *= damp; f.vy *= damp;
      f.x += f.vx * dt; f.y += f.vy * dt;
    }
  }

  // draw flakes: plain white squares, all the same size
  ctx.fillStyle = '#fff';
  for (const f of flakes) {
    if (f.fade !== undefined && f.fade < 1) { f.fade = Math.min(1, f.fade + 0.025 * dt); ctx.globalAlpha = f.fade; }
    else ctx.globalAlpha = 1;
    ctx.fillRect(Math.round(f.x - FLAKE / 2), Math.round(f.y - FLAKE / 2), FLAKE, FLAKE);
  }
  ctx.globalAlpha = 1;

  if (mode === 'ring' || groups.work.items.some(i => i.p > 0) || groups.contact.items.some(i => i.p > 0)) {
    const lp = placeLabels();
    for (const k of ['work', 'contact']) {
      placeGroup(groups[k], lp[k], now);
      drawThreads(groups[k], now);
    }
  }
  requestAnimationFrame(frame);
}

resize();
flakes.sort((a, b) => a.z - b.z);

// Let the background fish eat flakes: an eaten flake reappears above the screen
window.SNOW = {
  flakes,
  eat(f) {
    if (mode === 'ring') {
      // reappear quietly at its own spot in the ring, fading in
      const rr = ring.r + f.rOff;
      f.x = ring.x + Math.cos(f.ang) * rr; f.y = ring.y + Math.sin(f.ang) * rr;
      f.vx = f.vy = 0; f.fade = 0;
    } else {
      f.x = Math.random() * W; f.y = -10 - Math.random() * 60; f.vx = 0; f.vy = f.fall;
    }
  }
};

// Deep links: #ring, #work, #contact open the menu directly (used by "back" links)
const start = location.hash.slice(1);
if (['ring', 'work', 'contact'].includes(start)) {
  formRing();
  if (start !== 'ring') setTimeout(() => openBranch(start), 700);
} else {
  hint.style.opacity = 0;
  setTimeout(() => { if (mode === 'fall') hint.style.opacity = 0.7; }, 1800);
}
requestAnimationFrame(frame);
}
