////////////////////////////////////////////////////////////////////////
//  Analytic vs Holistic Learning — flower categorisation demo
//  Adapted from flower.js (Joel Vasama) for the portfolio page.
//  p5 global mode: draws into #demo, messages in #msg, buttons in #ctrl.
////////////////////////////////////////////////////////////////////////

// ---------- helpers (from flower.js) ----------
// Standard normal variate (Box-Muller), redrawn until it falls in 1..5
function gaussianRandom(mean = 0, stdev = 1, typeFull = true, typeAbs = true) {
  let u = 1 - Math.random(), v = Math.random();
  let z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  let output = z * stdev + mean;
  if (typeFull) output = Math.floor(output);
  if (typeAbs) output = Math.abs(output);
  return (output >= 1 && output <= 5) ? output : gaussianRandom(mean, stdev, typeFull, typeAbs);
}
function interleave(a, b) { const out = []; for (let i = 0; i < a.length; i++) out.push(a[i], b[i]); return out; }

// ---------- stimulus parameters (slider levels 1..5) ----------
let lvl = { petal: 1, layer: 1, curve: 3, leaf: 3, bud: 3 };
let petalN, layerN, bend, leafN, budDensity;
let stimSeed = 1;
function applyLevels() {
  petalN = lvl.petal * 5 + 5;            // 10..30
  layerN = lvl.layer;
  bend = 5 / lvl.curve * (8 - lvl.curve);
  leafN = lvl.leaf;
  budDensity = lvl.bud;
}
applyLevels();

// ---------- task settings ----------
const N_LEARN = 8, N_TEST = 8;
let phase = 'intro', n = 0, cat = 'A', score = 0;

function newStimulus(ahCat) {
  const m = ahCat === 'A' ? 2 : 4;       // category means on each feature
  lvl = { petal: gaussianRandom(m, 1), layer: gaussianRandom(m, 1), curve: gaussianRandom(m, 1),
          leaf: gaussianRandom(m, 1), bud: gaussianRandom(m, 1) };
  stimSeed = Math.floor(Math.random() * 1e6);
  applyLevels(); syncSliders(); redraw();
}

// ---------- DOM ----------
const msg = document.getElementById('msg');
const ctrl = document.getElementById('ctrl');
function btn(label, fn, cls = '') {
  const b = document.createElement('button');
  b.className = 'btn ' + cls; b.textContent = label; b.addEventListener('click', fn);
  ctrl.appendChild(b); return b;
}
function say(html) { msg.innerHTML = html; }

const sliders = [['petalSlider', 'petal'], ['layerSlider', 'layer'], ['curveSlider', 'curve'], ['leafSlider', 'leaf'], ['dotSlider', 'bud']];
function syncSliders() {
  for (const [id, k] of sliders) {
    const s = document.getElementById(id); if (!s) continue;
    s.value = lvl[k]; s.nextElementSibling.textContent = lvl[k];
  }
}
for (const [id, k] of sliders) {
  const s = document.getElementById(id); if (!s) continue;
  s.addEventListener('input', () => { lvl[k] = s.valueAsNumber; s.nextElementSibling.textContent = lvl[k]; applyLevels(); redraw(); });
}

// ---------- task flow ----------
function intro() {
  phase = 'intro'; n = 0; score = 0; ctrl.innerHTML = '';
  say('Each flower belongs to category <b>A</b> or <b>B</b>. Start with eight labelled examples.');
  btn('Start', learnTrial);
}
function learnTrial() {
  ctrl.innerHTML = '';
  if (n >= N_LEARN) { n = 0; return testIntro(); }
  n++; phase = 'learn';
  cat = Math.random() < 0.5 ? 'A' : 'B'; newStimulus(cat);
  say(`Example ${n} of ${N_LEARN}: this flower is in category <b>${cat}</b>.`);
  btn('Next', learnTrial);
}
function testIntro() {
  ctrl.innerHTML = '';
  say('Now sort eight new flowers. You will see whether each answer was right.');
  btn('Begin', testTrial);
}
function testTrial() {
  ctrl.innerHTML = '';
  if (n >= N_TEST) return finish();
  n++; phase = 'test';
  cat = Math.random() < 0.5 ? 'A' : 'B'; newStimulus(cat);
  say(`Flower ${n} of ${N_TEST}: which category is it?`);
  const a = btn('A', () => choose('A', a, b), 'big');
  const b = btn('B', () => choose('B', b, a), 'big');
}
function choose(c, el, other) {
  el.disabled = other.disabled = true;
  const ok = c === cat; if (ok) score++;
  el.classList.add(ok ? 'good' : 'bad');
  el.disabled = false; el.style.pointerEvents = 'none';
  say(ok ? `Correct, it's category <b>${cat}</b>.` : `Not quite, this one is category <b>${cat}</b>.`);
  btn('Next', testTrial);
}
function finish() {
  phase = 'end';
  say(`You sorted <b>${score} of ${N_TEST}</b> flowers correctly.`);
  btn('Try again', intro);
}

