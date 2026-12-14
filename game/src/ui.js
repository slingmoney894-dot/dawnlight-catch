// The ledger sidebar: purse, the day's worth, spot tabs, gear, the catch log
// and the tackle shop. It is always on screen, so every frame of the game
// shows a catch counted and what the day was worth.
import { DAY_GOAL_COINS, GEAR, PHASES, SPOTS, VIEW } from './config.js';
import { MODE } from './world.js';
import { drawFish, roundRect } from './render.js';

const X = VIEW.sceneWidth;
const W = VIEW.width - X;
const H = VIEW.height;
const PHASE_ICONS = ['🌅', '☀️', '🌤️', '🌇'];

export function hitRegions(world) {
  const regions = [];
  SPOTS.forEach((spot, i) => {
    regions.push({ x: X + 18 + i * 122, y: 176, w: 114, h: 52, action: 'spot', id: spot.id });
  });
  if (world.mode === MODE.SHOP) {
    GEAR.forEach((gear, i) => {
      regions.push({ x: X + 18, y: 260 + i * 90, w: W - 36, h: 80, action: 'buy', id: gear.id });
    });
    regions.push({ x: X + 18, y: H - 66, w: W - 36, h: 48, action: 'close-shop', id: null });
  } else {
    regions.push({ x: X + 18, y: H - 66, w: (W - 48) / 2, h: 48, action: 'open-shop', id: null });
    regions.push({ x: X + 30 + (W - 48) / 2, y: H - 66, w: (W - 48) / 2, h: 48, action: 'help', id: null });
  }
  return regions;
}

function panel(ctx, x, y, w, h, fill = 'rgba(255,251,238,0.96)') {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(122,84,44,0.45)'; ctx.lineWidth = 1.6; ctx.stroke();
}

function drawHeader(ctx, world) {
  const grad = ctx.createLinearGradient(X, 0, X, H);
  grad.addColorStop(0, '#243447'); grad.addColorStop(1, '#17263a');
  ctx.fillStyle = grad;
  ctx.fillRect(X, 0, W, H);
  ctx.strokeStyle = 'rgba(255,217,138,0.55)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(X + 1.5, 0); ctx.lineTo(X + 1.5, H); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd98a';
  ctx.font = '900 25px Georgia, serif';
  ctx.fillText('📖 THE GLASSMERE LEDGER', X + 20, 40);
  ctx.fillStyle = '#cfe0ec';
  ctx.font = 'italic 600 15px Georgia, serif';
  ctx.fillText('Every catch counted, every coin weighed.', X + 20, 64);
  // day + phase + purse strip
  panel(ctx, X + 18, 78, W - 36, 84);
  ctx.fillStyle = '#26313d';
  ctx.font = '900 19px Georgia, serif';
  ctx.fillText(`${PHASE_ICONS[world.phase]} Day ${world.day} · ${PHASES[world.phase].name}`, X + 34, 106);
  ctx.fillStyle = '#b8860b';
  ctx.textAlign = 'right';
  ctx.fillText(`🪙 ${world.coins}`, X + W - 34, 106);
  ctx.textAlign = 'left';
  // sun-path progress
  ctx.fillStyle = 'rgba(38,49,61,0.16)';
  roundRect(ctx, X + 34, 118, W - 68, 10, 5); ctx.fill();
  const sunGrad = ctx.createLinearGradient(X + 34, 0, X + W - 34, 0);
  sunGrad.addColorStop(0, '#f59a56'); sunGrad.addColorStop(0.5, '#ffd166'); sunGrad.addColorStop(1, '#b8526b');
  ctx.fillStyle = sunGrad;
  roundRect(ctx, X + 34, 118, (W - 68) * world.dayT, 10, 5); ctx.fill();
  ctx.fillStyle = '#5a4632';
  ctx.font = '600 14.5px Georgia, serif';
  ctx.fillText(`🎣 ${world.dayCaught} caught today · ${world.totalCaught} all time`, X + 34, 150);
  ctx.textAlign = 'right';
  ctx.fillText(`best ${world.bestKg.toFixed(1)} kg`, X + W - 34, 150);
  ctx.textAlign = 'left';
}

