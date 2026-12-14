// The rules of a day on Glassmere: cast, wait, read the bite, fight the fish,
// count the catch, spend the coins. Rendering lives in render.js; this file
// only decides what happens, so the screenshot scenes can play it forward.
import { DAY_GOAL_COINS, DAY_LENGTH, GEAR, SPECIES, SPOTS, WATER_Y, phaseIndex } from './config.js';
import { clamp, lerp, makeRandom } from './random.js';

export const MODE = {
  TITLE: 'title', READY: 'ready', CHARGE: 'charge', CASTING: 'casting',
  WAITING: 'waiting', BITE: 'bite', FIGHT: 'fight', CAUGHT: 'caught',
  SHOP: 'shop', DAY_END: 'day-end',
};

const ROD_TIP = { x: 348, y: 198 };
export const rodTip = () => ROD_TIP;

export class World {
  constructor(seed = 7) {
    this.rng = makeRandom(seed);
    this.seed = seed;
    this.resetDay(1, true);
    this.mode = MODE.TITLE;
    this.time = 0;
    this.events = [];
  }

  resetDay(day, fresh = false) {
    this.day = day;
    this.dayT = 0.04;
    this.spot = SPOTS[0];
    this.mode = MODE.READY;
    this.aim = 0.62;            // 0 = lobbed short, 1 = launched far
    this.power = 0;
    this.powerDir = 1;
    this.bobber = null;         // {x, y, vx, vy, landed, sink}
    this.hooked = null;         // the fish on the line
    this.waitTimer = 0;
    this.biteTimer = 0;
    this.nibbles = 0;
    this.message = 'Hold SPACE (or mouse) to charge, release to cast.';
    this.messageT = 6;
    this.catchCard = null;
    this.particles = [];
    this.ripples = [];
    this.swimmers = this.makeSwimmers();
    if (fresh) {
      this.coins = 25;
      this.gear = { rod: 0, reel: 0, line: 0, lure: 0 };
      this.log = [];
      this.totalCaught = 0;
      this.bestKg = 0;
      this.mooncarpCaught = false;
    }
    this.dayCaught = 0;
    this.dayEarned = 0;
    this.dayBest = null;
  }

  makeSwimmers() {
    const fish = [];
    for (let i = 0; i < 11; i++) {
      fish.push({
        x: this.rng.range(320, 850), y: this.rng.range(WATER_Y + 46, 668),
        dir: this.rng.chance(0.5) ? 1 : -1, speed: this.rng.range(9, 30),
        size: this.rng.range(0.5, 1.25), species: this.rng.pick(SPECIES),
        wobble: this.rng.range(0, Math.PI * 2),
      });
    }
    return fish;
  }

  get phase() { return phaseIndex(this.dayT); }
  get goalMet() { return this.dayEarned >= DAY_GOAL_COINS || this.mooncarpCaught; }

  say(text, seconds = 4) { this.message = text; this.messageT = seconds; }
  emit(name) { this.events.push(name); }

  setSpot(spot) {
    if (this.mode !== MODE.READY && this.mode !== MODE.SHOP) return;
    this.spot = spot;
    this.swimmers = this.makeSwimmers();
    this.say(`${spot.name} — ${spot.blurb}`, 4.5);
    if (spot.id === 'bell') this.emit('bell');
  }

  startCharge() {
    if (this.mode !== MODE.READY) return;
    this.mode = MODE.CHARGE;
    this.power = 0;
    this.powerDir = 1;
  }

  releaseCast() {
    if (this.mode !== MODE.CHARGE) return;
    const reach = 300 + this.gear.rod * 90;
    const dist = 130 + this.power * reach * (0.55 + this.aim * 0.6);
    const targetX = clamp(ROD_TIP.x + dist, 360, 862);
    const flight = 0.85 + this.power * 0.55;
    this.bobber = {
      x: ROD_TIP.x, y: ROD_TIP.y,
      vx: (targetX - ROD_TIP.x) / flight,
      vy: (WATER_Y + 6 - ROD_TIP.y) / flight - 0.5 * 620 * flight,
      landed: false, sink: 0, targetX,
    };
    this.mode = MODE.CASTING;
    this.emit('cast');
  }

  // Which species takes the bait: spot, time of day, lure tier and cast depth
  // (a far cast in deep water meets rarer fish) all bend the weights.
  rollSpecies() {
    const phase = this.phase;
    const depthBonus = this.bobber ? clamp((this.bobber.x - 380) / 480, 0, 1) : 0.3;
    const entries = [];
    for (const s of SPECIES) {
      if (!s.spots.includes(this.spot.id)) continue;
      let weight = s.rarity * (0.25 + s.activity[phase]);
      if (s.value >= 55) weight *= 0.45 + depthBonus * 1.15 + this.gear.lure * 0.55;
      if (s.id === 'mooncarp' && this.mooncarpCaught) weight *= 0.25;
      entries.push({ weight, value: s });
    }
    return this.rng.weighted(entries);
  }

