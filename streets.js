'use strict';
const rides = ['SKATEBOARD', 'PUCH MAXI', 'YAMAHA CHAPPY'];
const ammunition = ['DAILY NEWS', 'CLAM CAKE', 'LOBSTER', 'AWFUL AWFUL'];
const streets = ['THAMES ST.', "BOWEN'S WHARF", 'MEMORIAL BLVD.'];
const roadLength = 432,
  horizon = 141,
  eye = 1.43,
  focal = 336;
let road;
function startRide(ride) {
  session = newSession(ride);
  road = {
    clock: 0,
    distance: 0,
    x: 0,
    vx: 0,
    speed: 0,
    zone: 0,
    actors: [],
    shots: [],
    particles: [],
    pops: [],
    cool: 0,
    arm: 0,
    papers: 0,
  };
  const actor = (z, x, type, move, phase) =>
    road.actors.push({ z, x, type, move, phase, loot: type > 0 && type < 4 });
  actor(6.6, 0.35, 0, 0.14, 0);
  actor(7.4, -2.4, 4, 0.24, 0);
  actor(13, 1.15, 3, 0.32, 1);
  for (let z = 21, i = 0; z < roadLength; i++, z += random(5.6, 9.6)) {
    const type = [5, 1, 2, 0, 6, 3, 4, 0, 3, 7, 2, 1][i % 12];
    actor(z, random(-2.35, 2.35), type, type >= 4 ? 1.35 : random(0.4, 1.05), random(0, PI * 2));
    if (i % 3 === 1) actor(z + 1.1, 2.8 * (i % 2 === 1 ? -1 : 1), 4 + (i % 4), 0.7, random(0, 6));
  }
  // Rings follow a slalom, with an easy center pickup at the beginning.
  for (let i = 0, z = 17; z < roadLength - 1; i++, z += 14) {
    road.actors.push({
      ring: true,
      z,
      x: [0, -1.9, 1.5, 0, 2.65, 1, -1.7, -2.7][i % 8],
      type: [3, 4, 5, 3, 3, 5, 4][i % 7],
    });
  }
  for (let z = 19; z < roadLength; z += 7.5) {
    for (const side of [-1, 1])
      actor(z + random(0, 4), side * random(4.25, 4.77), Math.floor(random(0, 8)), 0.12, z);
  }
  aim.x = 344;
  aim.y = 166;
  setMode('street');
  sound.riff([330, 440, 550, 660]);
}
function project(o) {
  const z = o.z - road.distance,
    scale = focal / Math.max(z, 1);
  let x = o.ring ? o.x : o.x + o.move * sin(road.clock * (o.type > 3 ? 1.05 : 0.72) + o.phase);
  // Pedestrians step aside as the rider passes them.
  if (!o.ring && z < 4) {
    const side = Math.sign(x - road.x) || 1;
    x += side * Math.max(0, 2.2 - abs(x - road.x)) * (1 - clamp((z - 1.45) / 2.55, 0, 1)) ** 2;
  }
  const cx = 320 + (x - road.x) * scale,
    foot = horizon + eye * scale;
  return { o, z, x, cx, foot, scale, h: scale * 1.92 };
}
function visiblePeople() {
  return road.actors
    .filter(
      (a) => !a.ring && a.z > road.distance + 1.05 && a.z - road.distance < 28 && !a.hit && !a.pending,
    )
    .map(project)
    .filter((p) => p.cx > -15 && p.cx < 655)
    .sort((a, b) => a.z - b.z);
}
function pickTarget(x, y, assist = 0) {
  return visiblePeople().find(
    (p) =>
      abs(p.cx - x) < p.h * 0.29 + assist && y > p.foot - 0.96 * p.h - assist && y < p.foot + assist,
  );
}
function snack() {
  return visiblePeople().find(
    (p) => p.o.loot && p.z < 10 && abs(p.x - road.x) < 2.65 && p.cx > 0 && p.cx < 640,
  );
}
function swipe() {
  if (mode !== 'street') return;
  const p = snack();
  if (!p) {
    notify('PULL UP BESIDE A TRAY', cream, 1);
    return;
  }
  const a = p.o;
  a.loot = false;
  session.stolen++;
  const cake = a.type !== 2,
    lobster = a.type !== 1;
  if (cake) session.ammo[1] += 3;
  if (lobster) session.ammo[2]++;
  pop(p.cx, p.foot - 0.7 * p.h, 'YOINK!', sun);
  notify((cake ? '+3 CLAM CAKES  ' : '') + (lobster ? '+1 LOBSTER' : ''), mint);
  sound.riff([392, 659, 988]);
  if (!session.ammo[session.slot]) selectAmmo(cake ? 1 : 2);
}
function selectAmmo(i) {
  session.slot = i;
  road.arm = 0.18;
  sound.tone(370, 685, 0.06, 0.03);
}
function cycleAmmo(dir = 1) {
  for (let i = 1; i <= 4; i++) {
    const index = (session.slot + dir * i + 4) % 4;
    if (session.ammo[index]) {
      selectAmmo(index);
      return;
    }
  }
}
function throwItem(x, y, keyboard = false) {
  if (mode !== 'street' || road.cool > 0) return;
  const id = session.slot;
  if (!session.ammo[id]) {
    cycleAmmo();
    notify(
      session.ammo[session.slot]
        ? 'EMPTY!  SWITCHED TO ' + ammunition[session.slot]
        : 'EMPTY!  SWIPE A TRAY',
      pink,
      1.2,
    );
    return;
  }
  const p = pickTarget(x, y, (touch ? 9 : 3) + [0, 3, 7, 10][id] + (keyboard ? 10 : 0));
  if (p) p.o.pending = true;
  session.ammo[id]--;
  road.shots.push({
    id,
    target: p?.o,
    x,
    y,
    t: 0,
    life: p ? clamp(0.11 + p.z * 0.009, 0.12, 0.34) : 0.36,
  });
  road.cool = [0.22, 0.24, 0.42, 0.34][id];
  road.arm = 0.34;
  sound.tone([430, 300, 980, 530][id], 115, 0.17, 0.1, 'triangle');
  if (!session.ammo[id]) cycleAmmo();
}
function pop(x, y, txt, col) {
  road.pops.push({ x: clamp(x, 92, 548), y: clamp(y, 105, 245), txt, col, life: 1 });
}
function hit(shot) {
  const a = shot.target;
  if (!a) {
    session.streak = 0;
    return;
  }
  a.hit = shot.id + 1;
  a.when = road.clock;
  const p = project(a),
    x = clamp(p.cx, 35, 605),
    y = clamp(p.foot - p.h * 0.64, 95, 247);
  const local = a.type >= 4,
    points = local ? -200 : 100;
  session.score += points;
  if (local) {
    session.locals++;
    session.streak = 0;
    pop(x, y, 'LOCAL  -200', pink);
    sound.riff([245, 165, 98]);
    notify(
      ['MY MOM KNOWS YOUR MOM.', 'DUDE. I LIVE HERE.', "THAT'S MY GOOD SHIRT!", 'SEE YOU AT SCHOOL.'][
        a.type - 4
      ],
      pink,
    );
  } else {
    session.tourists++;
    session.streak++;
    session.bestStreak = Math.max(session.bestStreak, session.streak);
    pop(x, y, ['EXTRA! +100', 'CAKED! +100', 'PINCHED! +100', 'AWFUL GOOD! +100'][shot.id], sun);
    sound.riff([525, 783, 1046]);
    if (!message && session.tourists % 3 === 1) {
      notify(
        [
          'BUT THIS IS MY SUMMER HOUSE!',
          'THE CLUB WILL HEAR OF THIS!',
          'THAT WAS A RENTAL SWEATER!',
          'IS THIS THE CLIFF WALK?',
        ][Math.floor(session.tourists / 3) % 4],
        cream,
        1.4,
      );
    }
    if (session.streak % 5 === 0) {
      session.score += 250;
      notify('5 TOURISTS IN A ROW!  +250');
    }
  }
  sound.splash(shot.id === 3 ? 950 : 2400);
  const colors = [
    ['#d7e0f1', cream],
    ['#ffb432', '#ffe77c'],
    [red, sun],
    ['#ff7dae', '#ffe0ef'],
  ][shot.id];
  for (let i = 0; i < 24; i++)
    road.particles.push({
      x,
      y,
      vx: random(-125, 125),
      vy: random(-148, 22),
      size: random(2, 9),
      life: random(0.26, 0.72),
      col: colors[i % 2],
    });
}
function pickup(a) {
  a.collected = true;
  session.rings++;
  const pts = session.pepper ? 500 : 250;
  session.score += pts;
  session.pepper = false;
  let label;
  if (a.type === 4) {
    label = "DUNKIN' RUSH";
    session.boost = 3;
  }
  if (a.type === 5) {
    label = 'CHOURIÇO!  NEXT RING 2X';
    session.pepper = true;
  }
  if (a.type === 3) {
    session.shakes++;
    const free = session.shakes % 3 === 0;
    session.ammo[3] += free ? 2 : 1;
    label = free ? '4TH FREE!  +2 SHAKES' : '+1 AWFUL AWFUL  ' + (session.shakes % 3) + '/3';
  }
  notify(label + '   +' + pts, sun);
  flash = 0.36;
  sound.riff([784, 990, 1318, 1568]);
}
function updateStreet(dt) {
  const r = road,
    j = session.ride;
  r.clock += dt;
  aim.x = clamp(aim.x + dt * 277 * (Number(down('KeyL')) - Number(down('KeyJ'))), 0, W);
  aim.y = clamp(aim.y + dt * 185 * (Number(down('KeyK')) - Number(down('KeyI'))), 0, H);
  const accel = down('KeyW', 'ArrowUp') ? 1.32 : down('KeyS', 'ArrowDown', 'brake') ? 0.36 : 1;
  const target = [4.9, 6.2, 5.65][j] * accel * (session.boost > 0 ? 1.46 : 1);
  r.speed += (target - r.speed) * Math.min(1, dt * 3.2);
  r.vx += (axis() * [5.1, 4.7, 5.9][j] - r.vx) * Math.min(1, dt * [21, 11, 15][j]);
  r.x = clamp(r.x + dt * r.vx, -3.48, 3.48);
  r.distance += dt * r.speed;
  r.zone = r.distance < 150 ? 0 : r.distance < 288 ? 1 : 2;
  r.cool = Math.max(0, r.cool - dt);
  r.arm = Math.max(0, r.arm - dt);
  session.boost = Math.max(0, session.boost - dt);
  for (const a of r.actors) {
    if (!a.ring || a.collected) continue;
    const z = a.z - r.distance;
    if (z < 2.25 && z >= 0 && abs(a.x - r.x) < (j === 0 ? 1.18 : 0.97)) pickup(a);
  }
  for (const s of r.shots) {
    s.t += dt;
    if (s.t >= s.life) hit(s);
  }
  r.shots = r.shots.filter((s) => s.t < s.life);
  for (const p of r.particles) {
    p.x += dt * p.vx;
    p.y += dt * p.vy;
    p.vy += dt * 345;
    p.life -= dt;
  }
  for (const p of r.pops) {
    p.y -= dt * 48;
    p.life -= dt;
  }
  r.particles = r.particles.filter((p) => p.life > 0);
  r.pops = r.pops.filter((p) => p.life > 0);
  // Paper boxes along the route keep the player in the action.
  if (r.distance >= r.papers + 54 || (!session.ammo.some(Boolean) && r.cool === 0)) {
    r.papers = r.distance;
    session.ammo[0] += 4;
    if (!session.ammo[session.slot]) selectAmmo(0);
    if (!message) notify('PAPER ROUTE  +4 DAILY NEWS', cream, 1);
  }
  if (r.distance >= roadLength) {
    r.shots.forEach(hit);
    r.shots = [];
    session.routeDone = true;
    bank();
    setMode('beaches');
    sound.riff([392, 523, 660, 784]);
  }
}