function drawSpots(ctx, world) {
  SPOTS.forEach((spot, i) => {
    const x = X + 18 + i * 122, y = 176;
    const active = world.spot.id === spot.id;
    ctx.fillStyle = active ? spot.hue : 'rgba(255,251,238,0.14)';
    roundRect(ctx, x, y, 114, 52, 11); ctx.fill();
    ctx.strokeStyle = active ? '#ffd98a' : 'rgba(255,255,255,0.28)';
    ctx.lineWidth = active ? 2.6 : 1.4; ctx.stroke();
    ctx.fillStyle = active ? '#fff' : '#cfe0ec';
    ctx.font = '900 14.5px Georgia, serif';
    ctx.textAlign = 'center';
    const words = spot.name.split(' ');
    ctx.fillText(words.slice(0, -1).join(' ') || spot.name, x + 57, y + 22);
    ctx.fillText(`${words[words.length - 1]}  [${spot.key}]`, x + 57, y + 42);
  });
  ctx.textAlign = 'left';
}

function drawDayWorth(ctx, world) {
  panel(ctx, X + 18, 240, W - 36, 74);
  ctx.fillStyle = '#26313d';
  ctx.font = '900 16px Georgia, serif';
  ctx.fillText("💰 What today was worth", X + 34, 266);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#b8860b';
  ctx.fillText(`${world.dayEarned} / ${DAY_GOAL_COINS}`, X + W - 34, 266);
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(38,49,61,0.16)';
  roundRect(ctx, X + 34, 276, W - 68, 13, 6); ctx.fill();
  ctx.fillStyle = world.dayEarned >= DAY_GOAL_COINS ? '#57b06a' : '#e0a83c';
  roundRect(ctx, X + 34, 276, (W - 68) * Math.min(1, world.dayEarned / DAY_GOAL_COINS), 13, 6); ctx.fill();
  ctx.fillStyle = '#5a4632';
  ctx.font = 'italic 600 13.5px Georgia, serif';
  ctx.fillText(world.mooncarpCaught ? '✦ The Mooncarp is yours. The ledger glows.'
    : '…or land the Mooncarp at the Deep Bell, dawn/dusk.', X + 34, 306);
}

function drawLog(ctx, world) {
  panel(ctx, X + 18, 326, W - 36, 252);
  ctx.fillStyle = '#26313d';
  ctx.font = '900 16px Georgia, serif';
  ctx.fillText('🐟 Catch log', X + 34, 352);
  ctx.strokeStyle = 'rgba(122,84,44,0.4)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(X + 34, 362); ctx.lineTo(X + W - 34, 362); ctx.stroke();
  if (world.log.length === 0) {
    ctx.fillStyle = '#7a6a55';
    ctx.font = 'italic 600 15px Georgia, serif';
    ctx.fillText('No catches yet. The first page', X + 34, 394);
    ctx.fillText('of the ledger is blank and waiting…', X + 34, 418);
    return;
  }
  world.log.slice(0, 5).forEach((entry, i) => {
    const y = 392 + i * 38;
    drawFish(ctx, X + 62, y - 6, 0.42, entry.species, 1, 0, 1);
    ctx.fillStyle = '#26313d';
    ctx.font = '700 15.5px Georgia, serif';
    ctx.fillText(entry.name, X + 104, y);
    ctx.fillStyle = '#7a6a55';
    ctx.font = '600 13px Georgia, serif';
    ctx.fillText(`${entry.kg.toFixed(2)} kg · ${entry.spot}`, X + 104, y + 17);
    ctx.fillStyle = '#b8860b';
    ctx.font = '900 15.5px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(`+${entry.value}`, X + W - 34, y + 2);
    ctx.textAlign = 'left';
  });
}

function drawGearStrip(ctx, world) {
  panel(ctx, X + 18, 590, W - 36, 52, 'rgba(255,251,238,0.9)');
  ctx.fillStyle = '#26313d';
  ctx.font = '700 13.5px Georgia, serif';
  const parts = GEAR.map((g) => `${g.icon} ${g.tiers[world.gear[g.id]]}`);
  ctx.fillText(parts[0], X + 32, 612);
  ctx.fillText(parts[1], X + 32, 632);
  ctx.fillText(parts[2], X + 206, 612);
  ctx.fillText(parts[3], X + 206, 632);
}