  beginWait() {
    this.mode = MODE.WAITING;
    this.nibbles = 0;
    const lureSpeed = 1 - this.gear.lure * 0.22;
    this.waitTimer = this.rng.range(2.2, 6.5) * lureSpeed;
    this.say('Watch the bobber. Little dips are nibbles — wait for the plunge and the bell.');
  }

  strike() {
    if (this.mode === MODE.BITE) {
      const species = this.pendingSpecies;
      const kg = lerp(species.kg[0], species.kg[1], Math.pow(this.rng.next(), 1.6));
      this.hooked = {
        species, kg,
        x: this.bobber.x, y: WATER_Y + 40 + this.spot.depth * 120,
        distance: clamp((this.bobber.x - ROD_TIP.x) / 560, 0.35, 1),
        tension: 0.42, stamina: 1, runPhase: this.rng.range(0, 6),
        runTimer: this.rng.range(0.6, 1.6), running: false, leap: 0,
        danger: 0, slack: 0,
      };
      this.mode = MODE.FIGHT;
      this.emit('hook'); this.emit('splash');
      this.say(`Hooked — something with weight! Hold to reel, ease off when it runs.`, 5);
      this.burst(this.bobber.x, WATER_Y + 4, 26, '#dff4ff');
    } else if (this.mode === MODE.WAITING) {
      this.say('Too soon — that was only a nibble. The fish drifts off…', 3.5);
      this.emit('nibble');
      this.beginWait();
      this.waitTimer += 1.6;
    }
  }

  landCatch() {
    const fish = this.hooked;
    const value = Math.round(fish.species.value * (0.55 + fish.kg / fish.species.kg[1]) * (1 + this.day * 0.04));
    const entry = {
      name: fish.species.name, kg: fish.kg, value,
      spot: this.spot.name, phase: this.phase, day: this.day,
      note: fish.species.note, species: fish.species,
    };
    this.log.unshift(entry);
    this.coins += value;
    this.dayCaught += 1;
    this.totalCaught += 1;
    this.dayEarned += value;
    this.bestKg = Math.max(this.bestKg, fish.kg);
    if (!this.dayBest || value > this.dayBest.value) this.dayBest = entry;
    if (fish.species.id === 'mooncarp') this.mooncarpCaught = true;
    this.catchCard = entry;
    this.hooked = null;
    this.bobber = null;
    this.mode = MODE.CAUGHT;
    this.emit('caught'); this.emit('coin'); this.emit('splashBig');
    this.burst(300, WATER_Y - 30, 40, '#ffe9a8');
  }

  loseFish(reason) {
    this.hooked = null;
    this.bobber = null;
    this.mode = MODE.READY;
    this.say(reason, 4.5);
    this.emit(reason.includes('snapped') ? 'snap' : 'splash');
  }

  buyGear(id) {
    const gear = GEAR.find((g) => g.id === id);
    const tier = this.gear[id];
    if (tier >= 2) { this.say(`${gear.name} is already the finest on the lake.`); return false; }
    const price = gear.prices[tier + 1];
    if (this.coins < price) { this.say(`Not enough coins — ${gear.tiers[tier + 1]} costs ${price}.`); this.emit('denied'); return false; }
    this.coins -= price;
    this.gear[id] += 1;
    this.say(`${gear.tiers[tier + 1]} bought. ${gear.blurb}`, 4);
    this.emit('buy');
    return true;
  }

