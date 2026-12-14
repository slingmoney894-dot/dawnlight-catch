// Painting Glassmere: dawn sky, layered hills, the dock and angler, water
// with light in it, and fish drawn from their species markings so a Lantern
// Perch never looks like an Ink Eel. Everything is canvas shapes — no images.
import { SPOTS, VIEW, WATER_Y } from './config.js';
import { MODE, rodTip } from './world.js';
import { clamp, lerp } from './random.js';

const W = VIEW.sceneWidth;
const H = VIEW.height;

function skyPalette(dayT) {
  // dawn -> morning -> afternoon -> dusk, as three-stop gradients
  const stops = [
    { t: 0, top: '#2c3a67', mid: '#c96f5a', low: '#f7c873', sun: '#ffd98a', water: '#1d4e5e', deep: '#0d2c3d' },
    { t: 0.3, top: '#4a90c4', mid: '#9fd0e8', low: '#e8f3e2', sun: '#fff3c4', water: '#1f6f7a', deep: '#0f3d4a' },
    { t: 0.65, top: '#3f7fb8', mid: '#a8cfe0', low: '#f2e3ba', sun: '#ffedb0', water: '#1c6572', deep: '#0d3644' },
    { t: 1, top: '#33254f', mid: '#b8526b', low: '#f59a56', sun: '#ffb066', water: '#274a63', deep: '#122636' },
  ];
  let a = stops[0], b = stops[stops.length - 1];
  for (let i = 0; i < stops.length - 1; i++) {
    if (dayT >= stops[i].t && dayT <= stops[i + 1].t) { a = stops[i]; b = stops[i + 1]; break; }
  }
  const t = clamp((dayT - a.t) / Math.max(0.0001, b.t - a.t), 0, 1);
  const mix = (c1, c2) => {
    const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
    const [r1, g1, b1] = p(c1), [r2, g2, b2] = p(c2);
    return `rgb(${Math.round(lerp(r1, r2, t))},${Math.round(lerp(g1, g2, t))},${Math.round(lerp(b1, b2, t))})`;
  };
  return { top: mix(a.top, b.top), mid: mix(a.mid, b.mid), low: mix(a.low, b.low),
    sun: mix(a.sun, b.sun), water: mix(a.water, b.water), deep: mix(a.deep, b.deep) };
}

