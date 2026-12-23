'use strict';
const controls = $('#buttons'),
  cabinet = $('#arcade');
let options = [],
  selected = 0,
  previous = '',
  helpBack = 'title',
  last = 0;
const playing = () => mode === 'street' || mode === 'surf';
function startScreen() {
  session = null;
  setMode('title');
}
function pause() {
  if (mode === 'paused') {
    setMode(previous);
    return;
  }
  if (!playing()) return;
  previous = mode;
  bank();
  setMode('paused');
}
function help() {
  helpBack = mode;
  setMode('help');
}
function finish() {
  bank();
  setMode('result');
  sound.riff([440, 550, 660, 880, 1100]);
}
function choose(i) {
  if (!options[i]) return;
  sound.wake();
  sound.tone(550, 830, 0.1);
  options[i].run();
}
function setMode(next) {
  mode = next;
  keys.clear();
  message = null;
  flash = 0;
  if (wave) wave.pointer = 0;
  controls.replaceChildren();
  options = [];
  selected = next === 'rides' ? 1 : 0;
  function option(label, x, y, w, h, run) {
    const i = options.length;
    options.push({ label, x, y, w, h, run });
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', label);
    button.style.cssText =
      'left:' +
      (x / W) * 100 +
      '%;top:' +
      (y / H) * 100 +
      '%;width:' +
      (w / W) * 100 +
      '%;height:' +
      (h / H) * 100 +
      '%';
    button.onpointermove = button.onfocus = () => {
      selected = i;
    };
    button.onclick = () => choose(i);
    controls.append(button);
  }
  if (next === 'title') {
    option('START GAME', 27, 206, 235, 38, () => setMode('rides'));
    option('SURF', 27, 252, 93, 30, () => setMode('beaches'));
    option('HOW TO PLAY', 127, 252, 135, 30, help);
  }
  if (next === 'rides') {
    rides.forEach((v, i) =>
      option(v, [5, 196, 427][i], 88, [190, 229, 208][i], 253, () => startRide(i)),
    );
    option('BACK', 12, 12, 69, 27, startScreen);
  }
  if (next === 'beaches') {
    option('FIRST BEACH', 58, 166, 252, 96, () => startSurf(false));
    option('SECOND BEACH', 330, 166, 252, 96, () => startSurf(true));
    option(session ? 'CASH OUT' : 'BACK', 240, 288, 160, 28, session ? finish : startScreen);
  }
  if (next === 'paused') {
    option('RESUME', 200, 118, 240, 38, pause);
    option('HOW TO PLAY', 200, 163, 240, 34, help);
    if (previous === 'street') option('GO SURFING', 200, 205, 240, 34, () => setMode('beaches'));
    option('QUIT TO TITLE', 200, 248, 240, 34, startScreen);
  }
  if (next === 'help') option('GOT IT', 237, 303, 166, 33, () => setMode(helpBack));
  if (next === 'result') {
    option('PLAY AGAIN', 117, 282, 195, 35, () => setMode('rides'));
    option('TITLE', 328, 282, 195, 35, startScreen);
  }
  cabinet.classList.toggle('playing', playing());
  cabinet.classList.toggle('surfing', next === 'surf');
  $('#pause').hidden = !playing() && next !== 'paused';
  $('#pause').textContent = next === 'paused' ? 'Resume' : 'Pause';
  canvas.style.cursor = next === 'street' ? 'none' : 'default';
  $('#hint').textContent =
    next === 'street'
      ? touch
        ? 'Tap to throw • Ride through rings'
        : 'A D  steer    /    W S  speed    /    Click  throw    /    E  swipe    /    1–4  ammo'
      : next === 'surf'
        ? touch
          ? 'Hold left or right to carve'
          : 'A D  carve    /    Keep the marker in the green'
        : touch
          ? 'Newport, RI  •  Summer 1983'
          : 'Arrows  choose    /    Enter  select    /    Esc  back';
  if (next !== 'title') canvas.focus({ preventScroll: true });
}
function button(i) {
  const b = options[i],
    on = selected === i;
  const { x, y, w, h, label } = b;
  block(x, y + 3, w, h, ink);
  block(x, y, w, h, ink);
  block(x + 2, y + 2, w - 4, h - 4, on ? sun : '#26375b', 2);
  if (on) rect(x + 5, y + 2, w - 10, 3, '#fff995');
  write(
    label,
    x + w / 2,
    y + h * 0.52,
    h > 35 ? 25 : 19,
    on ? ink : cream,
    'center',
    0,
    'Jersey',
    w - 16,
  );
  if (on && w > 150) {
    const dx = x + 13 + round(sin(time * 6) * 2);
    poly(ink, dx, y + h / 2 - 5, dx + 6, y + h / 2, dx, y + h / 2 + 5);
  }
}
function menuActions() {
  options.forEach((_, i) => button(i));
}
function logo(txt, x, y, size, top, bottom) {
  c.save();
  c.translate(x, y);
  c.transform(1, -0.05, -0.11, 1, 0, 0);
  const shade = c.createLinearGradient(0, -size / 2, 0, size / 2);
  shade.addColorStop(0, top);
  shade.addColorStop(0.48, top);
  shade.addColorStop(0.49, bottom);
  shade.addColorStop(1, bottom);
  write(txt, 2, 7, size, ink, 'center', 11, 'Press');
  write(txt, 0, 2, size, cream, 'center', 10, 'Press');
  write(txt, 0, 0, size, shade, 'center', 7, 'Press');
  c.restore();
}
function title() {
  art('title');
  const g = c.createLinearGradient(0, 0, 327, 0);
  g.addColorStop(0, '#081232dd');
  g.addColorStop(0.6, '#0a143b9e');
  g.addColorStop(1, '#0a143b00');
  rect(0, 0, 338, H, g);
  block(26, 33, 237, 24, ink);
  write('NEWPORT, RI   /   SUMMER 1983', 145, 45, 18, mint);
  logo('TOURIST', 147, 95, 36, '#fff69c', '#ffcc22');
  logo('SEASON', 148, 144, 42, '#ff997a', '#ff4861');
  menuActions();
  write('HIGH SCORE   ' + String(best).padStart(6, '0'), 29, 317, 20, cream, 'left', 4);
}
function ridesMenu() {
  art('rides');
  write('PICK YOUR RIDE', 320, 42, 24, sun, 'center', 8, 'Press');
  button(3);
  for (let i = 0; i < 3; i++) {
    const b = options[i],
      x = b.x + b.w / 2,
      on = i === selected;
    const w = b.w - 12;
    block(x - w / 2, 285, w, 61, ink);
    block(x - w / 2 + 3, 288, w - 6, 55, on ? sun : '#223257');
    write(rides[i], x, 305, 24, on ? navy : cream);
    write(['EASY RING PICKUPS', 'TOP SPEED', 'FAST TURNS'][i], x, 328, 16, on ? navy : mint);
    if (on) {
      const y = (i ? 88 : 69) + 3 * sin(time * 5);
      block(x - 21, y - 14, 42, 24, ink);
      write('1P', x, y - 2, 19, sun);
      poly(ink, x - 15, y + 9, x + 15, y + 9, x, y + 23);
      poly(sun, x - 8, y + 8, x + 8, y + 8, x, y + 16);
    }
  }
}
function beaches() {
  art('break');
  rect(0, 0, W, H, '#07102d55');
  write(session ? 'BEACH BREAK' : 'GO SURFING', 320, 63, 28, sun, 'center', 8, 'Press');
  const subtitle = session
    ? 'SCORE  ' + session.score + '    /    ADD A SURF BONUS'
    : 'STEER BETWEEN THE FLAGS';
  write(subtitle, 320, 109, 24, cream, 'center', 5);
  for (let i = 0; i < 2; i++) {
    const b = options[i],
      x = b.x + b.w / 2,
      on = i === selected;
    block(b.x, b.y, b.w, b.h, ink);
    block(b.x + 3, b.y + 3, b.w - 6, b.h - 6, on ? sun : '#203158');
    write(i ? 'SACHUEST  /  MIDDLETOWN' : "EASTON'S  /  NEWPORT", x, 187, 16, on ? navy : mint);
    write(b.label, x, 213, 32, on ? ink : cream);
    write(i ? 'BIG SWELL   •   15 GATES' : 'MELLOW   •   10 GATES', x, 242, 18, on ? navy : sun);
  }
  button(2);
}
function instructions() {
  art('bay');
  rect(0, 0, W, H, '#051028b0');
  block(30, 14, 580, 332, ink);
  write('HOW TO PLAY', 320, 42, 19, sun, 'center', 0, 'Press');
  sprite('people', 0, 56, 65, 69, 92);
  sprite('people', 4, 331, 65, 69, 92);
  write('TOURIST  +100', 130, 91, 24, sun, 'left');
  write('Polos, cameras, boat shoes', 130, 119, 17, cream, 'left');
  write('LOCAL  -200', 409, 91, 24, mint, 'left');
  write('Skaters and surfers', 409, 119, 17, cream, 'left');
  const lines = touch
    ? [
        'Tap a person to throw. Tap an item to equip it.',
        'Hold the arrows to steer. Use Swipe near food trays.',
        'Ride through gold rings for points and power-ups.',
        'Surf between the flags. Keep the marker in green.',
      ]
    : [
        'Mouse to aim. Click or Space to throw. Use 1–4 or Q for ammo.',
        'A / D to steer. W speeds up, S brakes. E steals food from a tray.',
        'Ride through gold rings. Three Awful Awfuls earn a fourth.',
        'At the beach, use A / D to keep the marker in the green.',
      ];
  lines.forEach((l, i) => write(l, 320, 179 + i * 31, 19, i % 2 ? mint : cream));
  button(0);
}
function results() {
  art(session.routeDone ? 'hit' : 'break');
  rect(0, 0, W, H, '#09143184');
  block(97, 22, 446, 315, ink);
  write('SUMMER REPORT', 320, 55, 19, sun, 'center', 0, 'Press');
  write('SCORE   ' + session.score, 320, 101, 39, cream);
  write('HIGH SCORE   ' + best, 320, 131, 17, mint);
  const stats = [
    ['Tourists', session.tourists],
    ['Locals', session.locals],
    ['Trays swiped', session.stolen],
    ['Rings', session.rings],
    ['Surf gates', session.gates],
    ['Surf bonus', '+' + session.surfScore],
  ];
  stats.forEach(([label, num], i) => {
    const x = 131 + (i % 2) * 203,
      y = 168 + Math.floor(i / 2) * 35;
    write(label, x, y, 20, cream, 'left');
    write(num, x + 171, y, 21, sun, 'right');
  });
  menuActions();
}
function draw() {
  c.imageSmoothingEnabled = false;
  switch (mode) {
    case 'title':
      title();
      break;
    case 'rides':
      ridesMenu();
      break;
    case 'street':
      drawStreet();
      break;
    case 'beaches':
      beaches();
      break;
    case 'surf':
      drawSurf();
      break;
    case 'help':
      instructions();
      break;
    case 'paused':
      previous === 'street' ? drawStreet() : drawSurf();
      rect(0, 0, W, H, '#07122cb5');
      write('PAUSED', 320, 77, 26, sun, 'center', 7, 'Press');
      menuActions();
      break;
    case 'result':
      results();
      break;
  }
}
function tick(dt) {
  time += dt;
  if (!playing()) return;
  if (message && (message.life -= dt) <= 0) message = null;
  sound.tick(dt);
  flash = Math.max(0, flash - dt * 1.8);
  if (mode === 'street') updateStreet(dt);
  else updateSurf(dt);
}
function frame(now) {
  const dt = last ? clamp((now - last) / 1000, 0, 0.067) : 0;
  last = now;
  tick(dt);
  draw();
  requestAnimationFrame(frame);
}
function point(e) {
  const r = canvas.getBoundingClientRect();
  aim.x = clamp(((e.clientX - r.left) * W) / r.width, 0, W);
  aim.y = clamp(((e.clientY - r.top) * H) / r.height, 0, H);
}
canvas.addEventListener('pointermove', (e) => {
  point(e);
  if (mode === 'surf' && e.buttons === 1) wave.pointer = aim.x < 320 ? -1 : 1;
});
canvas.addEventListener('pointerdown', (e) => {
  point(e);
  sound.wake();
  if (mode === 'street') {
    if (e.button === 2) cycleAmmo();
    else if (aim.y > 308 && aim.x >= 392) selectAmmo(clamp(Math.floor((aim.x - 392) / 60), 0, 3));
    else if (aim.y > 242 && aim.y < 284 && abs(aim.x - 320) < 95 && snack()) swipe();
    else throwItem(aim.x, aim.y);
  } else if (mode === 'surf') {
    canvas.setPointerCapture(e.pointerId);
    wave.pointer = aim.x < 320 ? -1 : 1;
  }
});
function stopCarve() {
  if (wave) wave.pointer = 0;
}
canvas.addEventListener('pointerup', stopCarve);
canvas.addEventListener('pointercancel', stopCarve);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener(
  'wheel',
  (e) => {
    if (mode === 'street') {
      e.preventDefault();
      cycleAmmo(Math.sign(e.deltaY) || 1);
    }
  },
  { passive: false },
);
for (const b of document.querySelectorAll('[data-action]')) {
  const action = b.dataset.action;
  b.onpointerdown = (e) => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    if (action === 'grab') swipe();
    else if (action === 'cycle') cycleAmmo();
    else if (action === 'pause') pause();
    else keys.add(action);
  };
  b.onpointercancel = b.onlostpointercapture = b.onpointerup = () => keys.delete(action);
}
function mute() {
  sound.enabled = !sound.enabled;
  save('sound', sound.enabled ? 'on' : 'off');
  sound.wake();
  sound.tone(660, 880);
  updateAudio();
}
function updateAudio() {
  $('#mute').textContent = sound.enabled ? 'Sound on' : 'Sound off';
}
$('#mute').onclick = mute;
$('#pause').onclick = pause;
if (!document.fullscreenEnabled) $('#expand').hidden = true;
$('#expand').onclick = () => {
  (document.fullscreenElement ? document.exitFullscreen() : cabinet.requestFullscreen()).catch(
    () => {},
  );
};
document.addEventListener('fullscreenchange', () => {
  $('#expand').textContent = document.fullscreenElement ? 'Window' : 'Fullscreen';
});
window.addEventListener('keydown', (e) => {
  const k = e.code;
  if (mode === 'boot' || e.metaKey || e.altKey || e.ctrlKey) return;
  if (k === 'Tab') return;
  if (e.target.tagName === 'BUTTON' && ['Space', 'Enter'].includes(k) && !playing()) return;
  if (['Space', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Escape'].includes(k))
    e.preventDefault();
  if (e.repeat) return;
  keys.add(k);
  if (k === 'KeyM') return mute();
  if (k === 'KeyP' || k === 'Escape') {
    if (playing() || mode === 'paused') pause();
    else if (mode === 'help') setMode(helpBack);
    else if (mode === 'beaches' && session) finish();
    else if (mode !== 'title') startScreen();
    return;
  }
  if (mode === 'street') {
    if (k === 'Space') throwItem(aim.x, aim.y, true);
    if (k === 'KeyE') swipe();
    if (k === 'KeyQ') cycleAmmo();
    if (/^Digit[1-4]$/.test(k)) selectAmmo(Number(k.at(-1)) - 1);
  } else if (!playing()) {
    if (k === 'KeyH' && mode === 'title') help();
    if (k === 'Enter' || k === 'Space') choose(selected);
    const dir = ['ArrowRight', 'ArrowDown', 'KeyD', 'KeyS'].includes(k)
      ? 1
      : ['ArrowLeft', 'ArrowUp', 'KeyA', 'KeyW'].includes(k)
        ? -1
        : 0;
    if (dir && options.length) {
      selected = (selected + dir + options.length) % options.length;
      sound.tone(350, 400, 0.05, 0.02);
      canvas.focus({ preventScroll: true });
    }
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => {
  keys.clear();
  if (playing()) pause();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && playing()) pause();
});
loadArt()
  .then(() => {
    $('#loading').textContent = '';
    updateAudio();
    startScreen();
    requestAnimationFrame(frame);
  })
  .catch((err) => {
    console.error(err);
    $('#loading').textContent = 'Art could not load. Open index.html in the game folder.';
  });
