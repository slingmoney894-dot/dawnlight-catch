// Dawnlight Catch — boot, input and the frame loop. The rules live in
// world.js, the painting in render.js/ui.js, the lake's voice in audio.js.
import { SPOTS, VIEW } from './config.js';
import { MODE, World } from './world.js';
import { drawScene } from './render.js';
import { drawHelp, drawSidebar, hitRegions } from './ui.js';
import { LakeAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 7;
const world = new World(seed);
const audio = new LakeAudio();
const shot = params.get('shot');
if (shot) stageShot(shot, world);

const keys = new Set();
let mouseHeld = false;
let paused = false;
let helpOpen = false;
let shopReturn = MODE.READY;

function fitCanvas() {
  const scale = Math.min(innerWidth / VIEW.width, innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
addEventListener('resize', fitCanvas);
fitCanvas();

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (VIEW.width / rect.width),
    y: (event.clientY - rect.top) * (VIEW.height / rect.height),
  };
}

function pressAction() {
  audio.ensure();
  if (helpOpen) { helpOpen = false; return; }
  switch (world.mode) {
    case MODE.TITLE:
      world.mode = MODE.READY;
      world.say('Hold SPACE (or mouse) to charge, release to cast. A/D aims.', 6);
      break;
    case MODE.READY:
      world.startCharge();
      break;
    case MODE.WAITING:
    case MODE.BITE:
      world.strike();
      break;
    case MODE.CAUGHT:
      world.mode = MODE.READY;
      world.catchCard = null;
      world.say('Cast again — the day is still young in the ledger.', 4);
      break;
    case MODE.DAY_END:
      world.resetDay(world.day + 1);
      world.say(`Day ${world.day}. First light, fresh page.`, 5);
      break;
    default:
      break;
  }
}

function releaseAction() {
  if (world.mode === MODE.CHARGE) world.releaseCast();
}

function toggleShop() {
  if (world.mode === MODE.SHOP) {
    world.mode = shopReturn;
  } else if (world.mode === MODE.READY || world.mode === MODE.CAUGHT) {
    shopReturn = MODE.READY;
    world.mode = MODE.SHOP;
    world.catchCard = null;
  }
}

addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if ([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(key)) event.preventDefault();
  if (event.repeat) return;
  keys.add(key);
  if (key === 'h') { helpOpen = !helpOpen; return; }
  if (key === 'p') { paused = !paused; return; }
  if (key === 'm') { audio.ensure(); world.say(audio.toggleMute() ? 'Sound off.' : 'Sound on — hear the lake.', 2.5); return; }
  if (key === 'b' || key === 'escape') { if (world.mode === MODE.SHOP || key === 'b') toggleShop(); return; }
  const spot = SPOTS.find((s) => s.key === key);
  if (spot) { world.setSpot(spot); return; }
  if (key === ' ' || key === 'enter') pressAction();
});

addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  keys.delete(key);
  if (key === ' ') releaseAction();
});

canvas.addEventListener('pointerdown', (event) => {
  const { x, y } = toGameCoords(event);
  audio.ensure();
  for (const region of hitRegions(world)) {
    if (x >= region.x && x <= region.x + region.w && y >= region.y && y <= region.y + region.h) {
      if (region.action === 'spot') world.setSpot(SPOTS.find((s) => s.id === region.id));
      else if (region.action === 'buy') world.buyGear(region.id);
      else if (region.action === 'open-shop' || region.action === 'close-shop') toggleShop();
      else if (region.action === 'help') helpOpen = !helpOpen;
      return;
    }
  }
  if (x < VIEW.sceneWidth) {
    mouseHeld = true;
    pressAction();
  }
});

addEventListener('pointerup', () => {
  if (mouseHeld) releaseAction();
  mouseHeld = false;
});

const SOUND_FOR = {
  cast: () => audio.cast(), plop: () => audio.plop(), nibble: () => audio.nibble(),
  bite: () => audio.bite(), hook: () => audio.hook(), reelClick: () => audio.reelClick(),
  splash: () => audio.splash(false), splashBig: () => audio.splash(true),
  snap: () => audio.snap(), coin: () => audio.coin(), caught: () => audio.caught(),
  buy: () => audio.buy(), denied: () => audio.denied(), bell: () => audio.bell(),
};

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot && !paused && !helpOpen) {
    const aim = (keys.has('d') || keys.has('arrowright') ? 1 : 0)
      - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    const reel = keys.has(' ') || mouseHeld;
    world.step(dt, { aim, reel });
    for (const name of world.events.splice(0)) SOUND_FOR[name]?.();
    const status = document.getElementById('status');
    if (status && world.messageT > 0) status.textContent = world.message;
  }
  drawScene(ctx, world);
  drawSidebar(ctx, world);
  if (helpOpen) drawHelp(ctx);
  if (paused && !shot) {
    ctx.fillStyle = 'rgba(8,18,30,0.55)';
    ctx.fillRect(0, 0, VIEW.sceneWidth, VIEW.height);
    ctx.fillStyle = '#fdf6e3';
    ctx.font = '900 42px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Paused — the lake waits', VIEW.sceneWidth / 2, VIEW.height / 2);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