function drawShop(ctx, world) {
  ctx.fillStyle = '#ffd98a';
  ctx.font = '900 21px Georgia, serif';
  ctx.fillText('🛒 Tackle shop', X + 20, 252);
  GEAR.forEach((gear, i) => {
    const y = 260 + i * 90;
    const tier = world.gear[gear.id];
    const maxed = tier >= 2;
    const price = maxed ? null : gear.prices[tier + 1];
    const afford = !maxed && world.coins >= price;
    panel(ctx, X + 18, y, W - 36, 80, afford ? 'rgba(255,251,238,0.98)' : 'rgba(230,226,214,0.92)');
    ctx.font = '30px Georgia, serif';
    ctx.fillText(gear.icon, X + 36, y + 50);
    ctx.fillStyle = '#26313d';
    ctx.font = '900 16.5px Georgia, serif';
    ctx.fillText(maxed ? gear.tiers[tier] : `${gear.tiers[tier]} → ${gear.tiers[tier + 1]}`, X + 82, y + 32);
    ctx.fillStyle = '#7a6a55';
    ctx.font = 'italic 600 13.5px Georgia, serif';
    ctx.fillText(gear.blurb, X + 82, y + 54);
    // tier pips
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p <= tier ? '#e0a83c' : 'rgba(38,49,61,0.2)';
      ctx.beginPath(); ctx.arc(X + 88 + p * 18, y + 70, 5.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.textAlign = 'right';
    if (maxed) {
      ctx.fillStyle = '#57b06a'; ctx.font = '900 16px Georgia, serif';
      ctx.fillText('FINEST ✓', X + W - 34, y + 48);
    } else {
      ctx.fillStyle = afford ? '#b8860b' : '#b04a3c';
      ctx.font = '900 19px Georgia, serif';
      ctx.fillText(`🪙 ${price}`, X + W - 34, y + 48);
    }
    ctx.textAlign = 'left';
  });
}

function button(ctx, x, y, w, h, label, primary = false) {
  ctx.fillStyle = primary ? '#c96f3a' : 'rgba(255,251,238,0.16)';
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = primary ? '#ffd98a' : 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.8; ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = '900 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 6);
  ctx.textAlign = 'left';
}

export function drawSidebar(ctx, world) {
  drawHeader(ctx, world);
  drawSpots(ctx, world);
  if (world.mode === MODE.SHOP) {
    drawShop(ctx, world);
    button(ctx, X + 18, H - 66, W - 36, 48, '← Back to the water  [B]', true);
  } else {
    drawDayWorth(ctx, world);
    drawLog(ctx, world);
    drawGearStrip(ctx, world);
    button(ctx, X + 18, H - 66, (W - 48) / 2, 48, '🛒 Shop  [B]', true);
    button(ctx, X + 30 + (W - 48) / 2, H - 66, (W - 48) / 2, 48, '❓ Help  [H]');
  }
}

export function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(8,18,30,0.72)';
  ctx.fillRect(0, 0, VIEW.width, H);
  const x = VIEW.width / 2 - 330, y = 92, w = 660, h = 536;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = '#26313d';
  ctx.font = '900 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('How to fish Glassmere', VIEW.width / 2, y + 52);
  ctx.textAlign = 'left';
  ctx.font = '600 17.5px Georgia, serif';
  const lines = [
    ['Aim & cast', 'A/D (or ←/→) sets the aim. Hold SPACE or mouse to charge the'],
    ['', 'power bar, release to cast. Far casts in deep spots meet rarer fish.'],
    ['Read the bite', 'Small dips are nibbles — striking then scares the fish. Wait for'],
    ['', 'the bobber to plunge and the bell: that is your strike window.'],
    ['The fight', 'Hold SPACE/mouse to reel. When the fish runs, ease off or the'],
    ['', 'tension needle buries in the red and the line snaps. Too slack'],
    ['', 'for too long and it shakes free. Green is home.'],
    ['Spots & hours', 'Reed Shallows (1) is gentle, Sunken Arch (2) holds pike, the'],
    ['', 'Deep Bell (3) hides eel and Mooncarp. Species keep hours:'],
    ['', 'dawn and dusk are the lake\'s generous times.'],
    ['The ledger', 'Every catch is counted and priced in the log. Spend coins in'],
    ['', 'the shop (B) on rod, reel, line and lure. Earn 420 in a day —'],
    ['', 'or land the Mooncarp — before last light ends the day.'],
    ['Keys', 'P pause · M mute · H close this help'],
  ];
  lines.forEach(([head, body], i) => {
    const ly = y + 96 + i * 30;
    if (head) {
      ctx.fillStyle = '#b85a1e';
      ctx.font = '900 17.5px Georgia, serif';
      ctx.fillText(head, x + 36, ly);
    }
    ctx.fillStyle = '#3d4a58';
    ctx.font = '600 16.5px Georgia, serif';
    ctx.fillText(body, x + 196, ly);
  });
}
