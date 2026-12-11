// Sparse background snow for inner pages (no interaction, very light).
{
const cv = document.createElement('canvas');
cv.id = 'bgsnow'; cv.setAttribute('aria-hidden', 'true');
document.body.prepend(cv);
const ctx = cv.getContext('2d');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let W, H, fl = [];
function size() {
  const d = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
  const n = Math.round(Math.min(90, W * H / 16000));
  while (fl.length < n) { const z = Math.random(); fl.push({ x: Math.random() * W, y: Math.random() * H, z, v: .15 + z * .5 }); }
  fl.length = n;
}
function tick(t) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#fff';
  for (const f of fl) {
    if (!reduce) { f.y += f.v; f.x += Math.sin(t * .0003 + f.y * .01) * .25; }
    if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; }
    ctx.globalAlpha = .45;
    ctx.fillRect(Math.round(f.x - 1), Math.round(f.y - 1), 2, 2);
  }
  requestAnimationFrame(tick);
}
addEventListener('resize', size); size(); requestAnimationFrame(tick);
// Let the background fish eat flakes: an eaten flake reappears above the screen
window.SNOW = { flakes: fl, eat(f) { f.y = -4 - Math.random() * 40; f.x = Math.random() * W; } };
}