// The ground is projected by scan line. Each row samples a fixed distance
// down the road, so bricks, kerbs and stripes move with the player.
function ground() {
  const r = road;
  if (r.zone === 2) art('day', -27 - r.x * 4, -8, 704, 304);
  else art('bay', -30 - r.x * 4, -38, 708, 265);
  for (let y = horizon + 2; y < H; y++) {
    const scale = (y - horizon) / eye,
      z = focal / scale + r.distance,
      mid = 320 - r.x * scale;
    const wharf = z >= 150 && z < 288,
      coast = z >= 288,
      wide = scale * (coast ? 4.4 : 3.87);
    const l = round(mid - wide),
      u = round(mid + wide);
    const band = Math.floor(z * 2);
    const paving = wharf ? '#cd7973' : coast ? '#676394' : '#80739d';
    const side = coast ? '#ffdf91' : '#d99181';
    const path = round(scale * 1.85);
    rect(l, y, u - l, 1, paving);
    if (l > 0 || u < 640) {
      const h = Math.max(1, round(0.16 * scale));
      for (let x of [l - path, u]) {
        rect(x, y, path, 1, band % 4 === 0 ? '#ffb192' : side);
        if (!coast)
          for (let i = 0; i < 3; i++)
            rect(x + ((i + (band % 2) * 0.5) * path) / 3, y, Math.max(1, h / 6), 1, '#ad6573');
      }
      rect(l, y, h, 1, '#f9c2a6');
      rect(u - h, y, h, 1, '#ffd8b7');
      // Only solid ground on the landward side. Behind the quays is open water.
      if (wharf || coast) {
        if (l - path > 0)
          rect(0, y, l - path, 1, coast ? (band % 5 ? '#549344' : '#68a24a') : '#80617a');
      } else if (u + path < 640) rect(u + path, y, 640 - u - path, 1, '#514266');
      if (coast) {
        const sand = round(mid + scale * 9.8);
        if (sand > u + path)
          rect(u + path, y, sand - u - path, 1, band % 6 === 0 ? '#f4bf73' : '#ffdc87');
        rect(sand, y, round(0.62 * scale), 1, '#ffeca7');
      }
      if (!coast) {
        const quay = wharf ? u + path : l - path;
        rect(quay, y, Math.max(1, 0.14 * scale), 1, '#614257');
        rect(quay + Math.max(1, 0.14 * scale), y, Math.max(1, 0.11 * scale), 1, '#facda0');
      }
    }
    if (wharf) {
      if (z % 0.4 < 0.045) rect(l, y, u - l, 1, '#9e5561');
      else
        for (let i = -5; i <= 5; i++)
          rect(
            mid + (i + (Math.floor(z / 0.4) % 2) * 0.5) * scale * 0.84,
            y,
            Math.max(1, scale * 0.024),
            1,
            '#b66467',
          );
    } else {
      if (coast && z % 6 < 3) rect(mid - scale * 0.97, y, scale * 0.12, 1, '#ffd24e');
      const d = Math.floor(z * 4);
      for (let i = 0; i < 3; i++) {
        const a = ((d * 37 + i * 83) % 150) / 20 - 3.75;
        if (z % 0.25 < 0.047)
          rect(mid + scale * a, y, scale * (0.06 + 0.06 * i), 1, coast ? '#7776ab' : '#9081aa');
      }
      if (!coast) rect(u - scale * (0.55 + sin(z * 0.48) * 0.22), y, scale * 0.64, 1, '#665c89');
    }
  }
}
// Project front elevations onto the side walls, in narrow vertical strips.
function shops(side, start, kind) {
  const s = sprites.town[kind],
    x = side * 5.58 - road.x,
    far = start + 9;
  if (far < 1.15) return;
  const ref = focal * x,
    nearX = 320 + ref / Math.max(start, 0.3),
    farX = 320 + ref / far;
  const min = Math.max(0, Math.floor(Math.min(nearX, farX))),
    max = Math.min(639, Math.ceil(Math.max(nearX, farX)));
  if (min >= max) return;
  for (let px = min; px <= max; px += 2) {
    const z = ref / (px + 0.5 - 320),
      u = clamp((z - start) / 9, 0, 0.999);
    const crop = 8 + (side === 1 ? 1 - u : u) * (s.w - 20);
    const size = focal / z;
    c.drawImage(
      s.img,
      s.x + crop,
      s.y,
      4,
      s.h,
      px,
      round(horizon - 6.43 * size),
      2,
      round(7.93 * size),
    );
  }
}
function surroundings() {
  const r = road;
  ground();
  const first = Math.floor(r.distance / 9);
  for (let i = first + 10; i >= first; i--) {
    const z = i * 9 - r.distance,
      d = i * 9;
    if (d < 288) {
      if (d >= 150 || i % 5 === 3 || i % 5 === 4) shops(-1, z, (i + 1) % 3);
      if (d < 150 || i % 4 === 1) shops(1, z, i % 3);
    }
    const k = focal / (z + 6);
    if (z + 6 < 2) continue;
    const y = horizon + eye * k;
    for (const side of [-1, 1]) {
      const water = d < 150 ? side === -1 && i % 5 < 3 : side === 1;
      const x = 320 + (side * 6.9 - r.x) * k;
      if (water && d < 288) sprite('town', 3, x - 3 * k, y - 5.5 * k, 5.6 * k, 5.6 * k);
      if ((d > 288 && side < 0) || (!water && i % 4 === 2)) {
        sprite('town', 5, x - 2.5 * k, y - 5.6 * k, k * 5.3, k * 5.6);
      }
      if (water && d >= 288) {
        const px = 320 + (side * 7.75 - r.x) * k;
        oval(px, y, 1.3 * k, 0.13 * k, '#dd994c');
        rect(px - 0.05 * k, y - 2 * k, 0.11 * k, 2 * k, navy);
        const color = [red, sun, '#159dbb'][i % 3];
        for (let j = -3; j < 3; j++) {
          const rim = (n) => [px + n * 0.44 * k, y - (1.58 - 0.041 * n * n) * k];
          poly(j % 2 ? cream : color, px, y - 2.08 * k, ...rim(j), ...rim(j + 1));
          line(...rim(j), ...rim(j + 1), navy);
        }
      }
    }
    if (i % 4 === 1 && d < 288) {
      const a = 320 - (r.x + 5.7) * k,
        b = 320 + (5.7 - r.x) * k;
      const row = horizon - 2.9 * k;
      line(a, row, b, row, navy, 1);
      for (let j = 0; j < 18; j++) {
        const u = a + ((b - a) * j) / 18;
        poly(
          [red, cream, '#1e52bd', sun][j % 4],
          u,
          row,
          u + 0.48 * k,
          row,
          u + 0.26 * k,
          row + 0.57 * k,
        );
      }
    }
    if (i % 4 === 0) {
      const x = 320 + (4.38 - r.x) * k;
      if (x < 790) {
        const sign = d < 150 ? 'THAMES ST' : d < 288 ? "BOWEN'S WHARF" : "EASTON'S BEACH";
        rect(x, y - k * 3.02, k * 0.09, k * 3.02, ink);
        block(x - 1.91 * k, y - 2.97 * k, k * 2.1, k * 0.54, cream, 2);
        block(x - 1.91 * k + 1, y - 2.97 * k + 1, k * 2.1 - 2, k * 0.54 - 2, '#086055', 2);
        if (k > 8)
          write(sign, x - 0.86 * k, y - 2.7 * k, k * 0.4, cream, 'center', 0, 'Jersey', k * 1.97);
      }
    }
  }
}
function traffic() {
  const r = road;
  const list = r.actors
    .filter((a) => a.z - r.distance > 1.05 && a.z - r.distance < 64 && !a.collected)
    .sort((a, b) => b.z - a.z);
  for (const o of list) {
    const { scale: s, cx: x, foot: y, h, z } = project(o);
    if (x < -h * 0.45 || x > W + h * 0.45) continue;
    if (o.ring) {
      oval(x, y, s * 0.48, s * 0.07, '#24174266');
      ring(o.type, x, y - (1.09 + 0.09 * sin(3 * r.clock + o.z)) * s, s * 0.48, r.clock);
      continue;
    }
    const hitTime = r.clock - o.when;
    if (o.hit && hitTime > 0.95) continue;
    const w = h * 0.75,
      hop = o.hit
        ? sin(Math.min(1, hitTime / 0.7) * PI) * h * 0.23
        : abs(sin(r.clock * 5 + o.phase)) * h * 0.02;
    oval(x, y - h * 0.025, w * 0.38, h * 0.042, '#23184c90');
    c.save();
    c.translate(round(x), round(y - hop));
    if (o.hit) {
      c.rotate(sin(hitTime * 9) * 0.21);
      c.globalAlpha = clamp((0.95 - hitTime) * 3, 0, 1);
    }
    sprite('people', o.type, -w / 2, -h, w, h);
    if (o.hit) {
      if (o.hit === 4) {
        for (let i = 0; i < 11; i++)
          oval(
            cos(i * 7) * w * 0.14,
            -h * (0.66 + 0.105 * sin(i * 3)),
            h * 0.06,
            h * 0.07,
            i % 2 ? '#ff95be' : '#ffe0ef',
          );
      } else item(o.hit - 1, 0, -h * 0.65, h * 0.42, 0.25);
    }
    c.restore();
  }
}
function rider() {
  const r = road,
    j = session.ride,
    shift = r.vx * 1.3;
  const bob = 1.3 * sin(r.distance * 3.2) + 1.7 * cos(r.distance * 1.3);
  if (j) {
    const h = j === 1 ? 176 : 190;
    sprite('bars', j - 1, -22 + shift, 376 - h + bob, 572, h);
  } else {
    c.save();
    c.translate(320 + shift, 369);
    c.rotate(r.vx * 0.036 + 0.06 * sin(r.distance));
    oval(0, -8, 43, 74, ink);
    oval(0, -7, 40, 70, '#00c8c7');
    oval(0, -6, 37, 67, '#2a2944');
    rect(-9, -69, 18, 77, sun);
    rect(-4, -70, 8, 78, red);
    for (let k of [-1, 1]) {
      rect(19 * k, -49, 4, 4, cream);
      rect(19 * k, -37, 4, 4, cream);
    }
    c.restore();
    sprite('board', 0, -15, 232 + 6 * sin(r.clock * 3), 141, 105);
  }
  const id = session.slot,
    motion = sin(Math.min(1, r.arm / 0.34) * PI);
  const h = [231, 199, 247, 226][id],
    w = (h * sprites.throws[id].w) / sprites.throws[id].h;
  c.save();
  c.translate(581 + shift + aim.x * 0.015, 392 + bob + motion * 149);
  c.rotate(0.017 * sin(r.clock * 2.8) - 0.24 * motion);
  if (session.ammo[id]) sprite('throws', id, -0.65 * w, -h, w, h);
  else sprite('board', 2, -74, -146, 141, 104);
  c.restore();
}
function streetEffects() {
  for (const shot of road.shots) {
    const t = shot.t / shot.life;
    const dest = shot.target ? project(shot.target) : null;
    const endX = dest ? dest.cx : shot.x,
      endY = dest ? dest.foot - dest.h * 0.64 : shot.y;
    item(
      shot.id,
      525 + (endX - 525) * t,
      262 + (endY - 262) * t - 70 * sin(PI * t),
      64 - 43 * t,
      t * PI * 2,
    );
  }
  for (const p of road.particles) rect(p.x, p.y, p.size, p.size, p.col);
  for (const f of road.pops) write(f.txt, f.x, f.y, 27, f.col, 'center', 5);
}
function streetHUD() {
  const r = road;
  block(476, 9, 154, 31, ink);
  write(streets[r.zone], 553, 23, 19, cream);
  rect(480, 35, 146, 3, '#425179');
  rect(480, 35, (146 * r.distance) / roadLength, 3, mint);
  block(10, 315, 140, 36, ink);
  write(rides[session.ride], 17, 327, 17, mint, 'left');
  write(round(r.speed * 2.237) + ' MPH', 17, 342, 14, cream, 'left');
  write((session.shakes % 3) + '/3', 134, 339, 15, pink, 'center');
  item(3, 113, 336, 23);
  const left = 392;
  for (let i = 0; i < 4; i++) {
    const on = session.slot === i,
      x = left + 60 * i;
    block(x, 313, 58, 38, ink);
    block(x + 2, 315, 54, 34, on ? sun : '#25365b');
    item(i, x + 18, 332, 31);
    write(session.ammo[i], x + 43, 332, 20, on ? ink : cream);
  }
  block(506, 292, 124, 22, ink);
  write(ammunition[session.slot], 568, 303, 17, sun);
  if (session.boost > 0 || session.pepper)
    write(session.boost > 0 ? 'COFFEE RUSH!' : 'NEXT RING 2X', 320, 85, 19, sun, 'center', 4);
  const s = snack();
  if (s) {
    const loot = s.o.type === 1 ? 'CAKES' : s.o.type === 2 ? 'LOBSTER' : 'BOTH';
    block(228, 251, 184, 26, ink);
    write((touch ? 'SWIPE' : '[E] SWIPE') + '  ' + loot, 320, 264, 19, sun);
  } else if (r.clock < 5) {
    block(173, 251, 294, 25, ink);
    write('PREPPIES +100    /    LOCALS -200', 320, 263, 18, cream);
  }
  const next = r.actors.find((a) => a.ring && !a.collected && a.z > r.distance);
  if (next && next.z - r.distance < 24) {
    const dx = next.x - r.x;
    const col = abs(dx) < (session.ride === 0 ? 1.18 : 0.97) ? mint : sun;
    block(230, 9, 180, 31, ink);
    write('RING', 255, 24, 16, col);
    rect(285, 23, 109, 3, '#56658b');
    oval(340 + 13 * next.x, 24, 9, 9, col);
    oval(340 + 13 * next.x, 24, 5, 5, ink);
    rect(338 + 13 * r.x, 17, 4, 14, cream);
  }
  const picked = pickTarget(aim.x, aim.y, 3 + [0, 3, 7, 10][session.slot]);
  const col = picked ? (picked.o.type >= 4 ? pink : sun) : cream;
  if (picked) {
    const local = picked.o.type >= 4;
    const x = clamp(picked.cx, 53, 587),
      y = clamp(picked.foot - picked.h - 12, 78, 198);
    block(x - 51, y - 10, 102, 20, ink);
    poly(ink, x - 6, y + 9, x + 6, y + 9, x, y + 15);
    write(local ? 'LOCAL -200' : 'TOURIST +100', x, y, 16, local ? pink : sun);
  }
  const { x, y } = aim;
  for (let d of [-1, 1]) {
    rect(x - 2, y + d * 8 - 4, 5, 9, ink);
    rect(x + d * 8 - 4, y - 2, 9, 5, ink);
    rect(x - 1, y + d * 8 - 3, 3, 7, col);
    rect(x + d * 8 - 3, y - 1, 7, 3, col);
  }
  rect(x - 1, y - 1, 3, 3, col);
  hud();
}
function drawStreet() {
  surroundings();
  traffic();
  rider();
  streetEffects();
  streetHUD();
}