export function drawFish(ctx, x, y, size, species, dir = 1, angle = 0, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(dir * size, size);
  ctx.globalAlpha = alpha;
  const L = 46; // body half-length at size 1
  // tail
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.82, 0);
  ctx.quadraticCurveTo(-L * 1.35, -L * 0.55, -L * 1.28, -L * 0.08);
  ctx.quadraticCurveTo(-L * 1.18, 0, -L * 1.28, L * 0.42);
  ctx.quadraticCurveTo(-L * 1.3, L * 0.6, -L * 0.82, 0);
  ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -L * 0.42, 0, L * 0.42);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.62, species.body);
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-L, 0);
  ctx.quadraticCurveTo(-L * 0.3, -L * 0.52, L * 0.45, -L * 0.34);
  ctx.quadraticCurveTo(L * 0.95, -L * 0.16, L, 0);
  ctx.quadraticCurveTo(L * 0.95, L * 0.2, L * 0.4, L * 0.36);
  ctx.quadraticCurveTo(-L * 0.35, L * 0.5, -L, 0);
  ctx.fill();
  // markings, clipped to the body
  ctx.save();
  ctx.clip();
  ctx.fillStyle = species.fin;
  if (species.pattern === 'bars') {
    for (let i = 0; i < 4; i++) ctx.fillRect(-L * 0.55 + i * L * 0.34, -L * 0.55, L * 0.15, L * 1.1);
  } else if (species.pattern === 'stripe') {
    ctx.fillRect(-L, -L * 0.09, L * 2, L * 0.18);
  } else if (species.pattern === 'spots') {
    for (let i = 0; i < 16; i++) {
      const sx = -L * 0.8 + (i % 6) * L * 0.3, sy = -L * 0.28 + Math.floor(i / 6) * L * 0.26;
      ctx.beginPath(); ctx.arc(sx, sy, L * 0.07, 0, Math.PI * 2); ctx.fill();
    }
  } else if (species.pattern === 'patches') {
    ctx.fillStyle = '#d96a4a';
    ctx.beginPath(); ctx.ellipse(-L * 0.3, -L * 0.14, L * 0.34, L * 0.22, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(L * 0.42, L * 0.12, L * 0.26, L * 0.18, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(L * 0.05, L * 0.3, L * 0.2, L * 0.12, 0.2, 0, Math.PI * 2); ctx.fill();
  } else if (species.pattern === 'moon') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(-L * 0.1, -L * 0.05, L * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = species.body;
    ctx.beginPath(); ctx.arc(L * 0.02, -L * 0.13, L * 0.26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(-L * 0.7 + i * L * 0.24, L * 0.24, 2.2, 0, Math.PI * 2); ctx.fill(); }
  } else if (species.pattern === 'ribbon') {
    ctx.strokeStyle = 'rgba(160,170,255,0.55)'; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 20; i++) {
      const px = -L + (i / 20) * L * 2, py = Math.sin(i * 1.4) * L * 0.16;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
  // dorsal + pectoral fins
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.35, -L * 0.4);
  ctx.quadraticCurveTo(0, -L * 0.78, L * 0.32, -L * 0.36);
  ctx.quadraticCurveTo(0, -L * 0.46, -L * 0.35, -L * 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(L * 0.28, L * 0.16);
  ctx.quadraticCurveTo(L * 0.05, L * 0.52, -L * 0.18, L * 0.4);
  ctx.quadraticCurveTo(L * 0.05, L * 0.22, L * 0.28, L * 0.16);
  ctx.fill();
  if (species.pattern === 'whiskers') {
    ctx.strokeStyle = species.belly; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(L * 0.92, s * L * 0.08);
      ctx.quadraticCurveTo(L * 1.3, s * L * 0.3, L * 1.42, s * L * 0.12); ctx.stroke();
    }
  }
  // gill + eye + mouth
  ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(L * 0.52, 0, L * 0.3, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(L * 0.72, -L * 0.12, L * 0.11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#16202a'; ctx.beginPath(); ctx.arc(L * 0.75, -L * 0.12, L * 0.06, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.arc(L * 0.94, L * 0.06, L * 0.1, 0.4, 2.2); ctx.stroke();
  ctx.restore();
}

function pine(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 2 * s, y - 14 * s, 4 * s, 14 * s);
  for (let i = 0; i < 3; i++) {
    const w = (26 - i * 6) * s, top = y - (30 + i * 17) * s;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, top + 22 * s); ctx.lineTo(x, top); ctx.lineTo(x + w / 2, top + 22 * s);
    ctx.closePath(); ctx.fill();
  }
}

function drawSky(ctx, world, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, pal.top); grad.addColorStop(0.62, pal.mid); grad.addColorStop(1, pal.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER_Y + 2);
  // sun travels the day arc
  const sunX = lerp(120, W - 110, world.dayT);
  const sunY = WATER_Y - 36 - Math.sin(world.dayT * Math.PI) * 215;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  glow.addColorStop(0, pal.sun); glow.addColorStop(0.25, 'rgba(255,220,150,0.55)'); glow.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, 27, 0, Math.PI * 2); ctx.fill();
  // drifting clouds
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 211 + world.time * (4 + i)) % (W + 220)) - 110;
    const cy = 46 + i * 34;
    for (const [ox, oy, r] of [[0, 0, 30], [34, 6, 23], [-36, 8, 21], [8, -12, 22]]) {
      ctx.beginPath(); ctx.ellipse(cx + ox, cy + oy, r * 1.5, r * 0.52, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // birds
  ctx.strokeStyle = 'rgba(30,40,60,0.65)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const bx = ((i * 173 + world.time * 17) % (W + 80)) - 40;
    const by = 74 + i * 26 + Math.sin(world.time * 2 + i) * 5;
    const flap = Math.sin(world.time * 9 + i * 2) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by - flap); ctx.quadraticCurveTo(bx, by + 3, bx, by);
    ctx.quadraticCurveTo(bx, by + 3, bx + 11, by - flap);
    ctx.stroke();
  }
  // layered hills
  const ridge = (base, amp, color, seed) => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(0, WATER_Y);
    for (let x = 0; x <= W; x += 22) {
      const y = base - Math.abs(Math.sin(x * 0.006 + seed)) * amp - Math.sin(x * 0.017 + seed * 2) * amp * 0.3;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, WATER_Y); ctx.closePath(); ctx.fill();
  };
  ridge(WATER_Y - 58, 92, 'rgba(70,95,125,0.55)', 1.7);
  ridge(WATER_Y - 26, 62, 'rgba(46,84,84,0.75)', 4.2);
  for (let i = 0; i < 26; i++) {
    const x = 18 + i * 34 + Math.sin(i * 7.3) * 9;
    if (x > 250 && x < 560) continue; // keep the sun's water clear
    pine(ctx, x, WATER_Y - 4 - Math.abs(Math.sin(x * 0.006 + 4.2)) * 34, 0.75 + (i % 4) * 0.16, 'rgba(28,62,58,0.9)');
  }
}

