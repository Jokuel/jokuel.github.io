////////////////////////////////////////////////////////////////////////
//  Secret Santa randomiser — demo version of secretSanta.js (Joel Vasama)
//  Organiser lists names; everyone gets a festive codename; each person
//  types their codename to see whose Secret Santa they are.
//  The matching is one closed loop (A→B→C→…→A), so nobody draws themselves,
//  and a seed makes it reproducible (same names + seed = same matching).
//  p5 global mode: draws into #demo, messages in #msg.
////////////////////////////////////////////////////////////////////////

const CODENAMES = ['GINGERBREAD', 'SNOWMAN', 'SANTA', 'CANDY CANE', 'REINDEER', 'XMAS TREE', 'MISTLETOE', 'ELF',
  'NUTCRACKER', 'SLEIGH BELL', 'WINTER', 'STAR', 'EGGNOG', 'SNOWFLAKE', 'HOLLY', 'TINSEL', 'STOCKING',
  'ICICLE', 'PUDDING', 'SNOW GLOBE'];

let bg, snow = [], FONT;
let match = null;        // { names, codeOf: {name: code}, giftFor: {code: receiver}, pairs: [[giver, receiver]] }
let revealed = null, revealAt = 0;

const $ = id => document.getElementById(id);
const msg = $('msg');

// Seeded random numbers (mulberry32): same seed → same sequence
function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function shuffled(arr, rand) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function makeMatching() {
  const names = [...new Set($('names').value.split(/[\n,]+/).map(s => s.trim()).filter(Boolean))];
  if (names.length < 3) { msg.textContent = 'Add at least three names.'; return; }
  const seed = parseInt($('seed').value, 10) || 1;
  const rand = rng(seed);
  // one loop through a shuffled order: each person gives to the next
  const order = shuffled(names, rand);
  const pairs = order.map((g, i) => [g, order[(i + 1) % order.length]]);
  // codenames, also shuffled; numbered extras if there are more people than words
  let codes = shuffled(CODENAMES, rand);
  for (let k = 2; codes.length < names.length; k++) codes = codes.concat(CODENAMES.map(c => `${c} ${k}`));
  const codeOf = {}, giftFor = {};
  names.forEach((n, i) => { codeOf[n] = codes[i]; });
  pairs.forEach(([g, r]) => { giftFor[codeOf[g]] = r; });
  match = { names, codeOf, giftFor, pairs };
  revealed = null;

  // organiser list: hand each person their codename privately
  const list = $('codes'); list.innerHTML = '';
  names.forEach(n => { const li = document.createElement('li'); li.textContent = `${n}: ${codeOf[n]}`; list.appendChild(li); });
  const all = $('all'); all.innerHTML = '';
  pairs.forEach(([g, r]) => { const li = document.createElement('li'); li.textContent = `${g} → ${r}`; all.appendChild(li); });
  $('handout').hidden = false;
  msg.textContent = `Codenames ready for ${names.length} people. Now try one: type a codename below.`;
}

function reveal() {
  if (!match) { msg.textContent = 'Make the codenames first.'; return; }
  const code = $('code').value.trim().toUpperCase().replace(/\s+/g, ' ');
  if (match.giftFor[code]) {
    revealed = match.giftFor[code]; revealAt = millis();
    msg.textContent = '';
  } else {
    revealed = null;
    msg.textContent = 'Check you typed your codename correctly.';
  }
}

function setup() {
  const c = createCanvas(600, 420);
  c.parent('demo');
  FONT = getComputedStyle(document.documentElement).getPropertyValue('--font').trim() || 'sans-serif';
  bg = loadImage('img/niceMas.jpg');
  for (let i = 0; i < 140; i++) snow.push({ x: random(width), y: random(height), v: random(0.4, 1.4) });
  $('gen').addEventListener('click', makeMatching);
  $('reveal').addEventListener('click', reveal);
  $('code').addEventListener('keydown', e => { if (e.key === 'Enter') reveal(); });
  makeMatching();
}

function banner(txt, y, size, h) {
  textSize(size);
  const w = Math.min(width - 40, textWidth(txt) + 50);
  noStroke(); fill(0, 110, 40); rectMode(CENTER); rect(width / 2, y, w, h, 4);
  fill(220, 20, 30); textAlign(CENTER, CENTER); text(txt, width / 2, y + 2);
}

function draw() {
  textFont(FONT); rectMode(CORNER);
  if (bg && bg.width > 1) {
    const s = Math.max(width / bg.width, height / bg.height);
    imageMode(CENTER); image(bg, width / 2, height / 2, bg.width * s, bg.height * s); imageMode(CORNER);
  } else background(30);
  noStroke(); fill(0, revealed ? 120 : 150); rect(0, 0, width, height);

  // square snow, same as the rest of the site
  fill(255);
  for (const f of snow) {
    f.y += f.v; f.x += sin(frameCount * 0.01 + f.y * 0.02) * 0.3;
    if (f.y > height) { f.y = -3; f.x = random(width); }
    rect(Math.round(f.x), Math.round(f.y), 3, 3);
  }

  if (!revealed) {
    banner('Secret Santa', height / 2 - 40, 34, 64);
    rectMode(CENTER); fill(0, 170); rect(width / 2, height / 2 + 55, 440, 76, 6);
    fill(255); textAlign(CENTER, CENTER); textSize(22);
    text('Enter your codename below to see\nwhose Secret Santa you are!', width / 2, height / 2 + 55);
  } else {
    const k = constrain((millis() - revealAt) / 600, 0, 1);
    push(); translate(0, (1 - k) * 20); drawingContext.globalAlpha = k;
    banner('You are the Secret Santa of', height / 2 - 55, 24, 56);
    banner(revealed, height / 2 + 35, 44, 84);
    pop();
  }
}
