////////////////////////////////////////////////////////////////////////
//  Vicarious Experience in Metacognition — short playable demo
//  Condensed from the full experiment (script.js, Joel Vasama) for the
//  portfolio page: one 12-stop trip with one partner. Your own feedback
//  "alarm" breaks after stop 4, as in the study; the partner's keeps working.
//  p5 global mode: draws into #demo, messages in #msg, buttons in #ctrl.
////////////////////////////////////////////////////////////////////////

// ---------- settings ----------
const N_TRIALS = 12;          // stops on this trip
const BREAK_AFTER = 4;        // own alarm breaks after this stop
const STIM_MS = 500;          // shutter open time
const FIX_MS = 1000;          // delay before shutter opens
const radius = 200;           // aperture radius
const dotSpeed = 4.74;
const numDots = 40;           // 80 / mode 2
const SKILLS = [0.25, 0.5, 0.75];

// ---------- assets ----------
let imgFish, imgPuffer, imgBoat, imgWarn, bgImage, seaImage, boatBottom;
function preload() {
  imgFish = loadImage('img/fish.png');
  imgPuffer = loadImage('img/puffer.png');
  imgBoat = loadImage('img/fishboat.png');
  imgWarn = loadImage('img/warning.png');
  bgImage = loadImage('img/steelplate.jpg');
  seaImage = loadImage('img/underDaSea.jpeg');
}

// ---------- state ----------
let centerX, centerY, sprite, dots = [];
let coherence = 0.3, stairUp = 0, stairDown = 0, direction = 0, correctKey = 'L';
let phase = 'intro', phaseAt = 0, trial = 0;
let choice = null, rodY = 0, rodUsed = false, dragging = false;
let selfLocX, sizeSelf = 1, otherLocX = 160, sizeOther = 0.6, boatX = 0;
let alarmBroken = false, selfAlarm = null, otherAlarm = null;
let me = { name: 'ME', col: '#006400' }, partner, partnerResp = [];
let rec = { selfCorrect: [], conf: [], partnerCorrect: [] };

