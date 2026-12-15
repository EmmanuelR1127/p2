// Boucle de jeu, rendu canvas, audio et entrées. La logique de décision est dans les autres modules.

import { W, H, GROUND, NECK_H, CHARX, SPEED, LEAD, AIR, OB_W, OB_H, JUMP_BUFFER } from './constants.js';
import { heightAt, isHit, hasPassed, obstacleX } from './physics.js';
import { BeatDetector } from './beat-detector.js';
import { TRACKS, renderTrack, encodeWav } from './tracks.js';

const cv = document.getElementById('c');
const dpr = Math.min(2, window.devicePixelRatio || 1);
cv.width = W * dpr;
cv.height = H * dpr;
const g = cv.getContext('2d');
g.scale(dpr, dpr);

const sensEl = document.getElementById('sens');
const songEl = document.getElementById('song');
const fileInput = document.getElementById('file');

// ---------- audio : on analyse le son en avance, on le joue avec LEAD secondes de retard ----------
const audio = new Audio();
audio.preload = 'auto';
let actx = null;
let analyser = null;
let freq = null;
let fdb = null;
let loB = 3;
let hiB = 6;
let url = null;

function ensureAudio() {
  if (actx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  actx = new AC();
  const src = actx.createMediaElementSource(audio);
  analyser = actx.createAnalyser();
  analyser.fftSize = 2048;
  analyser.smoothingTimeConstant = 0.2;
  const delay = actx.createDelay(3);
  delay.delayTime.value = LEAD;
  src.connect(analyser);
  src.connect(delay);
  delay.connect(actx.destination);
  freq = new Uint8Array(analyser.frequencyBinCount);
  fdb = new Float32Array(analyser.frequencyBinCount);
  const binHz = actx.sampleRate / analyser.fftSize;
  loB = Math.max(1, Math.ceil(60 / binHz));
  hiB = Math.max(loB, Math.floor(150 / binHz));
}

function safeEnsureAudio() {
  try {
    ensureAudio();
  } catch {
    songEl.textContent = '⚠ Audio indisponible sur ce navigateur.';
  }
}

function loadSource(u, name, sens) {
  if (url) URL.revokeObjectURL(url);
  url = u;
  audio.src = u;
  audio.load();
  sensEl.value = sens ?? 60;
  songEl.textContent = '♪ ' + name;
  state = 'ready';
  resetRun();
}

function handleFile(f) {
  if (!f) return;
  safeEnsureAudio();
  loadSource(URL.createObjectURL(f), f.name);
}

fileInput.addEventListener('change', (e) => {
  handleFile(e.target.files && e.target.files[0]);
  e.target.value = '';
});
document.getElementById('fileBtn').addEventListener('click', () => {
  safeEnsureAudio();
  fileInput.click();
});
addEventListener('dragover', (e) => e.preventDefault());
addEventListener('drop', (e) => {
  e.preventDefault();
  handleFile(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]);
});
audio.addEventListener('error', () => {
  if (!audio.getAttribute('src')) return;
  songEl.textContent = '⚠ Fichier illisible. Essaie un MP3, WAV ou OGG classique.';
  state = 'idle';
});

for (const btn of document.querySelectorAll('[data-track]')) {
  btn.addEventListener('click', () => {
    safeEnsureAudio();
    const cfg = TRACKS[btn.dataset.track];
    const { samples, sampleRate } = renderTrack(cfg);
    const blob = new Blob([encodeWav(samples, sampleRate)], { type: 'audio/wav' });
    loadSource(URL.createObjectURL(blob), cfg.name, 100);
  });
}

// ---------- état du jeu ----------
let state = 'idle'; // idle | ready | playing | dead | won
let score = 0;
let combo = 0;
let best = 0;
let obstacles = [];
let particles = [];
let scrollX = 0;
let jumpStart = -1;
let bufferUntil = 0;
let dead = null;
let deadAt = 0;
let bass = 0;
let energy = 0;
let eDb = -100;
const detector = new BeatDetector();

try {
  best = +localStorage.getItem('guitarRunnerBest') || 0;
} catch {
  best = 0;
}
function saveBest() {
  if (score <= best) return;
  best = score;
  try {
    localStorage.setItem('guitarRunnerBest', String(best));
  } catch {
    /* stockage indisponible : on garde le score en mémoire */
  }
}

function resetRun() {
  score = 0;
  combo = 0;
  obstacles = [];
  particles = [];
  jumpStart = -1;
  dead = null;
  detector.reset();
}

function start() {
  safeEnsureAudio();
  if (actx) actx.resume();
  if (!audio.src) return;
  resetRun();
  audio.currentTime = 0;
  const p = audio.play();
  if (p && p.catch) p.catch(() => {});
  state = 'playing';
}

