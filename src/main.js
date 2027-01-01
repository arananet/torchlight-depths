// TORCHLIGHT DEPTHS. Based on the prompt shared by https://x.com/loktar00
import { Game, STEP } from './sim.js';
import { THEMES } from './level.js';
import { View } from './view.js';
import { toWorld } from './camera.js';
import { Sound } from './sound.js';
const $ = id => document.getElementById(id), query = new URLSearchParams(location.search), seed = query.has('seed') ? +query.get('seed') >>> 0 : (Date.now() ^ Math.random() * 1e9) >>> 0;
const game = new Game(seed), view = new View(game, document.body, { low: query.has('low') }), sound = new Sound();

// --- input: keys, touch and gamepad end in the same three calls ----------
const held = new Set(), MOVES = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] }, ACTIONS = { Space: 'attack', ShiftLeft: 'dodge', ShiftRight: 'dodge', KeyQ: 'drink' };
function steer() { let x = 0, y = 0; for (const k of held) { x += MOVES[k][0]; y += MOVES[k][1]; } const l = Math.hypot(x, y) || 1; x /= l; y /= l; game.steer(...toWorld(x, y)); }
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.key === 'Tab' || e.target.tagName === 'BUTTON' && (e.code === 'Space' || e.code === 'Enter')) return; if (MOVES[e.code] || ACTIONS[e.code]) e.preventDefault(); if (e.repeat) return;
  // Checks only, with ?qa in the address: a fatal wound through the normal rule.
  if (e.code === 'KeyK' && query.has('qa')) { if (game.mode === 'play') { game.hero.safe = 0; game.hurt(99, game.hero.x + 1, game.hero.z, 'check'); } return; }
  if (MOVES[e.code]) { held.add(e.code); steer(); } else if (ACTIONS[e.code]) game.press(ACTIONS[e.code]); else game.takeover();
});
addEventListener('keyup', e => { if (held.delete(e.code)) steer(); }); addEventListener('blur', () => { held.clear(); game.steer(0, 0); });
view.r.domElement.addEventListener('pointerdown', () => game.takeover());
for (const b of document.querySelectorAll('#pad button')) { const k = b.dataset.key; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); if (MOVES[k]) { held.add(k); steer(); } else game.press(ACTIONS[k]); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { if (held.delete(k)) steer(); }); b.addEventListener('contextmenu', e => e.preventDefault()); }
let padWas = []; function gamepad() { const p = [...(navigator.getGamepads?.() || [])].find(Boolean); if (!p) return; const x = p.axes[0] || 0, y = -(p.axes[1] || 0), l = Math.hypot(x, y); if (l > .3) { game.steer(...toWorld(x, y)); padWas.move = true; } else if (padWas.move) { padWas.move = false; game.steer(0, 0); } [[0, 'attack'], [2, 'attack'], [1, 'dodge'], [3, 'drink']].forEach(([n, a]) => { const d = !!p.buttons[n]?.pressed; if (d && !padWas[n]) game.press(a); padWas[n] = d; }); }
$('card').onclick = () => game.takeover();
const touch = matchMedia('(pointer:coarse),(max-width:600px)'), label = () => { $('sound').textContent = sound.on ? sound.a.state === 'suspended' ? 'SOUND OFF' : 'SOUND ON' : touch.matches ? 'TAP FOR SOUND' : 'CLICK FOR SOUND'; $('again').textContent = touch.matches ? 'TAP TO GO AGAIN' : 'CLICK OR PRESS A KEY'; }; label(); touch.addEventListener('change', label);
$('sound').onclick = async () => { if (!sound.on) sound.start(); else if (sound.a.state === 'suspended') await sound.a.resume(); else await sound.a.suspend(); label(); $('sound').blur(); };

// --- HUD -----------------------------------------------------------------
const put = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; }; let drawn = '', taught = 0;
function hud() {
  const h = game.hero, k = h.hp + '/' + h.max; if (k !== drawn) { drawn = k; $('hearts').innerHTML = Array.from({ length: h.max }, (_, i) => `<svg viewBox="0 0 9 8" class="${i < h.hp ? 'full' : 'lost'}"><path d="M1 1h3v1h1V1h3v1h1v3H8v1H7v1H6v1H3V7H2V6H1V5H0V2h1z"/><path class="shine" d="M2 2h1v1H2z"/></svg>`).join(''); $('hearts').setAttribute('aria-label', `Health ${h.hp} of ${h.max}`); }
  put('gold', h.gold + ''); put('depth', 'DEPTH ' + game.depth); $('depth').hidden = game.mode === 'dead'; $('depth').dataset.depth = game.depth; if (game.control === 'player') taught += 1; $('keys').hidden = game.control !== 'player' || game.mode !== 'play' || taught > 360 || !!game.line || game.arrival > 0; $('you').hidden = game.control !== 'player' || game.mode === 'dead'; $('arrive').hidden = !(game.arrival > 0 && game.mode === 'play'); put('arrive', `DEPTH ${game.depth}: ${THEMES[game.level.theme]}`); put('slain', game.slain + ''); put('potions', h.potions + ''); $('key').hidden = !h.key; const l = game.line; $('line').hidden = !l || game.mode !== 'play'; if (l) put('line', l.text);
  const b = game.boss; $('boss').hidden = !(b && b.awake && game.mode === 'play'); if (b) $('bossbar').style.width = Math.max(0, b.hp / b.max * 100) + '%'; $('card').hidden = game.mode !== 'dead' || game.card < .7; if (game.mode === 'dead') { put('carddepth', 'DEPTH REACHED ' + game.depth); put('cardslain', 'MONSTERS SLAIN ' + game.slain); } document.body.dataset.mode = game.control;
}

// --- loop: fixed rules, free drawing --------------------------------------
let last = performance.now(), bank = 0, slow = 0, frames = 0; const errors = []; addEventListener('error', e => errors.push(e.message));
function play(t) { for (; t > 0; t--) game.step(); }
function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(.25, (now - last) / 1000); last = now; gamepad(); bank += dt; const n = Math.min(15, Math.floor(bank / STEP)); bank -= Math.floor(bank / STEP) * STEP; play(n); for (const e of game.events) sound.play(e, game.hero); view.frame(Math.min(dt, .1)); game.events.length = 0; hud(); frames++;
  // A slow machine gets larger pixels before it gets a slow game.
  if (frames > 40) { slow += (dt - slow) * .03; if (slow > 1 / 38 && view.scale < 3.5 && frames % 120 === 0) { view.scale += .5; view.resize(); } } if (frames === 2) setTimeout(() => { $('title').classList.add('gone'); }, 2200);
}
window.__game = { state: () => ({ ...game.state(), frames, fps: slow ? Math.round(1 / slow) : 0, errors: [...errors] }), act(name, a = {}) {
  const h = game.hero; switch (name) { case 'step': for (let n = 0; n < (a.frames || 60); n++) { game.step(); } return game.state(); case 'move': game.steer(a.x || 0, a.z || 0); return true; case 'attack': case 'dodge': case 'drink': game.press(name); return true; case 'release': game.release(); return true; case 'seed': game.seed = a.seed >>> 0; game.runs = 0; game.reset(); return game.state(); case 'depth': game.enter(a.depth); return game.state(); case 'gold': h.gold += a.amount || 10; return h.gold; case 'hurt': h.safe = 0; return game.hurt(a.amount || 1, h.x + .5, h.z, 'check'); case 'buy': return game.buy(a.kind); } throw new Error('unknown action ' + name); } };
view.build(); game.events.length = 0; requestAnimationFrame(loop);
