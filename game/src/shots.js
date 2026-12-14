// Screenshot scenes (?shot=fight|bite|catch|shop): each stages a real moment
// of play — same world, same rules objects, same renderer — frozen for the
// camera. The cover is the fight: a Mooncarp on the line at first light,
// tension in the amber, the ledger counting beside it.
import { SPECIES, SPOTS } from './config.js';
import { MODE } from './world.js';

const byId = (id) => SPECIES.find((s) => s.id === id);
const spot = (id) => SPOTS.find((s) => s.id === id);

function ledger(world, entries, coins, earned, caught) {
  world.log = entries.map(([id, kg, value, spotName]) => ({
    name: byId(id).name, kg, value, spot: spotName, species: byId(id),
    note: byId(id).note, phase: 0, day: world.day,
  }));
  world.coins = coins;
  world.dayEarned = earned;
  world.dayCaught = caught;
  world.totalCaught = caught + 9;
  world.bestKg = Math.max(...entries.map((e) => e[1]));
}

export function stageShot(name, world) {
  world.time = 12.4;
  if (name === 'bite') {
    world.dayT = 0.34;
    world.spot = spot('arch');
    world.gear = { rod: 1, reel: 1, line: 0, lure: 1 };
    ledger(world, [['perch', 1.24, 19, 'Reed Shallows'], ['dace', 0.86, 21, 'Sunken Arch']], 88, 40, 2);
    world.mode = MODE.BITE;
    world.bobber = { x: 618, y: 362, landed: true, sink: 1 };
    world.pendingSpecies = byId('pike');
    world.say('BITE! Strike now — SPACE or click!', 9);
    return;
  }
  if (name === 'catch') {
    world.dayT = 0.12;
    world.spot = spot('reeds');
    world.gear = { rod: 1, reel: 0, line: 1, lure: 1 };
    ledger(world, [['koi', 2.41, 96, 'Reed Shallows'], ['perch', 1.24, 19, 'Reed Shallows'],
      ['minnow', 0.31, 7, 'Reed Shallows']], 147, 122, 3);
    world.mode = MODE.CAUGHT;
    world.catchCard = world.log[0];
    return;
  }
  if (name === 'shop') {
    world.dayT = 0.58;
    world.spot = spot('arch');
    world.gear = { rod: 1, reel: 1, line: 0, lure: 2 };
    ledger(world, [['pike', 3.87, 44, 'Sunken Arch'], ['catfish', 5.62, 61, 'Sunken Arch'],
      ['perch', 1.24, 19, 'Reed Shallows'], ['dace', 0.86, 21, 'Sunken Arch']], 186, 145, 4);
    world.mode = MODE.SHOP;
    world.say('Coins well spent are fish not yet caught.', 9);
    return;
  }
  // fight — the cover
  world.dayT = 0.09;
  world.spot = spot('bell');
  world.gear = { rod: 2, reel: 1, line: 1, lure: 2 };
  ledger(world, [['eel', 1.94, 131, 'The Deep Bell'], ['koi', 2.41, 96, 'Reed Shallows'],
    ['catfish', 5.62, 61, 'Sunken Arch'], ['pike', 3.87, 44, 'Sunken Arch']], 214, 332, 4);
  world.mode = MODE.FIGHT;
  world.hooked = {
    species: byId('mooncarp'), kg: 6.38, x: 648, y: 512, distance: 0.52,
    tension: 0.79, stamina: 0.58, runPhase: 1.2, runTimer: 0.8, running: true,
    leap: 0.62, danger: 0, slack: 0,
  };
  world.bobber = { x: 648, y: 362, landed: true, sink: 1 };
  world.say('The Mooncarp runs! Ease off — keep the needle out of the red!', 9);
  world.ripple(648, 1.9);
  world.ripple(612, 1.2);
}
