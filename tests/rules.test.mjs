// Plays the rules without a screen. node tests/rules.test.mjs [minutes]
import { Game, STEP } from '../src/sim.js';
import { Level, SIZE } from '../src/level.js';
import { toScreen, HIGH } from '../src/camera.js';
import assert from 'node:assert/strict';
const minutes = +(process.argv[2] || 8);
for (let d = 1; d < 13; d++) for (let s = 1; s < 25; s++) { const l = new Level(d, s); assert(l.rooms.every(r => { const n = l.lights.filter(q => q.room === r.id && (q.kind === 'torch' || q.kind === 'brazier')).length; return n >= 2 && n <= 4; }), 'two to four fires a room');
  // S2: with the key every room is reachable, and the key's guardian never stands behind the lock.
  const reach = shut => { const seen = new Set(), q = [[Math.floor(l.hero.x), Math.floor(l.hero.z)]]; while (q.length) { const [x, z] = q.pop(), k = x + z * SIZE; if (seen.has(k) || l.get(x, z) !== 1 || l.block?.[k] || shut && l.doors.some(o => o.locked && o.cells.some(c => (Array.isArray(c) ? c[0] + c[1] * SIZE : c) === k))) continue; seen.add(k); q.push([x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]); } return r => { for (let z = r.z; z < r.z + r.h; z++) for (let x = r.x; x < r.x + r.w; x++) if (seen.has(x + z * SIZE)) return true; return false; }; };
  assert(l.rooms.every(reach(false)), `every room reachable, depth ${d} seed ${s}`); if (l.doors.some(o => o.locked)) { const free = reach(true); assert(l.rooms.filter(r => r.kind !== 'exit').every(free), 'only the exit is locked'); assert(!l.rooms.filter(r => r.kind === 'exit').some(free), 'the lock matters'); } }
const seeds = (process.argv[3] || '1,2,3,4').split(',').map(Number);
for (const seed of seeds) {
  const g = new Game(seed); let still = 0, worst = 0, px = 0, pz = 0, ps = '', quiet = 0, long = 0, shown = 0, first = {}; const floors = []; let floorAt = 0, runs = 1;
  for (let n = 0; n < minutes * 3600; n++) {
    g.step(); const h = g.hero, T = n / 60;
    for (const e of g.events) { const k = e.type === 'pickup' ? 'pickup ' + e.kind : e.type; first[k] ??= +T.toFixed(1); if (e.type === 'level') { if (T && g.runs === runs) floors.push(T - floorAt); runs = g.runs; floorAt = T; } } g.events.length = 0;
    if (g.mode !== 'play') { still = 0; continue; }
    assert(Number.isFinite(h.x + h.z)); const x = Math.floor(h.x), z = Math.floor(h.z); assert(!g.solid(x, z), `hero inside a wall at ${h.x},${h.z} seed ${seed} ${T}`);
    for (const f of g.foes) { assert(!g.solid(Math.floor(f.x), Math.floor(f.z)), f.type + ' inside a wall'); }
    const near = g.foes.some(f => Math.hypot(f.x - h.x, f.z - h.z) < 7); shown += g.foes.some(f => { const [x, y] = toScreen(f.x - h.x, f.z - h.z); return Math.abs(x) < HIGH / 2 * 16 / 9 && Math.abs(y) < HIGH / 2; }) ? STEP : 0; quiet = near ? 0 : quiet + STEP; long = Math.max(long, quiet);
    const s = [g.slain, h.gold, g.totals.chests, g.totals.upgrades, h.state === 'attack' || h.state === 'drink'] + ''; if (Math.hypot(h.x - px, h.z - pz) > 1.2 || s !== ps) { px = h.x; pz = h.z; ps = s; still = 0; } else still += STEP; if (still > worst) { worst = still; }
    assert(still < 9, `stuck at ${h.x.toFixed(2)},${h.z.toFixed(2)} goal ${g.pilot.goal?.kind} seed ${seed} depth ${g.depth} t ${T.toFixed(0)}`);
  }
  const t = g.totals; console.log(`seed ${seed}: depth ${g.depth} runs ${g.runs} slain ${g.slain} descents ${t.descents} deaths ${t.deaths} upgrades ${t.upgrades} chests ${t.chests} potions ${t.potions} dodges ${t.dodges} fight ${(t.fight / t.time * 100).toFixed(0)}% stillest ${worst.toFixed(1)} on screen ${(shown / t.time * 100).toFixed(0)}% quietest ${long.toFixed(1)} floors ${floors.map(f => f.toFixed(0))}`); console.log('  first', JSON.stringify(first));
  assert(shown / t.time > .65, 'monsters off screen too long ' + shown / t.time); assert(t.descents >= minutes / 4);
}
// Hand-over: the first input gives control and does nothing else.
const g = new Game(9); for (let n = 0; n < 60; n++) g.step(); g.foes = []; g.hero.state = 'move'; g.press('attack'); g.step(); assert.equal(g.control, 'player'); assert.equal(g.hero.state, 'move'); g.press('attack'); g.step(); assert.equal(g.hero.state, 'attack'); for (let n = 0; n < 260; n++) g.step(); assert.equal(g.control, 'attract'); 
// A held direction keeps control for as long as it is held; the count starts on release.
g.steer(1, 0); for (let n = 0; n < 600; n++) g.step(); assert.equal(g.control, 'player'); g.steer(0, 0); for (let n = 0; n < 230; n++) g.step(); assert.equal(g.control, 'player'); for (let n = 0; n < 20; n++) g.step(); assert.equal(g.control, 'attract');
// Rats and slimes give way to a near torch without a blow; skeletons do not.
for (const type of ['rat', 'slime', 'skeleton']) { const g = new Game(9); g.takeover(); g.foes = []; const h = g.hero, f = g.spawn(type, h.x + .9, h.z); f.awake = true; f.state = type === 'rat' ? 'circle' : 'chase'; f.cool = 9; f.t = 0; const from = Math.hypot(f.x - h.x, f.z - h.z); let far = 0; for (let n = 0; n < 30; n++) { g.step(); far = Math.max(far, Math.hypot(f.x - h.x, f.z - h.z)); } assert.equal(far > from + .5, type !== 'skeleton', type + ' and the torch'); }
console.log('rules pass');
