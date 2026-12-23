'use strict';
// Game coordinates stay at 640 x 360, including pointer and touch input.
const $ = (s) => document.querySelector(s);
const canvas = $('canvas'),
  c = canvas.getContext('2d', { alpha: false });
const W = 640,
  H = 360,
  navy = '#0c1736',
  ink = '#070e29',
  sun = '#ffda3d',
  cream = '#fffae7',
  mint = '#53ffce',
  pink = '#ff6697',
  red = '#ff514c';
const clamp = (n, a, b) => Math.min(b, Math.max(a, n)),
  round = Math.round;
const { sin, cos, PI, abs } = Math;
const random = (a, b) => a + Math.random() * (b - a);
const touch = matchMedia('(pointer:coarse)').matches;
const keys = new Set(),
  aim = { x: 320, y: 170 };
let mode = 'boot',
  time = 0,
  session,
  flash = 0,
  message = null;
const down = (...names) => names.some((name) => keys.has(name));
const axis = () =>
  Number(down('KeyD', 'ArrowRight', 'right')) - Number(down('KeyA', 'ArrowLeft', 'left'));
const assets = {},
  sprites = {};
const sources = {
  title: 'mockups/pixel/thames-shake.png',
  hit: 'mockups/pixel/awful-hit.png',
  rides: 'mockups/pixel/ride-select.png',
  break: 'mockups/pixel/second-beach.png',
  bars: 'assets/game/bars.png',
  bay: 'assets/game/bay.png',
  board: 'assets/game/board.png',
  curl: 'assets/game/curl.png',
  day: 'assets/game/day.png',
  items: 'assets/game/items.png',
  people: 'assets/game/people.png',
  sunset: 'assets/game/sunset.png',
  throws: 'assets/game/throws.png',
  town: 'assets/game/town.png',
};