// ---------- p5 ----------
function setup() {
  const c = createCanvas(400, 400);
  c.parent('demo');
  ellipseMode(CENTER);
  noLoop();
  syncSliders();
  intro();
}

// Main draw function / plotter (from flower.js; leaf placement is seeded per stimulus)
function draw() {
  randomSeed(stimSeed);
  background(255);
  stroke(0);
  const shapeX = width / 2, shapeY = (width / 2) * 0.8, mainX = width / 2, mainY = height / 3;

  // STEM
  const curveEnd = mainX;
  const bendVar = bend == 0 ? 0 : width / bend;
  const curveBend = curveEnd + bendVar;
  const uCurveY = width * 0.2, lCurveY = width * 0.55;
  noFill(); strokeWeight(6);
  bezier(mainX, mainY + uCurveY, mainX, mainY + uCurveY, curveBend, mainY + lCurveY, curveEnd, mainY + lCurveY);

  // LEAVES
  fill(255); strokeWeight(3);
  const leafSize = 0.2 + leafN * 0.01;
  const leafLocL = [], leafLocR = [], ld = 7;
  while (leafLocL.length < 4 || leafLocR.length < 4) {
    const low = 0.4 / ld, high = 0.8 / ld;
    let li = round(round(random(low, high), 2) * ld, 2);
    if (leafLocL.length < 4 && !leafLocL.includes(li)) leafLocL.push(li);
    li = round(round(random(low, high), 2) * ld, 2);
    if (leafLocR.length < 4 && !leafLocR.includes(li)) leafLocR.push(li);
  }
  const leafLoc = interleave(leafLocL, leafLocR);
  for (let l = 0; l < 8; l++) {
    const leafDist = leafLoc[l];
    const leafSharp = 65 + leafN * 15 + (leafN - 5) * 5;
    const leafRound = 35 + (6 - leafN) * 5;
    const leafX = bezierPoint(mainX, mainX, curveBend, curveEnd, leafDist);
    const leafY = bezierPoint(mainY + uCurveY, mainY + uCurveY, mainY + lCurveY, mainY + lCurveY, leafDist);
    const s = (l % 2 == 0) ? -1 : 1;
    beginShape();
    vertex(leafX, leafY);
    bezierVertex(leafX + s * leafSize * 20, leafY - leafSize * leafRound,
                 leafX + s * leafSize * 80, leafY - leafSize * leafRound,
                 leafX + s * leafSize * leafSharp, leafY);
    bezierVertex(leafX + s * leafSize * leafSharp, leafY,
                 leafX + s * leafSize * leafRound, leafY + leafSize * leafRound,
                 leafX, leafY);
    vertex(leafX, leafY);
    endShape();
  }

  // PETALS
  strokeWeight(width / 100);
  const pd = 4 * (petalN / 5);
  const petal = t => {
    push(); translate(mainX, mainY); fill(255);
    ellipse((width / 4) * cos(TWO_PI * t / pd), (width / 4) * 0.8 * sin(TWO_PI * t / pd), width / 6, width / 6);
    pop();
  };
  for (let t = 1; t < petalN; t += 2) petal(t);
  for (let t = 0; t < pd; t += 2) petal(t);

  // BODY
  fill(255);
  ellipse(mainX, mainY, shapeX, shapeY);

  // BUDS (spiral of points)
  strokeWeight(2);
  const nBud = budDensity * (width / 6);
  const budDist = 1.5 / budDensity;
  push(); translate(mainX, mainY);
  for (let i = 1; i <= nBud; i++) point(budDist * i * cos(i) + 0.2, (budDist * i * sin(i) + 0.2) * 0.8);
  pop();

  // INNER BODY (layers)
  noFill();
  const maxO = width / 25;
  for (let i = 0; i < maxO; i++) {
    const regul = i * 10;
    const d = 1 / (1 + exp(-0.5 * (i + (layerN * -(width / 120)) + 5)));
    strokeWeight(Math.max(0, 1 - d) * 0.3);
    ellipse(mainX, mainY, shapeX - regul, shapeY - regul);
  }
}
