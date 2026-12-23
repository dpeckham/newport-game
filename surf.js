'use strict';
let wave;
function startSurf(hard) {
  if (!session) session = newSession();
  wave = {
    hard,
    t: 0,
    x: 0,
    v: 0,
    lean: 0,
    fall: 0,
    gateNum: 0,
    streak: 0,
    interval: hard ? 1.95 : 2.36,
    half: hard ? 0.32 : 0.45,
    course: hard
      ? [0, -0.52, 0.35, 0.66, -0.28, -0.7, 0.4, -0.45, 0.2, 0.64, -0.55, 0.22, 0.6, -0.33, 0.07]
      : [0, 0.38, 0.6, 0.09, -0.58, -0.18, 0.46, 0.21, -0.42, 0.12],
  };
  aim.x = 320;
  setMode('surf');
  sound.splash(2400, 1.2);
  sound.riff([330, 495, 660, 990]);
}
function updateSurf(dt) {
  const s = wave;
  s.t += dt;
  s.fall = Math.max(0, s.fall - dt);
  if (s.gateNum === s.course.length) {
    if (s.t > 3.8 + (s.gateNum - 1) * s.interval) finish();
    return;
  }
  const steer = axis() || s.pointer || 0;
  const flow = (s.hard ? 0.42 : 0.19) * (sin(s.t * 1.45) + 0.32 * cos(s.t * 3.7));
  s.v += ((s.fall ? 0 : steer * 1.16 + flow) - s.v) * Math.min(1, dt * 7);
  s.x += s.v * dt;
  s.lean += (s.v * 0.18 - s.lean) * dt * 5;
  if (abs(s.x) > 1.08) {
    s.fall = 0.82;
    s.streak = 0;
    s.x = 0;
    s.v = 0;
    notify('WIPEOUT!  BACK ON THE BOARD', pink, 1);
    sound.splash(4900, 0.9, 0.26);
    sound.tone(350, 64, 0.34);
  }
  if (s.t >= 2.6 + s.gateNum * s.interval) {
    const err = abs(s.x - s.course[s.gateNum++]);
    if (err < s.half && !s.fall) {
      session.gates++;
      s.streak++;
      const pts = (s.hard ? 225 : 125) + Math.min(5, s.streak - 1) * 25 + (err < 0.11 ? 75 : 0);
      session.score += pts;
      session.surfScore += pts;
      notify(
        (err < 0.11 ? 'CLEAN LINE' : s.streak >= 3 ? 'CARVE COMBO' : 'NICE TURN') + '  +' + pts,
        sun,
        0.92,
      );
      flash = 0.25;
      sound.riff([440, 660, 880 + 44 * s.streak]);
    } else if (!s.fall) {
      s.streak = 0;
      notify('MISSED THE GATE!', pink, 0.78);
      sound.tone(180, 120, 0.18);
    }
  }
}
// Water glints move towards the board, with spray breaking off the lip.
function water(s) {
  const t = s.t;
  art(s.hard ? 'sunset' : 'day', -49 - s.x * 24, -64, 746, 427);
  for (let i = 0; i < 210; i++) {
    const d = (t * 0.37 + i * 0.13745) % 1;
    const y = 163 + 209 * d * d;
    const x = (((i * 143) % 1377) - 684) * d + 320 - s.x * 110;
    const shade = ['#41dae1', '#00bccc', '#75eeed', '#285684', '#fffad6'][i % 5];
    line(x, y, x + d * 35, y - d * 7, shade, 1 + (i % 3));
  }
  const offset = (s.hard ? 5 : 93) - s.x * 40;
  const height = (s.hard ? -19 : -57) + 9 * sin(t * 1.6);
  art('curl', offset, height, 678, 430);
  for (let i = 0; i < 48; i++) {
    const age = (t * 1.55 + i * 0.635) % 1;
    const x = offset + 243 + ((i % 8) - 3) * 7 - age * 27;
    const y = height + 91 + ((i * 7) % 27) + age * age * 82;
    rect(x, y, 1 + (i % 4), 1 + (i % 4), i % 3 ? cream : '#9bebff');
  }
}
function drawSurf() {
  const s = wave,
    t = s.t;
  water(s);
  const birdX = ((t * 80 + 80) % 905) - 50;
  item(6, birdX, 91 + sin(t * 2) * 12, 83, 0.1 * sin(t * 4));
  for (let i = s.gateNum + 2; i >= s.gateNum; i--) {
    if (i >= s.course.length) continue;
    const remaining = 2.6 + i * s.interval - t;
    const k = 1 / (1 + remaining * 1.38);
    const x = 320 + (s.course[i] - s.x) * 215 * k,
      y = 151 + 141 * k;
    const w = s.half * 215 * k;
    line(x - w, y, x + w, y, '#fffbacc9', Math.max(1, 4 * k));
    for (const side of [-1, 1]) {
      const a = x + side * w;
      oval(a, y, 19 * k, 6 * k, cream);
      oval(a, y - 8 * k, 13 * k, 17 * k, ink);
      oval(a, y - 8 * k, 11 * k, 15 * k, red);
      rect(a - 11 * k, y - 10 * k, 22 * k, 6 * k, cream);
      rect(a - 1, y - 77 * k, 3, 55 * k, ink);
      poly(i === s.gateNum ? sun : mint, a, y - 79 * k, a + side * 32 * k, y - 68 * k, a, y - 56 * k);
    }
    if (i === s.gateNum) {
      poly(ink, x - 11, y - 40 * k - 8, x + 11, y - 40 * k - 8, x, y - 40 * k + 10);
      poly(mint, x - 8, y - 40 * k - 6, x + 8, y - 40 * k - 6, x, y - 40 * k + 6);
    }
  }
  c.save();
  c.translate(320, 366 + s.fall * 92);
  c.rotate(s.lean);
  sprite('board', 1, -78, -110, 156, 124);
  c.restore();
  sprite('board', 0, -12, 190 + sin(t * 3) * 9 + s.lean * 86, 214, 162);
  sprite('board', 2, 449, 203 + cos(t * 3) * 10 - s.lean * 86, 210, 157);
  for (let i = 0; i < 36; i++) {
    const d = (t * 2.5 + i * 0.29) % 1;
    const y = 350 - 55 * sin(d * PI) + (i % 17);
    rect(320 + (i % 2 ? 1 : -1) * (65 + 100 * d), y, (i % 5) + 1, (i % 5) + 1, cream);
  }
  if (s.fall) rect(0, 0, W, H, 'rgba(187,246,255,' + s.fall * 0.88 + ')');
  block(483, 9, 147, 31, ink);
  write(s.hard ? 'SECOND BEACH' : 'FIRST BEACH', 557, 24, 20, sun);
  block(202, 9, 236, 32, ink);
  write(
    'GATE ' +
      Math.min(s.gateNum + 1, s.course.length) +
      '/' +
      s.course.length +
      '   •   ' +
      s.streak +
      ' IN A ROW',
    320,
    25,
    18,
    cream,
  );
  const x = 173,
    y = 320,
    w = 294;
  block(x - 7, y - 6, w + 14, 40, ink);
  rect(x, y, w, 12, red);
  rect(x + 14, y, w - 28, 12, '#305979');
  const goal = s.course[s.gateNum] ?? 0;
  rect(320 + 127 * (goal - s.half), y, s.half * 254, 12, mint);
  const px = 320 + 127 * s.x;
  rect(px - 5, y - 3, 10, 18, ink);
  rect(px - 3, y - 2, 6, 16, cream);
  write(s.t < 5 ? 'STEER INTO THE GREEN' : 'CARVE BETWEEN THE FLAGS', 320, y + 24, 15, cream);
  hud();
}