function drawWater(ctx, world, pal) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, pal.water); grad.addColorStop(1, pal.deep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // sun glitter path
  const sunX = lerp(120, W - 110, world.dayT);
  ctx.fillStyle = 'rgba(255,225,160,0.16)';
  ctx.beginPath();
  ctx.moveTo(sunX - 26, WATER_Y); ctx.lineTo(sunX + 26, WATER_Y);
  ctx.lineTo(sunX + 86, H); ctx.lineTo(sunX - 86, H);
  ctx.closePath(); ctx.fill();
  // light rays slanting into the deep
  ctx.fillStyle = 'rgba(190,235,255,0.055)';
  for (let i = 0; i < 6; i++) {
    const x = 330 + i * 96 + Math.sin(world.time * 0.4 + i) * 12;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y); ctx.lineTo(x + 34, WATER_Y); ctx.lineTo(x - 30, H); ctx.lineTo(x - 86, H);
    ctx.closePath(); ctx.fill();
  }
  // spot scenery under the surface
  ctx.save();
  if (world.spot.id === 'arch') {
    ctx.strokeStyle = 'rgba(16,34,44,0.85)'; ctx.lineWidth = 30;
    ctx.beginPath(); ctx.arc(640, 640, 150, Math.PI, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(120,160,160,0.35)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(640, 640, 163, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  } else if (world.spot.id === 'bell') {
    ctx.fillStyle = 'rgba(18,32,52,0.92)';
    ctx.strokeStyle = 'rgba(160,180,230,0.4)'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(648, 560); ctx.quadraticCurveTo(648, 492, 700, 486);
    ctx.quadraticCurveTo(752, 492, 752, 560); ctx.lineTo(766, 592); ctx.lineTo(634, 592);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(160,180,230,0.3)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(652, 540); ctx.quadraticCurveTo(700, 526, 748, 540); ctx.stroke();
    ctx.fillStyle = 'rgba(190,205,255,0.35)';
    ctx.fillRect(640, 584, 120, 6);
    ctx.beginPath(); ctx.arc(700, 476, 10, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(700, 606, 13, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // weed beds and stones along the bottom
  for (let i = 0; i < 34; i++) {
    const x = 300 + i * 17 + Math.sin(i * 12.9) * 6;
    const sway = Math.sin(world.time * 1.3 + i * 1.7) * 7;
    ctx.strokeStyle = i % 3 ? 'rgba(38,120,92,0.75)' : 'rgba(64,150,110,0.8)';
    ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + sway * 0.4, H - 46, x + sway, H - 78 - (i % 5) * 13);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(20,42,52,0.8)';
  for (let i = 0; i < 9; i++) {
    const x = 330 + i * 64, r = 20 + (i % 4) * 9;
    ctx.beginPath(); ctx.ellipse(x, H - 4, r * 1.5, r * 0.55, 0, Math.PI, Math.PI * 2); ctx.fill();
  }
  // ambient swimmers, dimmer with depth
  for (const f of world.swimmers) {
    const depthFade = clamp(1 - (f.y - WATER_Y) / 430, 0.35, 0.9);
    drawFish(ctx, f.x, f.y + Math.sin(f.wobble) * 5, f.size * 0.62, f.species, f.dir,
      Math.sin(f.wobble * 1.4) * 0.08, depthFade * 0.82);
  }
  // surface sparkle lines
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const y = WATER_Y + 7 + (i % 6) * 13;
    const x = 300 + ((i * 97 + world.time * (10 + i * 2)) % 560);
    const len = 16 + (i % 4) * 9;
    ctx.globalAlpha = 0.16 + 0.2 * Math.abs(Math.sin(world.time * 1.6 + i));
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // ripples
  for (const r of world.ripples) {
    ctx.strokeStyle = `rgba(230,250,255,${0.55 * (1 - r.age / 1.6)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r * 0.62, r.r * 0.16, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawDockAndAngler(ctx, world) {
  // shore grass and dock planks
  ctx.fillStyle = '#2c5a44';
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y - 26); ctx.quadraticCurveTo(150, WATER_Y - 40, 292, WATER_Y - 8);
  ctx.lineTo(292, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3d7a58';
  for (let i = 0; i < 40; i++) {
    const x = 6 + i * 7, sway = Math.sin(world.time * 1.8 + i) * 2.4;
    ctx.fillRect(x + sway, WATER_Y - 34 - (i % 5) * 3, 2.4, 16 + (i % 4) * 4);
  }
  // a worn path to the dock, stones and dawn flowers on the bank
  ctx.fillStyle = 'rgba(196,164,110,0.5)';
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y + 66);
  ctx.quadraticCurveTo(120, WATER_Y + 30, 250, WATER_Y + 8);
  ctx.lineTo(292, WATER_Y + 22);
  ctx.quadraticCurveTo(140, WATER_Y + 62, 0, WATER_Y + 116);
  ctx.closePath(); ctx.fill();
  for (let i = 0; i < 26; i++) {
    const x = 14 + (i * 53) % 262, y = WATER_Y + 26 + ((i * 97) % 300);
    ctx.fillStyle = i % 4 === 0 ? '#f2a7c3' : i % 4 === 1 ? '#ffd166' : 'rgba(20,52,38,0.55)';
    ctx.beginPath(); ctx.arc(x, y, i % 4 < 2 ? 3 : 7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(120,130,138,0.8)';
  for (const [x, y, r] of [[52, WATER_Y + 150, 17], [196, WATER_Y + 210, 22], [96, WATER_Y + 300, 26], [238, WATER_Y + 120, 13]]) {
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.4, r * 0.62, 0.2, 0, Math.PI * 2); ctx.fill();
  }
  pine(ctx, 44, WATER_Y - 22, 1.7, '#1e4a3c');
  pine(ctx, 96, WATER_Y - 16, 1.25, '#265845');
  // dock
  ctx.fillStyle = '#6e4a2f';
  ctx.fillRect(120, WATER_Y - 14, 196, 13);
  ctx.fillStyle = '#855c3a';
  for (let i = 0; i < 7; i++) ctx.fillRect(124 + i * 28, WATER_Y - 14, 24, 13);
  ctx.fillStyle = '#54381f';
  ctx.fillRect(146, WATER_Y - 2, 12, 74); ctx.fillRect(286, WATER_Y - 2, 12, 88);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(120, WATER_Y + 1, 196, 5);
  // tackle box + bucket with the day's catch peeking out
  ctx.fillStyle = '#b8503c'; ctx.fillRect(150, WATER_Y - 38, 44, 24);
  ctx.fillStyle = '#93392a'; ctx.fillRect(150, WATER_Y - 38, 44, 7);
  ctx.fillStyle = '#d9d9d9'; ctx.fillRect(167, WATER_Y - 34, 10, 6);
  ctx.fillStyle = '#7d8a96';
  ctx.beginPath(); ctx.moveTo(206, WATER_Y - 36); ctx.lineTo(238, WATER_Y - 36); ctx.lineTo(233, WATER_Y - 14); ctx.lineTo(211, WATER_Y - 14); ctx.closePath(); ctx.fill();
  if (world.dayCaught > 0) {
    drawFish(ctx, 222, WATER_Y - 40, 0.34, world.log[0].species, 1, -0.5, 1);
  }
  // the angler: seated, hat, coat, boots — a silhouette with warm edges
  const ax = 258, ay = WATER_Y - 14;
  const lean = world.mode === MODE.FIGHT ? 7 : world.mode === MODE.CHARGE ? -5 : 0;
  ctx.strokeStyle = '#233044'; ctx.lineCap = 'round';
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(ax, ay - 52); ctx.lineTo(ax + lean, ay - 104); ctx.stroke(); // torso
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(ax, ay - 52); ctx.lineTo(ax + 34, ay - 46); ctx.lineTo(ax + 38, ay - 6); ctx.stroke(); // legs
  ctx.beginPath(); ctx.moveTo(ax - 4, ay - 52); ctx.lineTo(ax + 22, ay - 40); ctx.lineTo(ax + 24, ay - 4); ctx.stroke();
  ctx.fillStyle = '#1b2638';
  ctx.fillRect(ax + 30, ay - 10, 20, 8); ctx.fillRect(ax + 16, ay - 8, 19, 8); // boots
  ctx.fillStyle = '#e8b58c';
  ctx.beginPath(); ctx.arc(ax + lean + 3, ay - 122, 14, 0, Math.PI * 2); ctx.fill(); // head
  ctx.fillStyle = '#c96f3a';
  ctx.beginPath(); ctx.ellipse(ax + lean + 3, ay - 132, 26, 6.5, -0.06, 0, Math.PI * 2); ctx.fill(); // hat brim
  ctx.beginPath(); ctx.arc(ax + lean + 3, ay - 133, 14, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#31435f';
  ctx.beginPath(); ctx.ellipse(ax + lean + 1, ay - 84, 17, 30, lean * 0.01, 0, Math.PI * 2); ctx.fill(); // coat
  ctx.fillStyle = '#e0a83c';
  ctx.fillRect(ax + lean - 15, ay - 66, 32, 6); // belt
  // arms to the rod grip
  ctx.strokeStyle = '#31435f'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(ax + lean + 6, ay - 100); ctx.lineTo(ax + 30, ay - 84); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + lean + 2, ay - 92); ctx.lineTo(ax + 18, ay - 74); ctx.stroke();
  ctx.fillStyle = '#e8b58c';
  ctx.beginPath(); ctx.arc(ax + 31, ay - 84, 6, 0, Math.PI * 2); ctx.fill();
  // rod, bending with charge or fight tension
  const tip = rodTip();
  const bend = world.mode === MODE.FIGHT ? world.hooked.tension * 46
    : world.mode === MODE.CHARGE ? world.power * 30 : 6;
  const grip = { x: ax + 26, y: ay - 78 };
  const ctrl = { x: ax + 88, y: ay - 138 - bend * 0.35 };
  const tipNow = { x: tip.x, y: tip.y + bend * 0.55 };
  ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 4.6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(grip.x - 14, grip.y + 12);
  ctx.quadraticCurveTo(ctrl.x, ctrl.y, tipNow.x, tipNow.y);
  ctx.stroke();
  ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(grip.x - 14, grip.y + 12);
  ctx.quadraticCurveTo(ctrl.x, ctrl.y, tipNow.x, tipNow.y);
  ctx.stroke();
  // line guides along the rod
  ctx.fillStyle = '#d9d9d9';
  for (const t of [0.45, 0.7, 0.9]) {
    const gx = (1 - t) * (1 - t) * (grip.x - 14) + 2 * (1 - t) * t * ctrl.x + t * t * tipNow.x;
    const gy = (1 - t) * (1 - t) * (grip.y + 12) + 2 * (1 - t) * t * ctrl.y + t * t * tipNow.y;
    ctx.beginPath(); ctx.arc(gx, gy + 4, 3, 0, Math.PI * 2); ctx.fill();
  }
  return tipNow;
}

function drawLineAndBobber(ctx, world, tip) {
  const b = world.bobber;
  const f = world.hooked;
  ctx.strokeStyle = 'rgba(245,250,255,0.85)';
  ctx.lineWidth = 1.7;
  if (f) {
    const leapY = f.leap > 0 ? Math.sin(f.leap * Math.PI) * -120 : 0;
    const fx = f.x, fy = f.y + leapY;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + fx) / 2, Math.min(tip.y, fy) - 26 + f.tension * 30, fx, fy - 8);
    ctx.stroke();
    const size = 0.72 + f.kg * 0.16;
    const angle = f.leap > 0 ? -0.7 + f.leap * 1.1 : Math.sin(world.time * 6) * 0.16;
    drawFish(ctx, fx, fy, size, f.species, -1, angle, 1);
    if (f.leap > 0.25) {
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      for (let i = 0; i < 10; i++) {
        ctx.beginPath();
        ctx.arc(fx - 40 + i * 9, WATER_Y + 2 - Math.abs(Math.sin(i * 2.7)) * 16, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return;
  }
  if (!b) {
    // idle line dangling from the tip with the lure
    const sway = Math.sin(world.time * 1.7) * 7;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 16 + sway, tip.y + 58, tip.x + 8 + sway, tip.y + 96);
    ctx.stroke();
    ctx.fillStyle = '#e0a83c';
    ctx.beginPath(); ctx.ellipse(tip.x + 8 + sway, tip.y + 102, 4, 8, 0.4, 0, Math.PI * 2); ctx.fill();
    return;
  }
  const bobY = b.landed ? WATER_Y + 4 + Math.sin(world.time * 2.6) * 2.4 + b.sink * 13 : b.y;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  const sag = b.landed ? 66 : 18;
  ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.max(tip.y, bobY) - sag * 0.4, b.x, bobY - 8);
  ctx.stroke();
  // bobber: red top, white belly
  ctx.fillStyle = '#f4f1e8';
  ctx.beginPath(); ctx.arc(b.x, bobY, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d64541';
  ctx.beginPath(); ctx.arc(b.x, bobY, 9, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(b.x - 1.6, bobY - 17, 3.2, 10);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(b.x, bobY - 18, 3.6, 0, Math.PI * 2); ctx.fill();
  if (world.mode === MODE.BITE) {
    const pulse = 1 + Math.sin(world.time * 16) * 0.16;
    ctx.save();
    ctx.translate(b.x + 30, bobY - 58);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ffd166';
    ctx.strokeStyle = '#8a5a1d'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5a3a10';
    ctx.font = '900 30px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, 2);
    ctx.restore();
  }
}

function drawReeds(ctx, world) {
  for (let i = 0; i < 16; i++) {
    const x = 292 + i * 9 + Math.sin(i * 5.1) * 5;
    const hgt = 74 + (i % 5) * 17;
    const sway = Math.sin(world.time * 1.5 + i * 1.3) * 6;
    ctx.strokeStyle = i % 3 ? '#2e6b4f' : '#3d8560';
    ctx.lineWidth = 3.6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y + 44);
    ctx.quadraticCurveTo(x + sway * 0.4, WATER_Y - hgt * 0.5, x + sway, WATER_Y - hgt);
    ctx.stroke();
    if (i % 4 === 0) {
      ctx.fillStyle = '#7a4a26';
      ctx.beginPath(); ctx.ellipse(x + sway, WATER_Y - hgt - 8, 4.6, 13, sway * 0.02, 0, Math.PI * 2); ctx.fill();
    }
  }
  // lily pads with one pink bloom
  for (const [x, y, r] of [[470, WATER_Y + 26, 30], [540, WATER_Y + 40, 22], [782, WATER_Y + 30, 27], [706, WATER_Y + 48, 18]]) {
    ctx.fillStyle = '#2f7a52';
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.34, 0, 0.25, Math.PI * 2 - 0.25); ctx.lineTo(x, y); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(x, y, r * 0.72, r * 0.22, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#f2a7c3';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(470 + Math.cos(a) * 8, WATER_Y + 18 + Math.sin(a) * 3.4, 8, 4.6, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(470, WATER_Y + 18, 4.4, 0, Math.PI * 2); ctx.fill();
}

function meter(ctx, x, y, w, label, value, zones) {
  ctx.fillStyle = 'rgba(10,22,34,0.72)';
  roundRect(ctx, x - 12, y - 30, w + 24, 58, 12); ctx.fill();
  ctx.fillStyle = '#eaf4f8';
  ctx.font = '700 14px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(label, x, y - 10);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, x, y, w, 15, 7); ctx.fill();
  for (const z of zones) {
    ctx.fillStyle = z.color;
    roundRect(ctx, x + z.from * w, y, (z.to - z.from) * w, 15, 7); ctx.fill();
  }
  const nx = x + clamp(value, 0, 1) * w;
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#22303e'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(nx, y - 5); ctx.lineTo(nx + 7, y + 7.5); ctx.lineTo(nx, y + 20); ctx.lineTo(nx - 7, y + 7.5);
  ctx.closePath(); ctx.fill(); ctx.stroke();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawOverlays(ctx, world) {
  if (world.mode === MODE.CHARGE) {
    meter(ctx, 330, H - 66, 430, `CAST POWER — aim ${Math.round(world.aim * 100)}%  (A/D aim, release to cast)`,
      world.power,
      [{ from: 0, to: 0.55, color: '#57b06a' }, { from: 0.55, to: 0.85, color: '#e0a83c' }, { from: 0.85, to: 1, color: '#d64541' }]);
  }
  if (world.mode === MODE.FIGHT && world.hooked) {
    const f = world.hooked;
    meter(ctx, 330, H - 66, 430,
      `LINE TENSION — ${f.running ? 'IT RUNS! Ease off…' : 'Reel it in!'}  ·  ${f.species.name} ${f.kg.toFixed(1)} kg`,
      f.tension,
      [{ from: 0, to: 0.14, color: '#7d8a96' }, { from: 0.14, to: 0.72, color: '#57b06a' },
       { from: 0.72, to: 0.92, color: '#e0a83c' }, { from: 0.92, to: 1, color: '#d64541' }]);
    // distance bar
    ctx.fillStyle = 'rgba(10,22,34,0.72)';
    roundRect(ctx, 318, H - 128, 454, 34, 10); ctx.fill();
    ctx.fillStyle = '#eaf4f8'; ctx.font = '700 13px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillText('TO THE DOCK', 330, H - 106);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, 440, H - 118, 318, 11, 5); ctx.fill();
    ctx.fillStyle = '#6fd3e7';
    roundRect(ctx, 440, H - 118, 318 * (1 - f.distance), 11, 5); ctx.fill();
  }
  if (world.messageT > 0 && world.mode !== MODE.TITLE) {
    ctx.font = '600 17px Georgia, serif';
    const w = Math.min(W - 40, ctx.measureText(world.message).width + 36);
    ctx.fillStyle = 'rgba(10,22,34,0.78)';
    roundRect(ctx, (W - w) / 2, 16, w, 40, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,138,0.5)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#fdf6e3';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(world.message, W / 2, 37, W - 70);
    ctx.textBaseline = 'alphabetic';
  }
  if (world.mode === MODE.TITLE) {
    ctx.fillStyle = 'rgba(8,18,30,0.42)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd98a';
    ctx.font = '900 64px Georgia, serif';
    ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
    ctx.fillText('DAWNLIGHT CATCH', W / 2, 150);
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.fillStyle = '#fdf6e3';
    ctx.font = 'italic 600 23px Georgia, serif';
    ctx.fillText('The Glassmere Ledger — one lake, one day, one legendary Mooncarp', W / 2, 190);
    ctx.font = '600 18px Georgia, serif';
    const lines = [
      'A/D aim · hold SPACE or mouse to charge · release to cast',
      'Wait for the plunge and the bell, then strike!',
      'Hold to reel, ease off when the fish runs — keep tension in the green.',
      '1/2/3 change spot · B shop · H help · M mute · P pause',
      `Earn ${420} coins in a day, or land the Glassmere Mooncarp at dawn or dusk.`,
    ];
    lines.forEach((line, i) => ctx.fillText(line, W / 2, 246 + i * 30));
    const pulse = 0.75 + Math.sin(world.time * 3.4) * 0.25;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffd98a';
    ctx.font = '900 27px Georgia, serif';
    ctx.fillText('Press SPACE or click to start fishing', W / 2, 452);
    ctx.globalAlpha = 1;
  }
  if (world.mode === MODE.CAUGHT && world.catchCard) {
    const c = world.catchCard;
    ctx.fillStyle = 'rgba(8,18,30,0.45)';
    ctx.fillRect(0, 0, W, H);
    const x = W / 2 - 250, y = 128, w = 500, h = 330;
    ctx.fillStyle = '#fdf6e3';
    roundRect(ctx, x, y, w, h, 20); ctx.fill();
    ctx.strokeStyle = '#c96f3a'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#8a5a1d';
    ctx.font = '900 17px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('✦  ENTERED IN THE LEDGER  ✦', W / 2, y + 42);
    drawFish(ctx, W / 2, y + 128, 1.9, c.species, 1, -0.06, 1);
    ctx.fillStyle = '#26313d';
    ctx.font = '900 36px Georgia, serif';
    ctx.fillText(c.name, W / 2, y + 216);
    ctx.font = '600 20px Georgia, serif';
    ctx.fillStyle = '#5a4632';
    ctx.fillText(`${c.kg.toFixed(2)} kg · ${c.spot}`, W / 2, y + 248);
    ctx.font = 'italic 600 17px Georgia, serif';
    ctx.fillText(`“${c.note}”`, W / 2, y + 278);
    ctx.fillStyle = '#b8860b';
    ctx.font = '900 27px Georgia, serif';
    ctx.fillText(`+${c.value} coins`, W / 2, y + 316);
    ctx.fillStyle = '#fdf6e3';
    ctx.font = '600 15px Georgia, serif';
    ctx.fillText('SPACE / click to cast again', W / 2, y + h + 34);
  }
  if (world.mode === MODE.DAY_END) {
    ctx.fillStyle = 'rgba(8,14,28,0.62)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd98a';
    ctx.font = '900 48px Georgia, serif';
    ctx.fillText(world.goalMet ? 'A DAY WORTH FRAMING' : 'THE LAKE KEEPS ITS SECRETS', W / 2, 190);
    ctx.fillStyle = '#fdf6e3';
    ctx.font = '600 22px Georgia, serif';
    const best = world.dayBest ? `Best of the day: ${world.dayBest.name}, ${world.dayBest.kg.toFixed(2)} kg (+${world.dayBest.value})` : 'No fish landed today.';
    const lines = [
      `Day ${world.day} on Glassmere is done.`,
      `${world.dayCaught} fish counted · ${world.dayEarned} coins earned · purse ${world.coins}`,
      best,
      world.mooncarpCaught ? 'The Mooncarp is in the ledger. The bell tolls softer now.'
        : 'The Mooncarp still waits for dawn or dusk at the Deep Bell.',
      '',
      'Press SPACE for the next dawn.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, W / 2, 252 + i * 38));
  }
}

export function drawScene(ctx, world) {
  const pal = skyPalette(world.dayT);
  drawSky(ctx, world, pal);
  drawWater(ctx, world, pal);
  const tip = drawDockAndAngler(ctx, world);
  drawLineAndBobber(ctx, world, tip);
  drawReeds(ctx, world);
  // splash particles
  for (const p of world.particles) {
    ctx.globalAlpha = clamp(1 - p.age / p.life, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // spot name plate, bottom-left of the scene
  if (world.mode !== MODE.TITLE) {
    ctx.fillStyle = 'rgba(10,22,34,0.66)';
    roundRect(ctx, 16, H - 52, 250, 38, 10); ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.font = '900 16px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillText(`⌖ ${world.spot.name}`, 30, H - 28);
  }
  drawOverlays(ctx, world);
}

export { SPOTS };
