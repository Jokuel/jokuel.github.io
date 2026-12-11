// ---------------------------------------------------------------------
//  A little fish in the background of every page.
//  - Eats the snowflakes it swims into (they fall again from the top).
//  - Comes over to the cursor and bumps into it like a cat, rubs past,
//    circles back a few times, then loses interest for a while.
//  - Swims around menu text instead of over it, and when Work or Contact
//    opens it goes for a lap around the new links.
//  Sits above the snow but behind all text, links and buttons.
// ---------------------------------------------------------------------
{
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
const cv = document.createElement('canvas');
cv.id = 'fish'; cv.setAttribute('aria-hidden', 'true');
cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:0';
const anchor = document.getElementById('snow') || document.getElementById('bgsnow');
if (anchor) anchor.after(cv); else document.body.prepend(cv);
const ctx = cv.getContext('2d');

let W, H;
const L = 30;                                    // body length in px
const NOTICE = 160;                              // how close (px) the cursor must be before the fish notices it
const fish = { x: 0, y: 0, a: 0, v: 1, mode: 'roam', t: 0, mouth: 0, gulp: 0, wag: 0, squish: 0,
               bumps: 0, maxBumps: 3, side: 1, orbit: 0, aloofUntil: 0, rest: 0 };
const mouse = { x: 0, y: 0, seen: -1e9 };
let wander = { x: 0, y: 0, t: 0 };
let obstacles = [], tour = [];
const crumbs = [];
cv._fish = fish;                                 // handy when debugging (document.getElementById('fish')._fish)

function size() {
  const d = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
}
size();
fish.x = W * 0.2; fish.y = H * 0.7;
addEventListener('resize', size);
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; mouse.seen = performance.now(); } });
document.addEventListener('pointerleave', () => { mouse.seen = -1e9; });

// When a menu label opens links, take a lap around them
document.addEventListener('click', e => {
  const lbl = e.target.closest && e.target.closest('.lbl');
  if (!lbl || lbl.dataset.k === 'about') return;
  setTimeout(() => {
    if (lbl.getAttribute('aria-expanded') !== 'true') { tour = []; if (fish.mode === 'tour') setMode('roam'); return; }
    const rs = [...document.querySelectorAll('.lnk.live')].map(el => el.getBoundingClientRect()).filter(r => r.width);
    if (!rs.length) return;
    const p = 28;
    const x0 = Math.max(16, Math.min(...rs.map(r => r.left)) - p), x1 = Math.min(W - 16, Math.max(...rs.map(r => r.right)) + p);
    const y0 = Math.max(16, Math.min(...rs.map(r => r.top)) - p), y1 = Math.min(H - 16, Math.max(...rs.map(r => r.bottom)) + p);
    const xm = (x0 + x1) / 2, ym = (y0 + y1) / 2;
    let pts = [[x0, y0], [xm, y0], [x1, y0], [x1, ym], [x1, y1], [xm, y1], [x0, y1], [x0, ym]];
    let k = 0, best = 1e9;                       // start at the nearest point, then go all the way round
    pts.forEach(([x, y], i) => { const d = Math.hypot(x - fish.x, y - fish.y); if (d < best) { best = d; k = i; } });
    pts = pts.slice(k).concat(pts.slice(0, k + 1));
    tour = pts.map(([x, y]) => ({ x, y }));
    setMode('tour');
  }, 1100);
}, true);   // capture phase: the menu labels stop the click from bubbling

const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
function setMode(m) { fish.mode = m; fish.t = performance.now(); }

// Menu text the fish should swim around (landing page only)
function refreshObstacles() {
  obstacles = [...document.querySelectorAll('.lbl.on, .lnk.live, .centre')]
    .map(el => el.getBoundingClientRect()).filter(r => r.width && r.height);
}