function die(now) {
  state = 'dead';
  deadAt = now;
  audio.pause();
  dead = { x: CHARX, y: GROUND - heightAt(now, jumpStart), vx: -170, vy: -260, rot: 0 };
  combo = 0;
  saveBest();
  burst(CHARX, GROUND - 20, 22, '#e8365d');
}

audio.addEventListener('ended', () => {
  setTimeout(() => {
    if (state === 'playing') {
      state = 'won';
      saveBest();
    }
  }, (LEAD + 0.6) * 1000);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state === 'playing') {
    audio.pause();
    state = 'ready';
  }
});

function jump(now) {
  if (jumpStart < 0) {
    jumpStart = now;
    burst(CHARX, GROUND, 6, '#cdb79a', true);
  } else {
    bufferUntil = now + JUMP_BUFFER;
  }
}

function action() {
  const now = performance.now() / 1000;
  if (state === 'playing') jump(now);
  else if (state === 'ready' || state === 'won') start();
  else if (state === 'dead' && now - deadAt > 0.5) start();
}

addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'KeyW', 'Enter'].includes(e.code)) {
    e.preventDefault();
    if (!e.repeat) action();
  }
});
cv.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  action();
});

function burst(x, y, n, col, dust) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 40 + Math.random() * (dust ? 90 : 200);
    particles.push({
      x,
      y,
      vx: Math.cos(a) * s - (dust ? 60 : 0),
      vy: (dust ? -Math.abs(Math.sin(a)) : Math.sin(a)) * s,
      life: 0.5 + Math.random() * 0.4,
      max: 0.9,
      col,
      r: 2 + Math.random() * 2,
    });
  }
}

// ---------- mise à jour ----------
function update(now, dt) {
  energy = 0;
  eDb = -100;
  if (analyser) {
    analyser.getByteFrequencyData(freq);
    analyser.getFloatFrequencyData(fdb);
    let s = 0;
    let sd = 0;
    for (let i = loB; i <= hiB; i++) {
      s += freq[i];
      sd += Math.max(-100, fdb[i]);
    }
    energy = s / ((hiB - loB + 1) * 255);
    eDb = sd / (hiB - loB + 1);
  }
  bass += (energy - bass) * 0.25;
  scrollX += (state === 'playing' ? SPEED : SPEED * 0.25) * dt;

  if (state === 'playing') {
    if (detector.push(eDb, now, +sensEl.value)) {
      const lat = (actx && (actx.outputLatency || actx.baseLatency)) || 0;
      obstacles.push({ t: now + LEAD + lat, done: false, x: W + 30 });
    }
    if (jumpStart >= 0 && now - jumpStart >= AIR) {
      jumpStart = -1;
      burst(CHARX, GROUND, 8, '#cdb79a', true);
      if (now < bufferUntil) jump(now);
    }
    const h = heightAt(now, jumpStart);
    for (const o of obstacles) {
      o.x = obstacleX(o.t, now);
      if (!o.done && isHit(o.x, h)) {
        die(now);
        break;
      }
      if (!o.done && hasPassed(o.x)) {
        o.done = true;
        score++;
        combo++;
        burst(CHARX, GROUND - h, 10, '#f5a524');
      }
    }
    obstacles = obstacles.filter((o) => o.x > -60);
  } else if (state === 'dead' && dead) {
    dead.x += dead.vx * dt;
    dead.y += dead.vy * dt;
    dead.vy += 1500 * dt;
    dead.rot += dt * 9;
    for (const o of obstacles) o.x = obstacleX(o.t, now);
  }
  for (const p of particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 500 * dt;
    p.life -= dt;
  }
  particles = particles.filter((p) => p.life > 0);
}