  burst(x, y, count, color) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x, y, vx: this.rng.range(-90, 90), vy: this.rng.range(-190, -30),
        life: this.rng.range(0.4, 0.95), age: 0, color, size: this.rng.range(1.6, 3.6),
      });
    }
  }

  ripple(x, strength = 1) {
    this.ripples.push({ x, y: WATER_Y + 8, r: 4, age: 0, strength });
  }

  step(dt, input) {
    this.time += dt;
    if (this.messageT > 0) this.messageT -= dt;
    for (const p of this.particles) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; }
    this.particles = this.particles.filter((p) => p.age < p.life);
    for (const r of this.ripples) { r.age += dt; r.r += 46 * dt * r.strength; }
    this.ripples = this.ripples.filter((r) => r.age < 1.6);
    for (const f of this.swimmers) {
      f.x += f.dir * f.speed * dt;
      f.wobble += dt * 2.2;
      if (f.x > 872) f.dir = -1;
      if (f.x < 306) f.dir = 1;
    }

    if (this.mode === MODE.TITLE || this.mode === MODE.SHOP || this.mode === MODE.DAY_END) return;

    // The day only passes while you fish.
    if (this.mode !== MODE.CAUGHT) {
      this.dayT += dt / DAY_LENGTH;
      if (this.dayT >= 1) {
        this.dayT = 1;
        this.mode = MODE.DAY_END;
        this.hooked = null; this.bobber = null;
        this.emit('bell');
        return;
      }
    }

    if (input.aim !== 0 && (this.mode === MODE.READY || this.mode === MODE.CHARGE)) {
      this.aim = clamp(this.aim + input.aim * dt * 0.9, 0.05, 1);
    }

    switch (this.mode) {
      case MODE.CHARGE: {
        this.power += this.powerDir * dt * 1.15;
        if (this.power >= 1) { this.power = 1; this.powerDir = -1; }
        if (this.power <= 0) { this.power = 0; this.powerDir = 1; }
        break;
      }
      case MODE.CASTING: {
        const b = this.bobber;
        b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 620 * dt;
        if (b.y >= WATER_Y + 6 && b.vy > 0) {
          b.y = WATER_Y + 6; b.landed = true;
          this.ripple(b.x, 1.4); this.burst(b.x, WATER_Y, 14, '#dff4ff');
          this.emit('plop');
          this.beginWait();
        }
        break;
      }
      case MODE.WAITING: {
        const b = this.bobber;
        b.sink = Math.max(0, b.sink - dt * 2.4);
        this.waitTimer -= dt;
        if (this.waitTimer < 1.1 && this.nibbles < 2 && this.rng.chance(dt * 1.6)) {
          this.nibbles += 1; b.sink = 0.55; this.ripple(b.x, 0.6); this.emit('nibble');
        }
        if (this.waitTimer <= 0) {
          this.pendingSpecies = this.rollSpecies();
          this.mode = MODE.BITE;
          this.biteTimer = 0.95 - Math.min(0.3, this.pendingSpecies.fight * 0.18);
          b.sink = 1;
          this.ripple(b.x, 1.8);
          this.emit('bite');
          this.say('BITE! Strike now — SPACE or click!', 1.2);
        }
        break;
      }
      case MODE.BITE: {
        this.biteTimer -= dt;
        if (this.bobber) this.bobber.sink = 1;
        if (this.biteTimer <= 0) {
          this.say('It felt the hook and spat the lure. Cast again.', 3.5);
          this.bobber = null;
          this.mode = MODE.READY;
        }
        break;
      }
      case MODE.FIGHT: {
        const f = this.hooked;
        f.runTimer -= dt;
        if (f.runTimer <= 0) {
          f.running = !f.running;
          f.runTimer = f.running
            ? this.rng.range(0.7, 1.7) * (0.6 + f.species.fight * 0.6)
            : this.rng.range(0.9, 2.0);
          if (f.running && this.rng.chance(0.45)) { f.leap = 1; this.emit('splash'); this.ripple(f.x, 1.6); }
        }
        const lineGrace = 1 + this.gear.line * 0.35;
        const pull = f.species.fight * (f.running ? 0.62 : 0.16) * (0.55 + f.stamina * 0.65);
        if (input.reel) {
          f.tension += (0.34 + pull) * dt / lineGrace;
          const gain = (0.075 + this.gear.reel * 0.035) * (f.running ? 0.25 : 1) * (1.25 - f.species.fight * 0.45);
          f.distance -= gain * dt;
          f.stamina -= dt * 0.055;
          if (this.rng.chance(dt * 9)) this.emit('reelClick');
        } else {
          f.tension -= 0.5 * dt;
          f.distance += pull * 0.045 * dt;
          f.stamina -= dt * 0.018;
        }
        f.tension = clamp(f.tension, 0, 1.12);
        f.stamina = clamp(f.stamina, 0.12, 1);
        f.x = 386 + f.distance * 438;
        f.y = WATER_Y + 34 + this.spot.depth * 130 + Math.sin(this.time * 3.1 + f.runPhase) * 16;
        if (f.leap > 0) f.leap = Math.max(0, f.leap - dt * 1.5);
        // Reading the fight: red tension held too long snaps the line;
        // a slack line held too long lets the fish shake free.
        f.danger = f.tension > 0.92 ? f.danger + dt : Math.max(0, f.danger - dt * 2);
        f.slack = f.tension < 0.14 ? f.slack + dt : Math.max(0, f.slack - dt * 2);
        if (f.danger > 0.55 / lineGrace) { this.loseFish('The line snapped! Ease off while it runs.'); break; }
        if (f.slack > 1.5) { this.loseFish('Slack line — it shook the hook free. Keep gentle pressure.'); break; }
        if (f.distance <= 0.02) this.landCatch();
        break;
      }
      default: break;
    }
  }
}