// Steer toward (tx, ty), bending away from nearby text
function steer(tx, ty, turn, speed) {
  let dx = tx - fish.x, dy = ty - fish.y;
  const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
  const pad = 26;
  for (const r of obstacles) {
    const cx = Math.max(r.left, Math.min(fish.x, r.right)), cy = Math.max(r.top, Math.min(fish.y, r.bottom));
    const ox = fish.x - cx, oy = fish.y - cy, d = Math.hypot(ox, oy);
    if (d === 0) {                               // inside: head for the nearest edge
      const e = [[fish.x - r.left, -1, 0], [r.right - fish.x, 1, 0], [fish.y - r.top, 0, -1], [r.bottom - fish.y, 0, 1]].sort((a, b) => a[0] - b[0])[0];
      dx += e[1] * 3; dy += e[2] * 3;
    } else if (d < pad) {
      const k = (1 - d / pad) * 2.2; dx += ox / d * k; dy += oy / d * k;
    }
  }
  fish.a += Math.max(-turn, Math.min(turn, angDiff(fish.a, Math.atan2(dy, dx))));
  fish.v += (speed - fish.v) * 0.08;
}

function nearestFlakeAhead(range, cone) {
  const S = window.SNOW; if (!S) return null;
  let best = null, bd = range;
  for (const f of S.flakes) {
    const dx = f.x - fish.x, dy = f.y - fish.y, d = Math.hypot(dx, dy);
    if (d < bd && Math.abs(angDiff(fish.a, Math.atan2(dy, dx))) < cone) { bd = d; best = f; }
  }
  return best;
}

function eatSnow() {
  const S = window.SNOW; if (!S) return;
  const mx = fish.x + Math.cos(fish.a) * L * 0.5, my = fish.y + Math.sin(fish.a) * L * 0.5;
  for (const f of S.flakes) {
    if (Math.abs(f.x - mx) < 8 && Math.abs(f.y - my) < 8) {
      S.eat(f); fish.gulp = 1;
      cv.dataset.eaten = (+cv.dataset.eaten || 0) + 1;
      crumbs.push({ x: mx, y: my, vx: (Math.random() - 0.5) * 1.5, vy: (Math.random() - 0.5) * 1.5, life: 0.6 });
    }
  }
}

function update(now) {
  const dx = mouse.x - fish.x, dy = mouse.y - fish.y, d = Math.hypot(dx, dy);
  // only notices the cursor when it's fairly close; once interested, follows a bit further
  const notice = fish.mode === 'roam' ? NOTICE : NOTICE * 1.6;
  const interested = now - mouse.seen < 4000 && now > fish.aloofUntil && d < notice;
  const since = now - fish.t;
  let mouthTarget = 0;

  if (fish.mode === 'tour') {
    const p = tour[0];
    if (!p) { fish.aloofUntil = now + 2500; setMode('roam'); }
    else { steer(p.x, p.y, 0.09, 2.4); if (Math.hypot(p.x - fish.x, p.y - fish.y) < 22) tour.shift(); }
  }
  else if (fish.mode === 'roam' || fish.mode === 'approach') {
    fish.mode = interested ? 'approach' : 'roam';
    if (fish.mode === 'approach') {
      steer(mouse.x, mouse.y, d < 140 ? 0.12 : 0.07, d > 160 ? 2.8 : 1.4);
      if (d < L * 0.75) { setMode('bump'); fish.squish = 1; fish.bumps++; cv.dataset.bumps = (+cv.dataset.bumps || 0) + 1; }
    } else {
      const f = nearestFlakeAhead(70, 1.0);      // snack on snow along the way
      if (f) { steer(f.x, f.y, 0.06, 1.3); mouthTarget = 0.5; }
      else {
        if (now > wander.t || Math.hypot(wander.x - fish.x, wander.y - fish.y) < 40) {
          wander = { x: W * (0.1 + Math.random() * 0.8), y: H * (0.1 + Math.random() * 0.8), t: now + 4000 + Math.random() * 4000 };
        }
        steer(wander.x, wander.y, 0.03, 1.1);
      }
    }
  }
  else if (fish.mode === 'bump') {
    // head-butt: stop short, a little recoil, a squish
    fish.v = since < 120 ? -0.6 : 0.3;
    if (since > 320) {
      fish.side = Math.random() < 0.5 ? 1 : -1;
      fish.orbit = Math.atan2(fish.y - mouse.y, fish.x - mouse.x);
      fish.rest = 1100 + Math.random() * 700;
      setMode('rub');
    }
  }
  else if (fish.mode === 'rub') {
    // glide round the cursor, close enough to brush past it
    fish.orbit += 0.045 * fish.side;
    const R = 26 + Math.min(1, since / 600) * 18;
    steer(mouse.x + Math.cos(fish.orbit + 0.7 * fish.side) * R, mouse.y + Math.sin(fish.orbit + 0.7 * fish.side) * R, 0.14, 1.7);
    if (since > fish.rest || now - mouse.seen > 4000 || d > NOTICE * 2) {
      if (fish.bumps >= fish.maxBumps) {         // had enough, wander off for a bit
        fish.bumps = 0; fish.maxBumps = 2 + Math.floor(Math.random() * 3);
        fish.aloofUntil = now + 5000 + Math.random() * 5000;
        setMode('roam');
      } else setMode('approach');
    }
  }

  // mouth: open while snacking, quick snap on each gulp
  fish.gulp = Math.max(0, fish.gulp - 0.08);
  fish.mouth += (Math.max(mouthTarget, Math.sin(fish.gulp * Math.PI)) - fish.mouth) * 0.3;
  fish.squish *= 0.88;
  eatSnow();

  // swim
  fish.x += Math.cos(fish.a) * fish.v;
  fish.y += Math.sin(fish.a) * fish.v;
  fish.wag += 0.12 + Math.abs(fish.v) * 0.09;
  const m = 30;                                  // steer back from the screen edges
  if (fish.mode !== 'tour' && (fish.x < m || fish.x > W - m || fish.y < m || fish.y > H - m)) steer(W / 2, H / 2, 0.08, fish.v);
  fish.x = Math.max(-10, Math.min(W + 10, fish.x));
  fish.y = Math.max(-10, Math.min(H + 10, fish.y));
}