// ---------- dessin ----------
function drawBackground(now) {
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#150f22');
  bg.addColorStop(1, '#07050c');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  for (const [x0, ph] of [
    [250, 0],
    [710, 2],
  ]) {
    const sw = Math.sin(now * 0.7 + ph) * 60;
    const gr = g.createLinearGradient(0, 0, 0, GROUND);
    gr.addColorStop(0, `rgba(255,190,110,${0.12 + bass * 0.28})`);
    gr.addColorStop(1, 'rgba(255,190,110,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(x0 - 14, 0);
    g.lineTo(x0 + 14, 0);
    g.lineTo(x0 + sw + 150, GROUND);
    g.lineTo(x0 + sw - 150, GROUND);
    g.closePath();
    g.fill();
  }
  if (freq) {
    const n = 48;
    const bw = W / n;
    for (let i = 0; i < n; i++) {
      const v = freq[Math.floor(((i * i) / n) * 0.9) + 1] / 255;
      const hh = v * 190 * (0.4 + 0.6 * (1 - i / n));
      g.fillStyle = `rgba(${232 - i * 2},${54 + i * 2},${93 + i * 2},.13)`;
      g.fillRect(i * bw + 2, GROUND - hh, bw - 4, hh);
    }
  }
}

function drawNeck(now) {
  g.fillStyle = '#07050c';
  g.fillRect(0, GROUND, W, H - GROUND);
  const wood = g.createLinearGradient(0, GROUND, 0, GROUND + NECK_H);
  wood.addColorStop(0, '#7a4a24');
  wood.addColorStop(0.5, '#5a3318');
  wood.addColorStop(1, '#3b2010');
  g.fillStyle = wood;
  g.fillRect(0, GROUND, W, NECK_H);
  g.strokeStyle = 'rgba(0,0,0,.18)';
  g.lineWidth = 1;
  for (let i = 0; i < 14; i++) {
    const y = GROUND + 8 + i * 8.4;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(W, y + Math.sin(i) * 3);
    g.stroke();
  }
  g.fillStyle = '#e8c58a';
  g.fillRect(0, GROUND - 3, W, 4);
  g.fillStyle = 'rgba(0,0,0,.45)';
  g.fillRect(0, GROUND + NECK_H, W, 6);

  const sp = 120;
  const k = Math.floor(scrollX / sp);
  for (let i = -1; i < 10; i++) {
    const n = k + i;
    const x = n * sp - scrollX + sp;
    if (n % 3 === 0) {
      g.fillStyle = 'rgba(245,230,200,.55)';
      g.beginPath();
      g.arc(x - sp / 2, GROUND + NECK_H / 2, 7, 0, 7);
      g.fill();
    }
    g.fillStyle = '#8f949c';
    g.fillRect(x - 2, GROUND, 5, NECK_H);
    g.fillStyle = '#e3e6ec';
    g.fillRect(x - 1, GROUND, 2, NECK_H);
  }

  for (let s = 0; s < 6; s++) {
    const y0 = GROUND + 18 + s * 17;
    const amp = bass * 3.2 * (1 + s * 0.1);
    g.strokeStyle = s < 3 ? '#c9a15a' : '#e6e6ea';
    g.lineWidth = 2.6 - s * 0.28;
    g.beginPath();
    for (let x = 0; x <= W; x += 12) {
      const y = y0 + Math.sin(x * 0.045 + now * 38 + s) * amp * Math.sin((x / W) * Math.PI);
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }
}

function drawObstacle(o) {
  const x = o.x;
  if (x === undefined || x < -40 || x > W + 40) return;
  g.save();
  g.shadowColor = '#ff3d5e';
  g.shadowBlur = 18;
  const gr = g.createLinearGradient(x - OB_W / 2, 0, x + OB_W / 2, 0);
  gr.addColorStop(0, '#a8203d');
  gr.addColorStop(0.5, '#ff6b86');
  gr.addColorStop(1, '#a8203d');
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(x - OB_W / 2, GROUND);
  g.lineTo(x - OB_W / 2, GROUND - OB_H + 8);
  g.lineTo(x, GROUND - OB_H);
  g.lineTo(x + OB_W / 2, GROUND - OB_H + 8);
  g.lineTo(x + OB_W / 2, GROUND);
  g.closePath();
  g.fill();
  g.restore();
}

function drawHero(x, y, t, air, rot) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const skin = '#f4e9d8';
  g.strokeStyle = skin;
  g.lineWidth = 6;
  const hip = [0, -22];
  const leg = (ph) => {
    let fx;
    let fy;
    if (air) {
      fx = ph ? -13 : 13;
      fy = ph ? -7 : -9;
    } else {
      const a = t * 16 + (ph ? Math.PI : 0);
      fx = 16 * Math.sin(a);
      fy = -2 - 8 * Math.max(0, Math.cos(a));
    }
    const kx = (hip[0] + fx) / 2 + 5;
    const ky = (hip[1] + fy) / 2;
    g.beginPath();
    g.moveTo(hip[0], hip[1]);
    g.lineTo(kx, ky);
    g.lineTo(fx, fy);
    g.stroke();
    g.fillStyle = '#e8365d';
    g.beginPath();
    g.ellipse(fx + 3, fy + 1, 6, 3.5, 0, 0, 7);
    g.fill();
  };
  leg(1);
  g.beginPath();
  g.moveTo(0, -22);
  g.lineTo(2, -42);
  g.stroke();
  const arm = (ph) => {
    let hx;
    let hy;
    if (air) {
      hx = ph ? -10 : 15;
      hy = ph ? -54 : -56;
    } else {
      const s = Math.sin(t * 16 + (ph ? 0 : Math.PI));
      hx = 2 + 14 * s;
      hy = -30 + 3 * Math.abs(s);
    }
    g.beginPath();
    g.moveTo(2, -40);
    g.lineTo(hx, hy);
    g.stroke();
  };
  arm(1);
  g.fillStyle = skin;
  g.beginPath();
  g.arc(3, -52, 10, 0, 7);
  g.fill();
  g.fillStyle = '#e8365d';
  g.beginPath();
  g.arc(3, -52, 10.5, Math.PI * 1.02, Math.PI * 1.98);
  g.closePath();
  g.fill();
  g.strokeStyle = '#e8365d';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(-6, -56);
  g.lineTo(-17, -54 + Math.sin(t * 18) * 3);
  g.stroke();
  g.fillStyle = '#14101c';
  g.fillRect(4, -54, 11, 5);
  leg(0);
  arm(0);
  g.restore();
}

function drawHUD() {
  g.fillStyle = '#f4e9d8';
  g.font = '700 30px system-ui,sans-serif';
  g.textAlign = 'left';
  g.fillText(String(score), 24, 48);
  g.font = '13px system-ui,sans-serif';
  g.fillStyle = '#9b8fb0';
  g.fillText('OBSTACLES FRANCHIS', 24, 66);
  if (combo >= 3) {
    g.fillStyle = '#f5a524';
    g.font = '700 18px system-ui,sans-serif';
    g.fillText('COMBO ×' + combo, 24, 92);
  }
  g.textAlign = 'right';
  g.fillStyle = '#9b8fb0';
  g.font = '13px system-ui,sans-serif';
  g.fillText('MEILLEUR  ' + best, W - 24, 40);
  g.fillStyle = 'rgba(255,255,255,.12)';
  g.fillRect(W - 124, 52, 100, 6);
  g.fillStyle = '#e8365d';
  g.fillRect(W - 124, 52, 100 * Math.min(1, bass), 6);
}

function panel(title, lines, col) {
  g.fillStyle = 'rgba(10,7,16,.78)';
  const x = 190;
  const y = 110;
  const w = 580;
  const h = 40 + lines.length * 28 + 70;
  g.beginPath();
  if (g.roundRect) g.roundRect(x, y, w, h, 18);
  else g.rect(x, y, w, h);
  g.fill();
  g.strokeStyle = col;
  g.lineWidth = 2;
  g.stroke();
  g.textAlign = 'center';
  g.fillStyle = col;
  g.font = '700 34px system-ui,sans-serif';
  g.fillText(title, W / 2, y + 58);
  g.fillStyle = '#f4e9d8';
  g.font = '17px system-ui,sans-serif';
  lines.forEach((l, i) => g.fillText(l, W / 2, y + 98 + i * 28));
}

function draw(now) {
  drawBackground(now);
  drawNeck(now);
  for (const o of obstacles) drawObstacle(o);
  if (state !== 'dead') {
    const h = heightAt(now, jumpStart);
    g.fillStyle = 'rgba(0,0,0,.35)';
    g.beginPath();
    g.ellipse(CHARX + 2, GROUND + 3, 16 - h / 14, 4, 0, 0, 7);
    g.fill();
    drawHero(CHARX, GROUND - h, now, h > 2, 0);
  } else if (dead) {
    drawHero(dead.x, dead.y, now, true, dead.rot);
  }
  for (const p of particles) {
    g.globalAlpha = Math.max(0, p.life / p.max);
    g.fillStyle = p.col;
    g.beginPath();
    g.arc(p.x, p.y, p.r, 0, 7);
    g.fill();
  }
  g.globalAlpha = 1;
  if (state === 'playing') {
    drawHUD();
  } else if (state === 'idle') {
    panel('GUITAR RUNNER', ['Importe un morceau (MP3, WAV, OGG)', 'ou lance un morceau intégré, sous le jeu.'], '#f5a524');
  } else if (state === 'ready') {
    panel('PRÊT ?', ["Espace, ↑ ou toucher l'écran pour démarrer", 'Saute par-dessus les obstacles au rythme des basses.'], '#f5a524');
  } else if (state === 'dead') {
    drawHUD();
    if (now - deadAt > 0.7) {
      panel('GAME OVER', ['Score : ' + score + '   ·   Meilleur : ' + best, 'Espace ou toucher pour rejouer'], '#e8365d');
    }
  } else if (state === 'won') {
    drawHUD();
    panel('BRAVO !', ['Morceau terminé · Score : ' + score, 'Espace ou toucher pour rejouer'], '#6bd69a');
  }
}

let last = performance.now() / 1000;
function frame() {
  const now = performance.now() / 1000;
  const dt = Math.min(0.05, now - last);
  last = now;
  update(now, dt);
  draw(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
