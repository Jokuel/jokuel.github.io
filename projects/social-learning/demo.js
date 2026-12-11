////////////////////////////////////////////////////////////////////////
//  Adaptive Use of Social Learning Mechanisms: card task demo
//  Based on SLSscript.js (Alexandra Witt, Joel Vasama), shortened for the
//  portfolio page: one block of 5 or 10 cards, half the usual trials, the
//  same two reversal points (scaled), the same expert (picks its favourite
//  card 20% of the time when it is on offer), and reversal marking at the end.
//  Uses the tutorial images in practiceStimuli/ (the card names show if an
//  image is missing). Plain DOM, no p5 needed. Draws into #demo, messages in
//  #msg, buttons in #ctrl.
////////////////////////////////////////////////////////////////////////
(() => {
'use strict';
const IMG = 'practiceStimuli/';
const CARDS = ['alligator', 'apricot', 'partyhat', 'porsche', 'sand', 'tomato01', 'umbrella04', 'waterlily', 'yarn', 'zucchini01'];
const NAMES = { alligator: 'alligator', apricot: 'apricot', partyhat: 'party hat', porsche: 'Porsche', sand: 'sand',
                tomato01: 'tomato', umbrella04: 'umbrella', waterlily: 'water lily', yarn: 'yarn', zucchini01: 'zucchini' };
// study: 5 cards → 50 trials, reversals at 33 & 45; 10 cards → 100 trials, reversals at 75 & 95
const DESIGN = { 5: { trials: 25, sw: [17, 23] }, 10: { trials: 50, sw: [38, 48] } };
const EPS = 0.2;                    // how often the expert picks its favourite instead of the best

const stage = document.getElementById('demo');
const msg = document.getElementById('msg');
const ctrl = document.getElementById('ctrl');
const showPts = document.getElementById('showPoints');
const showRank = document.getElementById('showRanking');

let N, nTrials, switches, ranking, original, fave, trial, inv, score, phase = 'setup';
let expert = [], expertPick = -1, part = [], selected = -1, marks = new Set();

const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
function btn(label, fn) { const b = el('button', 'btn'); b.type = 'button'; b.textContent = label; b.addEventListener('click', fn); ctrl.appendChild(b); return b; }

// a card face: the image, or its name if the image can't be found
function face(name, tag = 'div') {
  const c = el(tag, 'sls-card');
  if (tag === 'button') c.type = 'button';
  const img = el('img'); img.className = 'sls-img'; img.alt = NAMES[name] || name; img.src = IMG + name + '.jpg';
  c.appendChild(img); watchImg(img);
  return c;
}
function watchImg(img) {
  const fail = () => { const s = el('span', 'fallback'); s.textContent = img.alt; img.replaceWith(s); };
  if (img.complete && img.naturalWidth === 0 && img.src) fail(); else img.addEventListener('error', fail, { once: true });
}
function arrow(inverted) {
  const wrap = el("div"); wrap.style.width = "100%";
  const img = el('img', 'sls-arrow'); img.src = IMG + (inverted ? 'value_arrow_inv.png' : 'value_arrow.png');
  img.alt = inverted ? 'Value decreases from left to right' : 'Value increases from left to right';
  img.addEventListener('error', () => {
    const fb = el('div', 'sls-arrow-fb', inverted ? '<span class="lo">high value</span><span class="hi">low value</span>' : '<span class="lo">low value</span><span class="hi">high value</span>');
    img.replaceWith(fb);
  }, { once: true });
  wrap.appendChild(img); return wrap;
}
function rankRow(names) { const r = el('div', 'sls-rank' + (names.length > 6 ? ' ten' : '')); names.forEach(n => r.appendChild(face(n))); return r; }

// ---------- flow ----------
function setup() {
  phase = 'setup'; stage.innerHTML = ''; ctrl.innerHTML = '';
  const s = el('div', 'sls');
  s.appendChild(el('p', 'sls-text', 'In the study, blocks use either 5 or 10 different cards. Pick one to play:'));
  stage.appendChild(s);
  msg.textContent = '';
  btn('5 cards', () => start(5)); btn('10 cards', () => start(10));
}

function start(n) {
  N = n; ({ trials: nTrials, sw: switches } = DESIGN[n]);
  ranking = shuffle(CARDS.slice()).slice(0, n);          // index = value, low → high
  original = ranking.slice();
  fave = 1 + Math.floor(Math.random() * (n - 2));         // the expert's favourite: never the lowest or highest
  trial = 0; inv = 0; score = 0; marks = new Set();
  stage.innerHTML = ''; ctrl.innerHTML = '';
  stage.appendChild(el('p', 'sls-text', `There will be <b>${n}</b> different cards in this ranking, over ${nTrials} trials.`));
  msg.innerHTML = 'Each card has a hidden value. The expert knows the ranking and will usually choose the best card it is shown. Pick the best card you are offered.';
  btn('Start', next);
}

function next() {
  ctrl.innerHTML = '';
  if (trial >= nTrials) return blockEnd();
  trial++;
  if (switches.includes(trial)) { ranking.reverse(); inv++; }
  // expert: three different cards; best one, or its favourite 20% of the time when it's among them
  expert = shuffle([...Array(N).keys()]).slice(0, 3);
  const best = Math.max(...expert);
  expertPick = (Math.random() < EPS && expert.includes(fave)) ? fave : best;
  // participant: the expert's pick plus two cards the expert didn't see
  const rest = shuffle([...Array(N).keys()].filter(i => !expert.includes(i))).slice(0, 2);
  part = shuffle([expertPick, ...rest]);
  selected = -1; phase = 'choose';
  draw();
  msg.textContent = '';
}

function draw(feedback) {
  stage.innerHTML = '';
  const s = el('div', 'sls');
  const bar = el('div', 'sls-bar'); const fill = el('div', 'sls-fill'); fill.style.width = ((trial - 1) / nTrials * 100) + '%'; bar.appendChild(fill);
  s.appendChild(bar);
  s.appendChild(el('div', 'sls-label', 'Expert'));
  const er = el('div', 'sls-row');
  expert.forEach(v => { const c = face(ranking[v]); if (v === expertPick) c.classList.add('expert'); er.appendChild(c); });
  s.appendChild(er);
  s.appendChild(el('p', 'sls-text', 'This is what the expert chose, now please make your choice!'));
  s.appendChild(el('div', 'sls-label', 'You'));
  const yr = el('div', 'sls-row');
  part.forEach((v, i) => {
    const c = face(ranking[v], 'button');
    c.setAttribute('aria-label', `Card ${i + 1}: ${NAMES[ranking[v]]}`);
    if (feedback) {
      if (v === Math.max(...part)) c.classList.add('best');
      else if (i === selected) c.classList.add('wrong');
      c.disabled = true;
    } else if (i === selected) c.classList.add('sel');
    c.addEventListener('click', () => pick(i));
    yr.appendChild(c);
  });
  s.appendChild(yr);
  s.appendChild(el('div', 'sls-keys', selected < 0 ? '<kbd>←</kbd><kbd>↓</kbd><kbd>→</kbd> or click to choose' : '<kbd>Space</kbd> or click again to confirm'));
  if (showRank && showRank.checked) {
    s.appendChild(el('div', 'sls-label', 'Hidden ranking right now (low → high)'));
    s.appendChild(rankRow(ranking));
  }
  stage.appendChild(s);
}

function pick(i) {
  if (phase !== 'choose') return;
  if (selected === i) return confirm();
  selected = i; draw();
  stage.querySelectorAll('.sls-row')[1].children[i].focus();
}

function confirm() {
  if (phase !== 'choose' || selected < 0) return;
  const ok = part[selected] === Math.max(...part);
  if (ok) score++;
  if (showPts && showPts.checked) {
    phase = 'feedback'; draw(true);
    msg.textContent = ok ? 'You scored 1 point!' : `0 points. Your best card was the ${NAMES[ranking[Math.max(...part)]]}.`;
    btn('Next', next).focus();
  } else next();
}

function blockEnd() {
  phase = 'mark'; stage.innerHTML = ''; ctrl.innerHTML = '';
  const s = el('div', 'sls');
  s.appendChild(el('p', 'sls-text', `You chose the best card <b>${Math.round(score / nTrials * 100)}%</b> of the time.`));
  s.appendChild(el('p', 'sls-text', 'This was the original ranking of cards in this block. Remember to also consider it reversed!'));
  s.appendChild(rankRow(original));
  s.appendChild(arrow(false));
  s.appendChild(el('p', 'sls-text', 'Please mark where you believe reversals occurred. You can remove a marker by clicking it again.'));
  const bar = el('div', 'sls-markbar'); bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Trials in this block, click to mark reversals');
  bar.addEventListener('click', e => {
    if (phase !== 'mark') return;
    const r = bar.getBoundingClientRect();
    const seg = Math.min(nTrials - 1, Math.max(0, Math.floor((e.clientX - r.left) / r.width * nTrials)));
    marks.has(seg) ? marks.delete(seg) : marks.add(seg);
    drawMarks(bar);
  });
  s.appendChild(bar);
  stage.appendChild(s);
  msg.textContent = '';
  btn('Done', () => reveal(bar));
}

function drawMarks(bar, truth) {
  bar.querySelectorAll('.sls-marker,.sls-truth').forEach(m => m.remove());
  marks.forEach(seg => { const m = el('div', 'sls-marker'); m.style.left = (seg / nTrials * 100) + '%'; bar.appendChild(m); });
  if (truth) switches.forEach(t => { const m = el('div', 'sls-truth'); m.style.left = ((t - 1) / nTrials * 100) + '%'; bar.appendChild(m); });
}

function reveal(bar) {
  phase = 'done'; drawMarks(bar, true); ctrl.innerHTML = '';
  bar.insertAdjacentElement('afterend', el('div', 'sls-legend', '<i style="background:#e3342f"></i>your markers<i style="background:#fff"></i>actual reversals'));
  msg.innerHTML = `The ranking reversed before trials <b>${switches[0]}</b> and <b>${switches[1]}</b>. You placed ${marks.size} marker${marks.size === 1 ? '' : 's'}.`;
  btn('Play again', setup);
}

// ---------- keyboard: arrows choose, Space confirms (only while the task is on screen) ----------
function inView() { const r = stage.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }
document.addEventListener('keydown', e => {
  const a = document.activeElement;
  const typing = a && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && !['checkbox', 'radio'].includes(a.type)));
  if (phase !== 'choose' || !inView() || typing) return;
  const map = { ArrowLeft: 0, ArrowUp: 1, ArrowDown: 1, ArrowRight: 2 };
  if (e.key in map) { e.preventDefault(); selected = map[e.key]; draw(); }
  else if (e.key === ' ' && selected >= 0) { e.preventDefault(); confirm(); }
});
if (showRank) showRank.addEventListener('change', () => { if (phase === 'choose' || phase === 'feedback') draw(phase === 'feedback'); });

// images in the gallery mock-ups also fall back to names if missing
document.querySelectorAll('img.sls-img').forEach(watchImg);
document.querySelectorAll('img.sls-arrow').forEach(img => {
  const swap = () => { const fb = el('div', 'sls-arrow-fb', img.dataset.inv ? '<span class="lo">high value</span><span class="hi">low value</span>' : '<span class="lo">low value</span><span class="hi">high value</span>'); img.replaceWith(fb); };
  if (img.complete && img.naturalWidth === 0) swap(); else img.addEventListener('error', swap, { once: true });
});

setup();
})();