const msg = document.getElementById('msg');
const ctrl = document.getElementById('ctrl');
const say = h => { msg.innerHTML = h; };
function clearCtrl() { ctrl.innerHTML = ''; }
function btn(label, fn, cls = '') {
  const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = label;
  b.addEventListener('click', fn); ctrl.appendChild(b); return b;
}
function shuffleArray(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function letters() { const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; return A[Math.floor(Math.random() * 26)] + A[Math.floor(Math.random() * 26)]; }
function setPhase(p) { phase = p; phaseAt = millis(); }
function contrast(c) { const k = color(c); return (0.299 * red(k) + 0.587 * green(k) + 0.114 * blue(k)) > 128 ? '#000' : '#fff'; }

// ---------- p5 ----------
function setup() {
  const c = createCanvas(1200, 600);
  c.parent('demo');
  pixelDensity(1);
  centerX = width / 2; centerY = height / 2;
  selfLocX = width - 310;
  rodY = height / 2;
  boatBottom = imgBoat.get(0, Math.round(imgBoat.height * 0.575), imgBoat.width, Math.round(imgBoat.height * 0.425));
  intro();
}

function intro() {
  setPhase('intro');
  trial = 0; coherence = 0.3; stairUp = stairDown = 0; alarmBroken = false;
  selfAlarm = otherAlarm = null; rec = { selfCorrect: [], conf: [], partnerCorrect: [] };
  const skill = random(SKILLS);
  partner = { name: letters(), col: color(random(255), random(255), random(255)).toString('#rrggbb'), skill };
  partnerResp = shuffleArray(Array(Math.round(skill * N_TRIALS)).fill(1).concat(Array(N_TRIALS - Math.round(skill * N_TRIALS)).fill(0)));
  newStimulus();
  clearCtrl();
  say(`You and your partner <b>${partner.name}</b> watch the same school of fish through the window. ` +
      `Report which way <b>most</b> fish swim, then how confident you are. Make a name tag first:`);
  const name = document.createElement('input');
  name.maxLength = 2; name.placeholder = 'Initials'; name.className = 'field small'; name.value = '';
  name.setAttribute('aria-label', 'Your initials');
  const col = document.createElement('input'); col.type = 'color'; col.value = me.col; col.className = 'swatch';
  col.setAttribute('aria-label', 'Your colour');
  name.addEventListener('input', () => { name.value = name.value.toUpperCase(); me.name = name.value || 'ME'; });
  col.addEventListener('input', () => { me.col = col.value; });
  ctrl.append(name, col);
  btn('Start trip', ready);
}

function newStimulus() {
  correctKey = random() < 0.5 ? 'L' : 'R';
  direction = correctKey === 'L' ? 180 : 0;
  sprite = random() < 0.5 ? imgFish : imgPuffer;
  dots = [];
  const nCoh = Math.round(coherence * numDots);
  const coh = new Set(); while (coh.size < nCoh) coh.add(floor(random(numDots)));
  for (let i = 0; i < numDots; i++) {
    const a = random(TWO_PI), r = radius * sqrt(random());
    dots.push({ x: centerX + r * cos(a), y: centerY + r * sin(a), ang: coh.has(i) ? radians(direction) : random(TWO_PI), flip: random() < 0.5 });
  }
}

function ready() {
  setPhase('ready'); choice = null; rodUsed = false; rodY = height / 2; selfAlarm = otherAlarm = null;
  clearCtrl();
  say(`Stop ${trial + 1} of ${N_TRIALS}. Press <b>Space</b> or the button to look at the fish.`);
  btn('Look (Space)', startTrial);
}
function startTrial() { if (phase !== 'ready') return; clearCtrl(); say('Watch the fish…'); setPhase('fix'); }

function choose(k) {
  if (phase !== 'choose') return;
  choice = k; setPhase('conf'); clearCtrl();
  say('Now set your confidence with the lever (drag it, or use ↑ / ↓), then confirm.');
  const b = btn('Confirm (Space)', confirmResp); b.id = 'confirmBtn'; b.disabled = true;
}

function confirmResp() {
  if (phase !== 'conf' || !rodUsed) return;
  const correct = choice === correctKey ? 1 : 0;
  rec.selfCorrect.push(correct); rec.conf.push(confValue());
  // 2-down / 1-up staircase on coherence (as in the study)
  if (correct) { stairUp++; stairDown = 0; } else { stairDown++; stairUp = 0; }
  if (stairUp >= 2) { coherence = max(coherence - 0.025, 0.05); stairUp = 0; }
  if (stairDown >= 1) { coherence = min(coherence + 0.025, 0.5); stairDown = 0; }
  selfAlarm = alarmBroken ? null : (correct ? color(0, 255, 0) : color(255, 0, 0));
  clearCtrl(); say(alarmBroken ? 'Response logged. Your alarm can\'t tell you anymore…' : (correct ? 'Your alarm: correct.' : 'Your alarm: wrong.'));
  setPhase('selfFb');
}

function confValue() { return constrain(100 - round(((rodY - height / 4) / (height / 2)) * 100), 0, 100); }

function partnerTurn() {
  setPhase('partner');
  say(`Now it's <b>${partner.name}</b>'s turn on the same fish…`);
}

function endTrial() {
  rec.partnerCorrect.push(partnerResp[trial]);
  trial++;
  if (trial === BREAK_AFTER && !alarmBroken) { otherAlarm = null; setPhase('broken'); clearCtrl(); say(''); return; }
  if (trial >= N_TRIALS) return rate();
  newStimulus(); ready();
}

function rate() {
  setPhase('rate'); clearCtrl();
  say('Trip done! Before we show you the numbers, rate how well each of you did on average.');
  const mk = (label, id) => {
    const w = document.createElement('label'); w.className = 'sl rate';
    w.innerHTML = `<span></span><input type="range" min="0" max="100" value="50" id="${id}"><output>50</output>`;
    w.firstChild.textContent = label;
    const r = w.querySelector('input'), o = w.querySelector('output');
    r.addEventListener('input', () => { o.textContent = r.value; });
    ctrl.appendChild(w); return r;
  };
  const rs = mk(`You (${me.name})`, 'rateSelf'), rp = mk(`Partner (${partner.name})`, 'ratePartner');
  btn('Submit ratings', () => finish(+rs.value, +rp.value));
}

function finish(rSelf, rPart) {
  setPhase('end'); clearCtrl();
  const pct = a => Math.round(100 * a.reduce((s, v) => s + v, 0) / a.length);
  const afterSelf = rec.selfCorrect.slice(BREAK_AFTER);
  say(`You rated yourself <b>${rSelf}</b> and ${partner.name} <b>${rPart}</b>.<br>` +
      `You actually got <b>${pct(rec.selfCorrect)}%</b> right (<b>${pct(afterSelf)}%</b> after your alarm broke, when you got no feedback), ` +
      `and ${partner.name} got <b>${pct(rec.partnerCorrect)}%</b> right. Average confidence: <b>${Math.round(rec.conf.reduce((s, v) => s + v, 0) / rec.conf.length)}%</b>.`);
  btn('Play again', intro);
}

// ---------- drawing (ported from the experiment) ----------
function drawPlayer(x, y, c, size, name) {
  push(); translate(x, y); scale(size); fill(c); noStroke();
  rect(0, 0, 150, 50); arc(75, 0, 150, 150, PI, 0, CHORD); ellipse(75, -150, 150, 150);
  fill(contrast(c)); textAlign(CENTER, CENTER); textSize(50); text(name, 75, -150);
  pop();
}

function drawAlarm(x, y, s, col) {
  push(); translate(x, y); scale(s);
  fill(col || 255); stroke(0); strokeWeight(5); ellipse(0, 0, 50, 50);
  strokeWeight(3); line(-20, 10, 20, 10); line(-20, -10, 20, -10); line(10, -20, 10, 20); line(-10, -20, -10, 20);
  if (col && frameCount % 30 < 15) {
    stroke(col);
    for (let i = 0; i < 12; i++) { const a = TWO_PI / 12 * i; line(cos(a) * 40, sin(a) * 40, cos(a) * 55, sin(a) * 55); }
  }
  pop();
}

function drawButton(x, y, t, label) {
  push(); translate(x, y); rectMode(CENTER); fill(169);
  if (choice === label) { stroke(255); strokeWeight(7); } else { stroke(0); strokeWeight(5); }
  rect(0, 0, 120, 60, 20); fill(255); noStroke(); textAlign(CENTER, CENTER); textSize(30); text(t, 0, 0);
  pop();
}

function drawLever() {
  const x = width / 3 * 2;
  fill(50); stroke(0); strokeWeight(5); rect(x + 20, height / 4, 20, height / 2);
  line(x + 10, height / 2, x + 50, height / 2);
  stroke(100); line(x + 30, height / 4 + 2, x + 30, height / 4 * 3 - 2);
  stroke(0); for (let t = height / 20; t < height / 2; t += height / 20) line(x + 20, height / 4 + t, x + 40, height / 4 + t);
  // rod
  const y = rodY + 37, hx = x + 30;
  stroke(130); strokeWeight(7); line(hx, y - 70, hx, y - 40);
  fill(phase === 'conf' ? color(255, 0, 0) : color(100, 0, 0)); stroke(0); strokeWeight(3); ellipse(hx, y - 70, 40, 40);
  noStroke(); fill(255); textSize(20); textAlign(LEFT, CENTER);
  text('100%', x + 50, height / 4 + 7); text('0%', x + 50, height / 4 * 3 - 7);
}

function drawProgress() {
  const bs = width / 4, bw = width / 2;
  push();
  noStroke(); fill(226, 236, 255); rect(bs, 30, bw, 40, 10); fill(24, 64, 142); rect(bs, 55, bw, 15);
  drawingContext.save(); drawingContext.beginPath(); drawingContext.rect(bs, 30, bw, 40); drawingContext.clip();
  boatX = lerp(boatX || bs, bs + (bw / N_TRIALS) * trial, 0.1);
  push(); translate(boatX - 12, 55); scale(0.6);
  image(imgBoat, -40, -80, 120, 140);
  drawPlayer(0, 0, partner.col, 0.15, partner.name); drawPlayer(20, 0, me.col, 0.15, me.name);
  image(boatBottom, -40, -1, 120, 70);
  pop();
  drawingContext.restore();
  stroke(0); strokeWeight(3);
  for (let i = 1; i < N_TRIALS; i++) line(bs + bw / N_TRIALS * i, 70, bs + bw / N_TRIALS * i, i % 5 === 0 ? 55 : 65);
  noFill(); stroke(30); strokeWeight(7); rect(bs, 30, bw, 40, 10);
  pop();
}

function stepDot(d) {
  d.x += dotSpeed * cos(d.ang); d.y += dotSpeed * sin(d.ang);
  const l = centerX - radius, r = centerX + radius, t = centerY - radius - 30, b = centerY + radius;
  if (d.x < l) { d.x = r; d.y = 2 * centerY - d.y; } else if (d.x > r) { d.x = l; d.y = 2 * centerY - d.y; }
  if (d.y < t) { d.y = b; d.x = 2 * centerX - d.x; } else if (d.y > b) { d.y = t; d.x = 2 * centerX - d.x; }
}

function overlayBox(lines, h = 360) {
  push();
  image(imgWarn, width / 2 - h / 2 - 70, height / 2 - h / 2 - 70, h + 140, h + 140);
  fill(255); stroke(0); strokeWeight(3); rect(width / 2 - h / 2, height / 2 - h / 2, h, h);
  noStroke(); fill(0); textAlign(CENTER, CENTER); textSize(20); text(lines, width / 2, height / 2);
  pop();
}

function draw() {
  const t = millis() - phaseAt;

  // phase timing
  if (phase === 'fix' && t > FIX_MS) setPhase('stim');
  else if (phase === 'stim' && t > STIM_MS) { setPhase('choose'); say('Which way were most fish swimming? Click ← / → or use the arrow keys.'); clearCtrl();
    btn('← Left', () => choose('L')); btn('Right →', () => choose('R')); }
  else if (phase === 'selfFb' && t > 900) partnerTurn();
  else if (phase === 'partner') {
    if (t > 600 && otherAlarm === null) otherAlarm = partnerResp[trial] ? color(0, 255, 0) : color(255, 0, 0);
    if (t > 2200) endTrial();
  }
  else if (phase === 'broken' && t > 2600 && !ctrl.childElementCount) {
    btn('Continue', () => { alarmBroken = true; newStimulus(); ready(); });
  }

  // scene
  image(bgImage, 0, 0, width, height);
  push(); drawingContext.save(); drawingContext.beginPath(); drawingContext.arc(centerX, centerY, radius, 0, TWO_PI); drawingContext.clip();
  image(seaImage, centerX - radius, centerY - radius, radius * 2, radius * 2);
  if (phase === 'stim') {
    for (const d of dots) {
      stepDot(d);
      push(); translate(d.x, d.y); scale(0.5); if (d.flip) scale(-1, 1); imageMode(CENTER); image(sprite, 0, 0, sprite.width * 80 / sprite.height, 80); pop();
    }
  } else {
    image(bgImage, centerX - radius, centerY - radius, radius * 2, radius * 2);   // shutter closed
    if (phase === 'fix') { stroke(255); strokeWeight(20); line(centerX, centerY - 50, centerX, centerY + 50); line(centerX - 50, centerY, centerX + 50, centerY); }
  }
  drawingContext.restore(); pop();
  noFill(); stroke(0); strokeWeight(10); ellipse(centerX, centerY, radius * 2);

  // aperture text
  noStroke(); fill(255); textAlign(CENTER, CENTER); textSize(30);
  if (phase === 'ready') text('Press SPACE to Start.', centerX, centerY);
  if (phase === 'intro') text('Fish Group Co., Ltd.', centerX, centerY);
  if (phase === 'choose') text('Fish Direction\nLeft / Right', centerX, centerY + 20);
  if (phase === 'conf') { text(`Confidence ${choice} : ${rodUsed ? confValue() + '%' : ''}`, centerX, centerY); if (rodUsed) { textSize(18); text('Press SPACE to Continue.', centerX, centerY + 45); } }
  if (phase === 'partner') text(`${partner.name}'s response...`, centerX, centerY);

  // players
  const pTurn = phase === 'partner';
  selfLocX = lerp(selfLocX, width - 310, 0.1);
  sizeSelf = lerp(sizeSelf, pTurn ? 0.6 : 1, 0.1);
  otherLocX = lerp(otherLocX, 160, 0.1);
  sizeOther = lerp(sizeOther, pTurn ? 1 : 0.6, 0.1);
  if (pTurn) { drawPlayer(selfLocX, height - 50, me.col, sizeSelf, me.name); drawPlayer(otherLocX, height - 50, partner.col, sizeOther, partner.name); }
  else { drawPlayer(otherLocX, height - 50, partner.col, sizeOther, partner.name); drawPlayer(selfLocX, height - 50, me.col, sizeSelf, me.name); }

  // controls, alarms
  drawButton(centerX - 130, height - 60, '←', 'L');
  drawButton(centerX + 130, height - 60, '→', 'R');
  drawLever();
  drawAlarm(width / 6, height / 4, 1.5, otherAlarm);
  if (alarmBroken) image(imgWarn, width - width / 6 - 75, height / 4 - 75, 150, 150);
  else {
    if (phase === 'broken' && (frameCount % 30 === 0 || !selfAlarm)) selfAlarm = color(random(255), random(255), random(255));
    drawAlarm(width - width / 6, height / 4, 1.5, selfAlarm);
  }
  noStroke(); fill(255); textSize(18); textAlign(CENTER, CENTER);
  text('Partner', width / 6, height / 4 + 70); text('You', width - width / 6, height / 4 + 70);

  if (phase === 'broken') {
    if (t < 2600) overlayBox("Oh no, what's going on with\nyour alarm...\n\nLet's try and fix it");
    else overlayBox("There, that should be better.\n\nI'm afraid we cannot fix it,\nbut we still need your responses\nand for you to evaluate others!\n\nPress Continue when ready.");
  }

  // frame + progress
  stroke(30); strokeWeight(20); noFill(); rect(10, 10, width - 20, height - 20);
  drawProgress();
}

// ---------- input ----------
function inView() { const r = document.getElementById('demo').getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }

function keyPressed() {
  if (!inView()) return;
  if (key === ' ') {
    if (phase === 'ready') startTrial();
    else if (phase === 'conf') confirmResp();
    else return;
    return false;
  }
  if (phase === 'choose' && (keyCode === LEFT_ARROW || keyCode === RIGHT_ARROW)) { choose(keyCode === LEFT_ARROW ? 'L' : 'R'); return false; }
  if (phase === 'conf' && (keyCode === UP_ARROW || keyCode === DOWN_ARROW)) {
    rodY = constrain(rodY + (keyCode === UP_ARROW ? -30 : 30), height / 4, height / 4 * 3); markRod(); return false;
  }
}

function markRod() { rodUsed = true; const b = document.getElementById('confirmBtn'); if (b) b.disabled = false; }

function onLever(mx, my) { const x = width / 3 * 2 + 30; return mx > x - 35 && mx < x + 35 && my > height / 4 - 60 && my < height / 4 * 3 + 10; }

function mousePressed() {
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  if (phase === 'ready' && dist(mouseX, mouseY, centerX, centerY) < radius) { startTrial(); return; }
  if (phase === 'choose') {
    if (dist(mouseX, mouseY, centerX - 130, height - 60) < 50) choose('L');
    else if (dist(mouseX, mouseY, centerX + 130, height - 60) < 50) choose('R');
    return;
  }
  if (phase === 'conf' && onLever(mouseX, mouseY)) { dragging = true; rodY = constrain(mouseY + 33, height / 4, height / 4 * 3); markRod(); return false; }
}
function mouseDragged() { if (dragging && phase === 'conf') { rodY = constrain(mouseY + 33, height / 4, height / 4 * 3); markRod(); return false; } }
function mouseReleased() { dragging = false; }