async function loadArt() {
  const fonts = ['20px Jersey', '20px Press'].map((f) => document.fonts.load(f));
  await Promise.all([
    ...fonts,
    ...Object.entries(sources).map(async ([name, url]) => {
      const img = new Image();
      img.src = url;
      await img.decode();
      assets[name] = img;
    }),
  ]);
  // Source rectangles include a few pixels of transparent padding.
  const sheet = (name, areas) => {
    const scale =
      assets[name].width /
      ({ people: 1536, town: 1536, throws: 1254, bars: 1536, board: 1672 }[name] || assets[name].width);
    sprites[name] = areas.map(([x, y, w, h]) => ({
      img: assets[name],
      x: x * scale,
      y: y * scale,
      w: w * scale,
      h: h * scale,
    }));
  };
  const grid = (cols, rows, w, h) =>
    Array.from({ length: cols * rows }, (_, i) => [(i % cols) * w, Math.floor(i / cols) * h, w, h]);
  sheet('people', grid(4, 2, 384, 512));
  sheet('throws', [
    [100, 0, 468, 584],
    [715, 78, 453, 506],
    [100, 590, 420, 664],
    [661, 590, 476, 664],
  ]);
  sheet('bars', [
    [35, 0, 1472, 450],
    [35, 504, 1472, 494],
  ]);
  sheet('town', [
    [80, 9, 394, 517],
    [576, 12, 388, 514],
    [1042, 14, 440, 512],
    [38, 548, 468, 470],
    [589, 532, 354, 484],
    [1020, 565, 492, 456],
  ]);
  sheet('items', grid(4, 2, assets.items.width / 4, assets.items.height / 2));
  sheet('board', [
    [0, 365, 535, 402],
    [535, 320, 565, 450],
    [1130, 364, 542, 403],
  ]);
}
function rect(x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(round(x), round(y), round(w), round(h));
}
function block(x, y, w, h, col, r = 3) {
  rect(x + r, y, w - 2 * r, h, col);
  rect(x, y + r, r, h - 2 * r, col);
  rect(x + w - r, y + r, r, h - 2 * r, col);
}
function line(x, y, u, v, col, w = 1) {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.stroke();
}
function poly(col, ...points) {
  c.fillStyle = col;
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) c.lineTo(round(points[i]), round(points[i + 1]));
  c.closePath();
  c.fill();
}
function oval(x, y, w, h, col) {
  c.fillStyle = col;
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, PI * 2);
  c.fill();
}
function write(
  txt,
  x,
  y,
  size,
  color = cream,
  align = 'center',
  stroke = 0,
  font = 'Jersey',
  max = 640,
) {
  c.font = size + 'px ' + font + ',monospace';
  c.textAlign = align;
  c.textBaseline = 'middle';
  if (stroke) {
    c.lineJoin = 'round';
    c.lineWidth = stroke;
    c.strokeStyle = ink;
    c.strokeText(txt, round(x), round(y), max);
  }
  c.fillStyle = color;
  c.fillText(txt, round(x), round(y), max);
}
function art(name, x = 0, y = 0, w = W, h = H) {
  c.drawImage(assets[name], round(x), round(y), round(w), round(h));
}
function sprite(name, i, x, y, w, h) {
  const s = sprites[name][i];
  c.drawImage(
    s.img,
    s.x,
    s.y,
    s.w,
    s.h,
    round(x),
    round(y),
    Math.max(1, round(w)),
    Math.max(1, round(h ?? (w * s.h) / s.w)),
  );
}
function item(i, x, y, d, rotation = 0) {
  c.save();
  c.translate(round(x), round(y));
  c.rotate(rotation);
  sprite('items', i, -d / 2, -d / 2, d, d);
  c.restore();
}
function ring(i, x, y, r, t) {
  const col = ['#ffe346', '#ff976c', '#ff678d', '#ff83b4', '#ffdf43', '#ffaf38'][i] || sun;
  const bands = [
    [1.07, ink],
    [1.02, '#ff941c'],
    [0.96, '#fff77e'],
    [0.85, col],
    [0.78, ink],
  ];
  c.save();
  c.translate(round(x), round(y));
  for (const [scale, color] of bands) {
    c.lineWidth = Math.max(1, r * 0.085);
    c.strokeStyle = color;
    c.beginPath();
    c.arc(0, 0, r * scale, 0, PI * 2);
    c.stroke();
  }
  item(i, 0, 0, r * 1.4);
  if (r > 10) {
    const a = t * 2.5;
    for (const dir of [1, -1]) {
      const u = r * 0.92 * cos(a) * dir,
        v = r * 0.92 * sin(a) * dir;
      rect(u - 1, v - r * 0.18, 3, r * 0.36, cream);
      rect(u - r * 0.12, v - 1, r * 0.24, 3, cream);
    }
  }
  c.restore();
}
function newSession(ride = 1) {
  return {
    ride,
    score: 0,
    tourists: 0,
    locals: 0,
    stolen: 0,
    rings: 0,
    streak: 0,
    bestStreak: 0,
    gates: 0,
    surfScore: 0,
    ammo: [14, 7, 3, 4],
    slot: 3,
    shakes: 0,
    pepper: false,
    boost: 0,
    routeDone: false,
  };
}
function notify(txt, col = sun, life = 1.6) {
  message = { txt, col, life };
}
function hud() {
  block(10, 9, 128, 31, ink);
  write('1P', 19, 24, 17, mint, 'left');
  const n = session.score;
  write((n < 0 ? '-' : '') + String(abs(n)).padStart(6, '0'), 129, 24, 26, n < 0 ? pink : sun, 'right');
  if (message) {
    const y = round(56 - 8 * Math.max(0, 0.25 - message.life) * 4);
    c.font = '20px Jersey';
    const w = Math.min(440, round(c.measureText(message.txt).width) + 26);
    block(320 - w / 2, y - 13, w, 26, ink);
    write(message.txt, 320, y, 20, message.col, 'center', 0, 'Jersey', w - 14);
  }
  if (flash > 0) rect(0, 0, W, H, 'rgba(255,244,170,' + flash * 0.4 + ')');
}
function readSave(key, fallback) {
  try {
    return localStorage.getItem('newport83-' + key) ?? fallback;
  } catch {
    return fallback;
  }
}
function save(key, v) {
  try {
    localStorage.setItem('newport83-' + key, v);
  } catch {}
}
let best = Number(readSave('best', 0)) || 0;
function bank() {
  if (session.score > best) {
    best = session.score;
    save('best', best);
  }
}
const sound = {
  enabled: readSave('sound', 'on') === 'on',
  wake() {
    if (!this.enabled) return;
    try {
      if (!this.ac) {
        this.ac = new AudioContext();
        const length = this.ac.sampleRate * 1.5;
        this.noise = this.ac.createBuffer(1, length, this.ac.sampleRate);
        const data = this.noise.getChannelData(0);
        for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      }
      if (this.ac.state === 'suspended') this.ac.resume();
    } catch {
      this.enabled = false;
    }
  },
  tone(f, to, d = 0.08, vol = 0.05, wave = 'square', delay = 0) {
    const ac = this.ac;
    if (!this.enabled || !ac) return;
    const t = ac.currentTime + delay,
      g = ac.createGain(),
      o = ac.createOscillator();
    o.type = wave;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.007);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + d + 0.01);
  },
  splash(f = 1200, d = 0.22, vol = 0.13) {
    const ac = this.ac;
    if (!this.enabled || !ac) return;
    const t = ac.currentTime,
      s = ac.createBufferSource(),
      b = ac.createBiquadFilter(),
      g = ac.createGain();
    s.buffer = this.noise;
    b.type = 'lowpass';
    b.frequency.setValueAtTime(f, t);
    b.frequency.linearRampToValueAtTime(180, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(b).connect(g).connect(ac.destination);
    s.start(t);
    s.stop(t + d);
  },
  riff(notes = [660, 880, 1320]) {
    notes.forEach((n, i) => this.tone(n, n, 0.155, 0.055, 'square', i * 0.074));
  },
  tick(dt) {
    if (!this.enabled || !this.ac) return;
    this.beat = (this.beat || 0) - dt;
    if (this.beat > 0) return;
    this.beat = 0.148;
    const step = (this.step = ((this.step || 0) + 1) % 32);
    const n = [146.83, 196, 220, 174.61][step >> 3];
    if (mode === 'surf' && step % 6 === 0) this.splash(1700, 1.3, 0.07);
    if (step % 2 === 0) this.tone(n * (step % 8 === 6 ? 1.5 : 1), n, 0.21, 0.044, 'triangle');
    if (step % 4 === 2) this.splash(4500, 0.09, 0.028);
    const m = [4, 0, 3, 0, 4, 4.5, 0, 3, 0, 0, 4, 5, 0, 4.5, 3, 0][step % 16];
    if (m) this.tone(n * m, n * m, 0.105, 0.012, 'square');
  },
};