function drawFish() {
  const wig = Math.sin(fish.wag);
  ctx.save();
  ctx.translate(fish.x, fish.y);
  ctx.rotate(fish.a + wig * 0.06);
  ctx.scale(1 - fish.squish * 0.15, 1 + fish.squish * 0.12);
  ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; ctx.fillStyle = '#000';
  ctx.lineJoin = 'round';

  // tail (wags)
  const tx = -L * 0.5, sw = wig * 5;
  ctx.beginPath();
  ctx.moveTo(tx + 2, 0);
  ctx.lineTo(tx - L * 0.32, -L * 0.24 + sw);
  ctx.lineTo(tx - L * 0.32, L * 0.24 + sw);
  ctx.closePath(); ctx.fill(); ctx.stroke();

  // body with a mouth wedge at the front
  const gap = fish.mouth * 0.5;
  const nose = L * 0.5;
  const mx = nose - fish.mouth * L * 0.16;
  ctx.beginPath();
  ctx.moveTo(mx, 0);
  ctx.lineTo(nose * Math.cos(gap), -nose * Math.sin(gap) * 0.6);
  ctx.quadraticCurveTo(L * 0.15, -L * 0.36, tx, 0);
  ctx.quadraticCurveTo(L * 0.15, L * 0.36, nose * Math.cos(gap), nose * Math.sin(gap) * 0.6);
  ctx.closePath(); ctx.fill(); ctx.stroke();

  // fin and eye
  ctx.beginPath(); ctx.moveTo(-L * 0.05, -L * 0.2); ctx.lineTo(-L * 0.2, -L * 0.33); ctx.lineTo(-L * 0.2, -L * 0.17); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.fillRect(Math.round(L * 0.22) - 1, Math.round(-L * 0.1) - 1, 3, 3);
  ctx.restore();
}

let tick = 0;
function frame(now) {
  if (tick++ % 10 === 0) refreshObstacles();
  update(now);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#fff';
  for (let i = crumbs.length - 1; i >= 0; i--) {
    const c = crumbs[i];
    c.x += c.vx; c.y += c.vy; c.vx *= 0.92; c.vy *= 0.92; c.life -= 0.04;
    if (c.life <= 0) { crumbs.splice(i, 1); continue; }
    ctx.globalAlpha = c.life; ctx.fillRect(Math.round(c.x) - 1, Math.round(c.y) - 1, 2, 2);
  }
  ctx.globalAlpha = 1;
  drawFish();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
}
}
