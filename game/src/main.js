// Dawnlight Dock — one good day of fishing. Aim, cast, read the bite, play the tension.
import { SPECIES, SHOP, spotAt, pickSpecies, rollWeight, fishValue } from './world.js';
import { draw, rodTip } from './render.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
let seed = 20261214;
const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const rand = (a, b) => a + rng() * (b - a);

const G = {
  day: 1, hour: 6.4, coins: 30, caughtCount: 0, escaped: 0, soldTotal: 0,
  creel: [], best: null, gear: { bait: 0, lure: 0, rod: 0, net: 0 },
  state: 'aim', aimX: 750, aimY: 470, aimSpot: spotAt(750),
  charging: false, power: 0, powerDir: 1,
  bobber: { x: 750, y: 470 }, fly: null, waitT: 0, biteT: 0, nibbleT: 0, visitor: null,
  hooked: null, tension: 0.55, reelDist: 20, pullDir: 0, pullT: 0, strainT: 0, slackT: 0,
  message: 'Aim with the mouse — hold to charge your cast',
  submessage: 'Lily Beds · Deep Channel · Reed Edge — dawn and dusk bite best · S = shop',
  shadows: [], ripples: [], particles: [], card: null, shopOpen: false, shot: 0,
  greenZone() { const w = 0.30 + this.gear.rod * 0.055; return [0.58 - w / 2, 0.58 + w / 2]; },
};
function say(m, s = '') { G.message = m; G.submessage = s; }
function spawnShadows() {
  G.shadows = [];
  for (let i = 0; i < 10; i++) G.shadows.push({
    x: rand(400, 990), y: rand(380, 640), dir: rng() < 0.5 ? -1 : 1,
    size: rand(20, 44), sp: SPECIES[Math.floor(rng() * 4)], phase: rand(0, 6), speed: rand(14, 34),
  });
}
spawnShadows();
function ripple(x, y) { G.ripples.push({ x, y, age: 0 }); if (G.ripples.length > 14) G.ripples.shift(); }
function splashFx(x, y, n = 16) {
  for (let i = 0; i < n; i++) G.particles.push({
    x, y, vx: rand(-70, 70), vy: rand(-190, -40), r: rand(2, 5), age: 0,
  });
  ripple(x, y);
}
function advanceClock(hours) {
  G.hour += hours;
  if (G.hour >= 19 && G.state !== 'ledger') {
    G.hour = 19; G.state = 'ledger'; G.shopOpen = false; G.hooked = null;
    say('The light is gone.', 'What was the day worth?');
  }
}
function startCharge() {
  if (G.shopOpen) return;
  if (G.state === 'caught') { G.state = 'aim'; G.card = null; say('Aim with the mouse — hold to charge your cast', 'S = shop · sell the creel, better gear'); return; }
  if (G.state !== 'aim') return;
  G.charging = true; G.power = 0; G.powerDir = 1;
}
function releaseCast() {
  if (!G.charging) return;
  G.charging = false;
  const tip = rodTip(G, perfT);
  const reach = 0.42 + 0.58 * G.power; // a soft cast falls short of the rings
  const tx = tip.x + (G.aimX - tip.x) * reach;
  const ty = Math.max(360, Math.min(640, G.aimY * (0.7 + 0.3 * G.power)));
  G.fly = { x0: tip.x, y0: tip.y, x1: tx, y1: ty, t: 0, dur: 0.55 + G.power * 0.45 };
  G.bobber = { x: tip.x, y: tip.y };
  G.state = 'fly'; sfx.cast();
  say('Away it goes…', '');
}
function landBobber() {
  G.state = 'wait'; G.waitT = 0; G.nibbleT = rand(0.8, 1.6);
  const spot = spotAt(G.bobber.x);
  const biteIn = Math.max(1.6, rand(3.2, 7.5) - G.gear.bait * 0.9 - ((G.hour < 8.5 || G.hour > 17) ? 1.4 : 0));
  G.biteAt = biteIn;
  G.visitor = { sp: pickSpecies(rng, spot.id, G.hour, G.gear.lure), x: G.bobber.x + rand(-190, 190), y: G.bobber.y + rand(36, 90), dir: 1, size: 34, phase: rand(0, 6) };
  sfx.splash(); splashFx(G.bobber.x, G.bobber.y, 12);
  say(`Bobber down in the ${spot.name}. Watch it…`, 'Something will nose the bait first — strike on the !');
  advanceClock(0.16);
}
function hookFish() {
  const sp = G.visitor.sp, kg = rollWeight(rng, sp);
  G.shadows = G.shadows.filter(s => s !== G.visitor); // it is on the line now, not a shadow
  G.visitor = null;
  G.hooked = { sp, kg, value: fishValue(sp, kg), x: G.bobber.x, y: G.bobber.y + 26, dir: -1,
    size: 34 + kg * 9, tilt: 0, leapT: rand(0.6, 1.6), baseY: G.bobber.y + 30 };
  G.state = 'reel'; G.tension = 0.55; G.strainT = 0; G.slackT = 0;
  G.reelDist = Math.max(10, (G.bobber.x - 340) / 22);
  G.pullDir = rng() < 0.5 ? -1 : 1; G.pullT = rand(1.4, 2.4);
  sfx.splash(true); splashFx(G.bobber.x, G.bobber.y, 26);
  say(`Hooked! Hold to reel — keep the needle in the green`, 'Lean A / D against the fish · too tight snaps, too slack shakes free');
}
function loseFish(why) {
  G.escaped++; G.hooked = null; G.state = 'aim';
  if (why === 'snap') { sfx.snap(); say('SNAP! The line gave way.', 'Ease off before the needle pins in the red'); }
  else { sfx.splash(); say('It shook the hook in the slack…', 'Keep some tension on, always'); }
  advanceClock(0.1);
}
function landFish() {
  const h = G.hooked;
  const entry = { sp: h.sp, kg: h.kg, value: h.value };
  G.creel.push(entry); G.caughtCount++;
  if (!G.best || h.kg > G.best.kg) G.best = entry;
  G.card = { ...entry, t: 0 }; G.hooked = null; G.state = 'caught';
  sfx.caught(h.sp.rarity === 'Rare' || h.sp.rarity === 'Legendary');
  splashFx(360, 500, 20);
  advanceClock(0.12);
}
function sellCreel() {
  const total = G.creel.reduce((a, f) => a + f.value, 0);
  if (!total) { say('The creel is empty.', 'Catch something worth selling first'); return; }
  const paid = Math.round(total * (G.gear.net ? 1.25 : 1));
  G.coins += paid; G.soldTotal += paid; G.creel = []; sfx.coin();
  say(`Sold the creel for ${paid} coins.`, 'The shopkeeper nods at the light');
}
function buy(i) {
  const item = SHOP[i]; if (!item) return;
  const lv = G.gear[item.id];
  if (lv >= item.max) { say(`${item.name} is already the best on the dock.`, ''); return; }
  const price = item.price[lv];
  if (G.coins < price) { say(`Not enough coins for ${item.name} (${price}c).`, 'Sell fish, catch rarer ones'); return; }
  G.coins -= price; G.gear[item.id]++; sfx.coin();
  say(`${item.name} level ${G.gear[item.id]} — ${item.desc}.`, '');
}
function newDay() {
  sellCreelSilent(); G.day++; G.hour = 6.2; G.caughtCount = 0; G.escaped = 0;
  G.soldTotal = 0; G.best = null; G.state = 'aim'; G.shopOpen = false; spawnShadows();
  sfx.dawn();
  say(`Day ${G.day}. First light on the water.`, 'Aim with the mouse — hold to charge your cast');
}
function sellCreelSilent() {
  const total = G.creel.reduce((a, f) => a + f.value, 0);
  const paid = Math.round(total * (G.gear.net ? 1.25 : 1));
  G.coins += paid; G.creel = [];
}
// ---------- input ----------
const keys = {};
let mouseDown = false;
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * 1280, y: (e.clientY - r.top) / r.height * 720 };
}
canvas.addEventListener('mousemove', e => {
  const p = toGame(e);
  if (G.state === 'aim') {
    G.aimX = Math.max(400, Math.min(1000, p.x));
    G.aimY = Math.max(360, Math.min(640, p.y));
    G.aimSpot = spotAt(G.aimX);
  }
});
canvas.addEventListener('mousedown', () => {
  mouseDown = true;
  if (G.state === 'bite') { hookFish(); return; }
  startCharge();
});
window.addEventListener('mouseup', () => { mouseDown = false; releaseCast(); });
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase(); keys[k] = true;
  if ([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k)) e.preventDefault();
  if (e.repeat) return;
  if (k === 's') { if (G.state !== 'ledger') { G.shopOpen = !G.shopOpen; } else G.shopOpen = true; }
  if (k === 'escape') G.shopOpen = false;
  if (G.shopOpen || G.state === 'ledger') {
    if (k === 'b') sellCreel();
    if (['1', '2', '3', '4'].includes(k)) buy(+k - 1);
    if (k === 'enter' && G.state === 'ledger') newDay();
    return;
  }
  if (k === ' ') { if (G.state === 'bite') hookFish(); else startCharge(); }
  if (k === 'b') sellCreel();
});
window.addEventListener('keyup', e => {
  const k = e.key.toLowerCase(); keys[k] = false;
  if (k === ' ') releaseCast();
});
// ---------- simulation ----------
let perfT = 0;
function update(dt) {
  if (G.shot) return; // staged screenshot scenes hold their pose
  for (const s of G.shadows) {
    s.x += s.dir * s.speed * dt;
    if (s.x < 390) s.dir = 1; if (s.x > 1000) s.dir = -1;
    s.y += Math.sin(perfT * 0.9 + s.phase) * 6 * dt;
  }
  for (const r of G.ripples) r.age += dt;
  G.ripples = G.ripples.filter(r => r.age < 1.4);
  for (const p of G.particles) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; }
  G.particles = G.particles.filter(p => p.age < 0.9);
  if (G.shopOpen || G.state === 'ledger') return;
  advanceClock(dt / 55); // an hour of lake light ≈ 55 seconds
  if (G.state === 'aim') {
    if (keys['arrowleft'] || keys['a']) G.aimX = Math.max(400, G.aimX - 260 * dt);
    if (keys['arrowright'] || keys['d']) G.aimX = Math.min(1000, G.aimX + 260 * dt);
    if (keys['arrowup'] || keys['w']) G.aimY = Math.max(360, G.aimY - 200 * dt);
    if (keys['arrowdown']) G.aimY = Math.min(640, G.aimY + 200 * dt);
    G.aimSpot = spotAt(G.aimX);
    if (G.charging) {
      G.power += G.powerDir * dt * 0.85;
      if (G.power >= 1) { G.power = 1; G.powerDir = -1; }
      if (G.power <= 0) { G.power = 0; G.powerDir = 1; }
    }
  } else if (G.state === 'fly' && G.fly) {
    G.fly.t += dt / G.fly.dur;
    const t = Math.min(1, G.fly.t);
    G.bobber.x = G.fly.x0 + (G.fly.x1 - G.fly.x0) * t;
    G.bobber.y = G.fly.y0 + (G.fly.y1 - G.fly.y0) * t - Math.sin(t * Math.PI) * 150;
    if (t >= 1) { G.bobber.y = G.fly.y1; landBobber(); }
  } else if (G.state === 'wait') {
    G.waitT += dt;
    const v = G.visitor;
    if (v) { // the visitor circles in toward the bait
      const k = Math.min(1, G.waitT / G.biteAt);
      v.x += ((G.bobber.x + Math.sin(perfT * 1.7) * 46 * (1 - k)) - v.x) * dt * 1.6;
      v.y += ((G.bobber.y + 40) - v.y) * dt * 1.6;
      v.dir = v.x < G.bobber.x ? 1 : -1;
      if (!G.shadows.includes(v)) G.shadows.push(v);
    }
    G.nibbleT -= dt;
    if (G.nibbleT <= 0 && G.waitT < G.biteAt - 0.4) {
      G.nibbleT = rand(0.7, 1.5); ripple(G.bobber.x, G.bobber.y); sfx.nibble();
      say('A nibble… not yet.', 'Wait for the bobber to plunge — the ! is your moment');
    }
    if (G.waitT >= G.biteAt) {
      G.state = 'bite'; G.biteT = 0; sfx.bite(); splashFx(G.bobber.x, G.bobber.y, 8);
      say('STRIKE! Click or Space — NOW!', '');
    }
  } else if (G.state === 'bite') {
    G.biteT += dt;
    if (G.biteT > 0.95) {
      G.shadows = G.shadows.filter(s => s !== G.visitor); G.visitor = null; G.state = 'aim';
      say('Too slow — it spat the bait and drifted off.', 'Cast again; dawn fish forgive quickly');
    }
  } else if (G.state === 'reel' && G.hooked) {
    const h = G.hooked, fight = h.sp.fight;
    G.pullT -= dt;
    if (G.pullT <= 0) { G.pullDir = [-1, 0, 1, -1, 1][Math.floor(rng() * 5)]; G.pullT = rand(1.3, 2.6); }
    const leaning = (keys['a'] || keys['arrowleft']) ? -1 : (keys['d'] || keys['arrowright']) ? 1 : 0;
    const reeling = mouseDown || keys[' '];
    const surge = Math.sin(perfT * (2.1 + fight)) * 0.16 * fight;
    G.tension += (reeling ? 0.52 : -0.62) * dt + surge * dt;
    if (G.pullDir !== 0) G.tension += (leaning === G.pullDir ? -0.20 : 0.17) * dt * fight;
    G.tension = Math.max(0, Math.min(1.05, G.tension));
    if (reeling && rng() < 0.5) sfx.reel();
    const [g0, g1] = G.greenZone();
    if (G.tension >= g0 && G.tension <= g1) G.reelDist -= (3.4 + G.gear.rod * 0.5) * dt * (leaning === G.pullDir && G.pullDir !== 0 ? 1.25 : 1);
    else if (G.tension < g0) G.reelDist += 1.5 * dt * fight;
    else G.reelDist -= 1.1 * dt;
    if (G.tension > 0.94) { G.strainT += dt; if (rng() < 0.3) sfx.strain(); } else G.strainT = Math.max(0, G.strainT - dt * 2);
    if (G.tension < 0.05) G.slackT += dt; else G.slackT = Math.max(0, G.slackT - dt * 2);
    h.leapT -= dt;
    const leap = h.leapT < 0.55 && h.leapT > 0 ? Math.sin((0.55 - h.leapT) / 0.55 * Math.PI) : 0;
    if (h.leapT <= 0) { h.leapT = rand(1.2, 2.6); splashFx(h.x, h.baseY, 14); sfx.splash(); }
    h.x = Math.max(392, Math.min(985, 352 + G.reelDist * 22 + Math.sin(perfT * 2.6) * 12));
    h.y = h.baseY - leap * 96 + Math.sin(perfT * 3.1) * 5;
    h.tilt = -leap * 0.55 + Math.sin(perfT * 4) * 0.08;
    if (leap > 0.5 && rng() < 0.6) splashFx(h.x, h.baseY, 3);
    if (G.strainT > 0.85) loseFish('snap');
    else if (G.slackT > 0.9) loseFish('slack');
    else if (G.reelDist <= 0.4) landFish();
  } else if (G.state === 'caught' && G.card) {
    G.card.t += dt;
  }
}
// ---------- staged screenshot scenes (?shot=1..4) ----------
function stageShot(n) {
  G.shot = n;
  const mk = (i, kg) => ({ sp: SPECIES[i], kg, value: fishValue(SPECIES[i], kg) });
  G.creel = [mk(0, 0.8), mk(1, 1.9), mk(2, 3.4), mk(0, 0.5), mk(3, 1.2), mk(1, 2.2), mk(4, 3.8)];
  G.caughtCount = 7; G.coins = 86; G.soldTotal = 54; G.best = G.creel[6];
  G.gear = { bait: 1, lure: 1, rod: 1, net: 0 };
  G.ripples = [{ x: 760, y: 512, age: 0.35 }, { x: 760, y: 512, age: 0.8 }];
  if (n === 1) { // cover: fish on the line, mid-reel, tension in the green
    G.hour = 7.1; G.state = 'reel'; G.tension = 0.6; G.reelDist = 17; G.pullDir = 1;
    G.hooked = { sp: SPECIES[5], kg: 6.4, value: 168, x: 742, y: 428, dir: -1, size: 86, tilt: -0.42, baseY: 512 };
    G.particles = Array.from({ length: 26 }, (_, i) => ({
      x: 742 + Math.sin(i * 7.3) * 66, y: 500 - (i * 37) % 74, r: 2 + (i % 4), age: (i % 5) / 9, vx: 0, vy: 0 }));
    say('Hooked! Hold to reel — keep the needle in the green', 'Lean A / D against the fish · too tight snaps, too slack shakes free');
  } else if (n === 2) { // bobber down, shadows circling, nibble
    G.hour = 6.6; G.state = 'bite'; G.bobber = { x: 726, y: 478 };
    G.shadows.push({ x: 648, y: 528, dir: 1, size: 46, sp: SPECIES[2], phase: 1, speed: 0 });
    G.shadows.push({ x: 824, y: 556, dir: -1, size: 38, sp: SPECIES[1], phase: 3, speed: 0 });
    say('STRIKE! Click or Space — NOW!', 'A Reed Pike nosed the bait in the Deep Channel');
  } else if (n === 3) { // catch celebration + log
    G.hour = 8.2; G.state = 'caught';
    G.card = { sp: SPECIES[4], kg: 3.8, value: fishValue(SPECIES[4], 3.8), t: 1 };
  } else if (n === 4) { // shop + ledger at dusk
    G.hour = 18.6; G.state = 'aim'; G.shopOpen = true; G.coins = 214; G.soldTotal = 132;
    G.gear = { bait: 2, lure: 1, rod: 2, net: 1 };
  }
}
const shotParam = new URLSearchParams(location.search).get('shot');
if (shotParam) stageShot(Math.max(1, Math.min(4, +shotParam || 1)));
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  perfT = now / 1000;
  update(dt);
  draw(ctx, G, perfT);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
