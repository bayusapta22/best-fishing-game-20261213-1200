// All art is drawn here on canvas: sky, lake, dock, angler, fish, HUD, panels.
import { SHOP, RARITY_COLOR } from './world.js';
export const W = 1280, H = 720, HORIZON = 302;
const ROD_TIP = { x: 356, y: 318 };
export function rodTip(G, t) {
  const bend = G.state === 'reel' ? G.tension * 46 : G.charging ? G.power * 30 : Math.sin(t * 1.3) * 4;
  return { x: ROD_TIP.x - bend * 0.4, y: ROD_TIP.y + bend };
}
function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) {
  const p = c => c.startsWith('rgb')
    ? c.match(/\d+/g).map(Number)
    : [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1), b = p(c2);
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
}
// Palettes keyed by hour: dawn gold, noon blue, dusk violet.
const SKY = [
  { h: 6,  top: '#3d4a7a', mid: '#e88a5a', low: '#ffd98a', water: '#2e6b7a', deep: '#173e4d' },
  { h: 9,  top: '#5fa8d3', mid: '#a8d8ea', low: '#fdf0c0', water: '#3a8fa8', deep: '#1d5a73' },
  { h: 15, top: '#4a90c4', mid: '#9fd0e8', low: '#f7e8b8', water: '#357f9e', deep: '#1a526e' },
  { h: 19, top: '#2e2a5e', mid: '#c65a7a', low: '#ffab5e', water: '#33506e', deep: '#16283e' },
];
function palette(hour) {
  let a = SKY[0], b = SKY[SKY.length - 1];
  for (let i = 0; i < SKY.length - 1; i++) if (hour >= SKY[i].h && hour <= SKY[i + 1].h) { a = SKY[i]; b = SKY[i + 1]; break; }
  const t = Math.max(0, Math.min(1, (hour - a.h) / Math.max(0.01, b.h - a.h)));
  const out = {};
  for (const k of ['top', 'mid', 'low', 'water', 'deep']) out[k] = mix(a[k], b[k], t);
  return out;
}
function rr(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function text(c, s, x, y, size, color = '#fff', align = 'left', weight = 'bold') {
  c.font = `${weight} ${size}px Georgia, serif`; c.textAlign = align; c.textBaseline = 'middle';
  c.fillStyle = 'rgba(10,16,28,.55)'; c.fillText(s, x + 2, y + 2);
  c.fillStyle = color; c.fillText(s, x, y);
}
export function drawFish(c, x, y, size, sp, dir = 1, alpha = 1, tilt = 0, silhouette = false) {
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(dir * size, size); c.globalAlpha = alpha;
  const body = silhouette ? 'rgba(12,38,52,.75)' : sp.body;
  const belly = silhouette ? 'rgba(12,38,52,.75)' : sp.belly;
  const fin = silhouette ? 'rgba(12,38,52,.75)' : sp.fin;
  // tail
  c.fillStyle = fin; c.beginPath();
  c.moveTo(-0.85, 0); c.quadraticCurveTo(-1.45, -0.55, -1.35, -0.05);
  c.quadraticCurveTo(-1.45, 0.5, -0.85, 0); c.fill();
  // body
  const g = c.createLinearGradient(0, -0.5, 0, 0.5);
  g.addColorStop(0, body); g.addColorStop(0.65, body); g.addColorStop(1, belly);
  c.fillStyle = g; c.beginPath();
  c.moveTo(-0.95, 0); c.quadraticCurveTo(-0.2, -0.62, 0.55, -0.34);
  c.quadraticCurveTo(1.05, -0.12, 1.08, 0); c.quadraticCurveTo(1.05, 0.14, 0.5, 0.36);
  c.quadraticCurveTo(-0.25, 0.6, -0.95, 0); c.fill();
  if (!silhouette) {
    c.strokeStyle = sp.stripe; c.lineWidth = 0.09; c.globalAlpha = alpha * 0.55;
    for (const sx of [-0.35, 0.05, 0.42]) { c.beginPath(); c.moveTo(sx, -0.42); c.quadraticCurveTo(sx + 0.14, 0, sx, 0.42); c.stroke(); }
    c.globalAlpha = alpha;
    c.fillStyle = fin; c.beginPath(); // dorsal + pectoral fins
    c.moveTo(-0.25, -0.45); c.quadraticCurveTo(0.15, -0.85, 0.45, -0.38); c.quadraticCurveTo(0.05, -0.3, -0.25, -0.45); c.fill();
    c.beginPath(); c.moveTo(0.25, 0.18); c.quadraticCurveTo(0.05, 0.62, 0.5, 0.5); c.quadraticCurveTo(0.45, 0.25, 0.25, 0.18); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(0.78, -0.12, 0.11, 0, 7); c.fill();
    c.fillStyle = '#14202c'; c.beginPath(); c.arc(0.82, -0.12, 0.06, 0, 7); c.fill();
    c.strokeStyle = 'rgba(20,32,44,.6)'; c.lineWidth = 0.045;
    c.beginPath(); c.arc(0.62, 0, 0.3, -1.1, 1.1); c.stroke();
    c.beginPath(); c.moveTo(0.92, 0.14); c.quadraticCurveTo(1.04, 0.05, 1.08, 0); c.stroke();
  }
  c.restore();
}
function drawSky(c, G, t, pal) {
  const g = c.createLinearGradient(0, 0, 0, HORIZON + 40);
  g.addColorStop(0, pal.top); g.addColorStop(0.62, pal.mid); g.addColorStop(1, pal.low);
  c.fillStyle = g; c.fillRect(0, 0, W, HORIZON + 2);
  const dayT = Math.max(0, Math.min(1, (G.hour - 6) / 13));
  const sx = lerp(180, 1080, dayT), sy = HORIZON - 26 - Math.sin(dayT * Math.PI) * 190;
  const glow = c.createRadialGradient(sx, sy, 8, sx, sy, 190);
  glow.addColorStop(0, 'rgba(255,236,170,.95)'); glow.addColorStop(0.25, 'rgba(255,196,110,.45)'); glow.addColorStop(1, 'rgba(255,180,90,0)');
  c.fillStyle = glow; c.fillRect(sx - 200, sy - 200, 400, 400);
  c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(sx, sy, 34, 0, 7); c.fill();
  c.fillStyle = '#ffe08a'; c.beginPath(); c.arc(sx, sy, 27, 0, 7); c.fill();
  // clouds
  c.fillStyle = 'rgba(255,246,230,.75)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + t * (4 + i)) % (W + 260)) - 130, cy = 44 + (i % 3) * 42, s = 0.7 + (i % 4) * 0.22;
    c.beginPath();
    c.ellipse(cx, cy, 62 * s, 17 * s, 0, 0, 7); c.ellipse(cx + 38 * s, cy + 5, 44 * s, 13 * s, 0, 0, 7);
    c.ellipse(cx - 42 * s, cy + 6, 40 * s, 12 * s, 0, 0, 7); c.fill();
  }
  // birds
  c.strokeStyle = 'rgba(30,40,60,.8)'; c.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    const bx = 240 + i * 150 + Math.sin(t * 0.4 + i) * 18, by = 92 + (i % 3) * 26 + Math.cos(t + i) * 4;
    const flap = Math.sin(t * 7 + i * 2) * 6;
    c.beginPath(); c.moveTo(bx - 13, by + flap); c.quadraticCurveTo(bx - 4, by - 5, bx, by);
    c.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap); c.stroke();
  }
  // far mountains + pine shore
  c.fillStyle = mix(pal.top, '#22304e', 0.45); c.beginPath(); c.moveTo(0, HORIZON);
  for (const [x, y] of [[0, 250], [150, 176], [300, 238], [470, 158], [640, 232], [800, 186], [960, 244], [1120, 190], [1280, 246], [1280, HORIZON]]) c.lineTo(x, y);
  c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,240,220,.35)'; c.beginPath();
  c.moveTo(438, 182); c.lineTo(470, 158); c.lineTo(504, 184); c.lineTo(484, 178); c.lineTo(470, 190); c.lineTo(456, 178); c.closePath(); c.fill();
  c.fillStyle = '#1e3d33';
  for (let x = 6; x < W; x += 26) {
    const hgt = 34 + ((x * 37) % 30);
    c.beginPath(); c.moveTo(x, HORIZON + 2); c.lineTo(x + 11, HORIZON - hgt); c.lineTo(x + 22, HORIZON + 2); c.closePath(); c.fill();
  }
  c.fillStyle = 'rgba(255,244,220,.20)'; c.fillRect(0, HORIZON - 16, W, 20); // dawn mist
}
function drawWater(c, G, t, pal) {
  const g = c.createLinearGradient(0, HORIZON, 0, H);
  g.addColorStop(0, pal.water); g.addColorStop(0.35, mix(pal.water, pal.deep, 0.55)); g.addColorStop(1, pal.deep);
  c.fillStyle = g; c.fillRect(0, HORIZON, W, H - HORIZON);
  const dayT = Math.max(0, Math.min(1, (G.hour - 6) / 13));
  const sx = lerp(180, 1080, dayT);
  for (let i = 0; i < 46; i++) { // sun glitter path
    const y = HORIZON + 8 + i * 9, spread = 26 + i * 3.4;
    const x = sx + Math.sin(i * 12.9898) * spread + Math.sin(t * 2 + i) * 7;
    c.strokeStyle = `rgba(255,220,150,${0.5 - i * 0.008})`; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(x - 14 - i * 0.5, y); c.lineTo(x + 14 + i * 0.5, y); c.stroke();
  }
  c.strokeStyle = 'rgba(220,245,255,.16)'; c.lineWidth = 1.6;
  for (let i = 0; i < 34; i++) {
    const y = HORIZON + 18 + ((i * 53) % 380), x = (i * 197 + Math.sin(t * 0.8 + i) * 22) % W;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 26, y - 3, x + 52, y); c.stroke();
  }
  // lily beds
  for (let i = 0; i < 9; i++) {
    const x = 452 + (i * 67) % 190, y = 392 + ((i * 41) % 120);
    c.fillStyle = i % 3 ? '#2f7a4d' : '#3c9463';
    c.beginPath(); c.ellipse(x, y, 27, 10, 0.15, 0.35, 6.0); c.fill();
    if (i % 4 === 0) { c.fillStyle = '#ffb7d5'; c.beginPath(); c.arc(x + 8, y - 5, 6, 0, 7); c.fill();
      c.fillStyle = '#ffd94d'; c.beginPath(); c.arc(x + 8, y - 5, 2.6, 0, 7); c.fill(); }
  }
  // reeds at the right edge
  for (let i = 0; i < 16; i++) {
    const x = 918 + i * 7 + Math.sin(i * 9) * 4, sway = Math.sin(t * 1.2 + i) * 5, hgt = 92 + (i * 29) % 56;
    c.strokeStyle = i % 2 ? '#2c6b42' : '#3f8a55'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(x, 512); c.quadraticCurveTo(x + sway * 0.4, 512 - hgt * 0.6, x + sway, 512 - hgt); c.stroke();
    if (i % 3 === 0) { c.fillStyle = '#7a4a26'; rr(c, x + sway - 4, 512 - hgt - 16, 8, 26, 4); c.fill(); }
  }
  for (const r of G.ripples) {
    c.strokeStyle = `rgba(235,250,255,${Math.max(0, 0.75 - r.age * 0.7)})`; c.lineWidth = 2.2;
    c.beginPath(); c.ellipse(r.x, r.y, 8 + r.age * 52, 3 + r.age * 15, 0, 0, 7); c.stroke();
  }
}
function drawDock(c, G, t) {
  c.fillStyle = 'rgba(10,30,44,.35)';
  c.beginPath(); c.ellipse(170, 566, 230, 26, 0, 0, 7); c.fill();
  for (const px of [52, 168, 292]) { // posts
    c.fillStyle = '#4a3421'; c.fillRect(px, 492, 17, 118);
    c.fillStyle = '#5d422a'; c.fillRect(px, 492, 6, 118);
  }
  for (let i = 0; i < 7; i++) { // planks, slight perspective
    const x = -10 + i * 50, y = 486 - i * 2.4;
    c.fillStyle = i % 2 ? '#8a6238' : '#9a7040';
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + 52, y - 3); c.lineTo(x + 58, y + 22); c.lineTo(x + 4, y + 25); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(60,38,18,.5)'; c.lineWidth = 1.4; c.stroke();
  }
  // creel basket + lantern + sign
  c.fillStyle = '#a87c44'; c.beginPath();
  c.moveTo(66, 486); c.lineTo(126, 486); c.lineTo(116, 442); c.lineTo(76, 442); c.closePath(); c.fill();
  c.strokeStyle = '#6e4f24'; c.lineWidth = 3; c.stroke();
  c.beginPath(); c.arc(96, 442, 24, Math.PI, 0); c.stroke();
  if (G.creel.length) drawFish(c, 96, 438, 21, G.creel[G.creel.length - 1].sp, 1, 1, -0.35);
  c.fillStyle = '#3a2c1c'; c.fillRect(140, 404, 7, 82);
  const flick = 0.85 + Math.sin(t * 11) * 0.15;
  const lg = c.createRadialGradient(143, 396, 2, 143, 396, 46);
  lg.addColorStop(0, `rgba(255,214,130,${0.75 * flick})`); lg.addColorStop(1, 'rgba(255,190,90,0)');
  c.fillStyle = lg; c.fillRect(94, 348, 98, 98);
  c.fillStyle = '#ffd98a'; rr(c, 133, 384, 20, 25, 4); c.fill();
  c.strokeStyle = '#3a2c1c'; c.lineWidth = 2.4; c.stroke();
  c.save(); c.translate(112, 540); c.rotate(-0.02);
  c.fillStyle = '#6e4f24'; rr(c, -88, -21, 176, 42, 6); c.fill();
  c.strokeStyle = '#4a3421'; c.lineWidth = 3; c.stroke();
  text(c, 'DAWNLIGHT DOCK', 0, 1, 17, '#ffe9bb', 'center'); c.restore();
}
function drawAngler(c, G, t) {
  const x = 238, feet = 474, bob = Math.sin(t * 1.6) * 2;
  const lean = G.state === 'reel' ? -G.tension * 10 : G.charging ? -G.power * 12 : 0;
  c.strokeStyle = '#2c3e57'; c.lineWidth = 13; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, feet - 58 + bob); c.lineTo(x - 15, feet); c.stroke();
  c.beginPath(); c.moveTo(x, feet - 58 + bob); c.lineTo(x + 19, feet); c.stroke();
  c.fillStyle = '#20344d'; rr(c, x - 29, feet - 6, 30, 10, 4); c.fill(); rr(c, x + 6, feet - 6, 32, 10, 4); c.fill();
  c.strokeStyle = '#c95f3d'; c.lineWidth = 21; // rust-red coat
  c.beginPath(); c.moveTo(x, feet - 56 + bob); c.lineTo(x + 7 + lean, feet - 112 + bob); c.stroke();
  c.fillStyle = '#e8a06a'; c.beginPath(); c.arc(x + 11 + lean, feet - 128 + bob, 17, 0, 7); c.fill(); // head
  c.fillStyle = '#e9c46a'; c.beginPath(); c.ellipse(x + 11 + lean, feet - 140 + bob, 30, 8, -0.06, 0, 7); c.fill(); // hat
  c.beginPath(); c.ellipse(x + 10 + lean, feet - 147 + bob, 17, 11, 0, Math.PI, 0); c.fill();
  c.fillStyle = '#8a5a33'; c.beginPath(); c.arc(x + 17 + lean, feet - 116 + bob, 9, 0.2, 2.6); c.fill(); // beard
  const hand = { x: x + 40 + lean, y: feet - 96 + bob };
  c.strokeStyle = '#c95f3d'; c.lineWidth = 11;
  c.beginPath(); c.moveTo(x + 7 + lean, feet - 106 + bob); c.lineTo(hand.x, hand.y); c.stroke();
  c.fillStyle = '#e8a06a'; c.beginPath(); c.arc(hand.x, hand.y, 7, 0, 7); c.fill();
  // rod, bent by charge / tension
  const tip = rodTip(G, t);
  c.strokeStyle = '#5d422a'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(hand.x - 22, hand.y + 16);
  c.quadraticCurveTo(lerp(hand.x, tip.x, 0.55), lerp(hand.y, tip.y, 0.55) - 14, tip.x, tip.y); c.stroke();
  c.fillStyle = '#c9a44e'; c.beginPath(); c.arc(hand.x + 4, hand.y + 10, 9, 0, 7); c.fill();
  c.strokeStyle = '#8a6d2a'; c.lineWidth = 2; c.stroke();
  return tip;
}
function drawLine(c, G, t, tip) {
  let end = null;
  if (G.state === 'fly' || G.state === 'wait' || G.state === 'bite') end = G.bobber;
  if (G.state === 'reel' && G.hooked) end = { x: G.hooked.x + G.hooked.dir * 34, y: G.hooked.y - 6 };
  if (!end) return;
  const taut = G.state === 'reel';
  c.strokeStyle = taut && G.tension > 0.85 ? 'rgba(255,90,70,.95)' : 'rgba(245,250,255,.9)';
  c.lineWidth = taut ? 2.4 : 1.7;
  c.beginPath(); c.moveTo(tip.x, tip.y);
  const sag = taut ? 6 : 42;
  c.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + sag * 0.4, end.x, end.y);
  c.stroke();
  if (G.state !== 'reel') { // bobber
    const dip = G.state === 'bite' ? 7 + Math.sin(t * 26) * 3 : Math.sin(t * 2.4) * 2.4;
    c.fillStyle = '#f4f1e6'; c.beginPath(); c.arc(end.x, end.y + dip, 9, 0, 7); c.fill();
    c.fillStyle = '#e2452e'; c.beginPath(); c.arc(end.x, end.y + dip, 9, Math.PI, 0); c.fill();
    c.strokeStyle = 'rgba(20,30,40,.5)'; c.lineWidth = 1.6; c.beginPath(); c.arc(end.x, end.y + dip, 9, 0, 7); c.stroke();
    if (G.state === 'bite') {
      text(c, '!', end.x, end.y - 46 + Math.sin(t * 18) * 4, 52, '#ffd94d', 'center');
      c.strokeStyle = 'rgba(255,217,77,.9)'; c.lineWidth = 3;
      c.beginPath(); c.ellipse(end.x, end.y + 4, 30 + Math.sin(t * 14) * 6, 9, 0, 0, 7); c.stroke();
    }
  }
}
function clockLabel(hour) {
  const h = Math.floor(hour), m = Math.floor((hour - h) * 60);
  return `${h}:${String(m).padStart(2, '0')}`;
}
function drawHud(c, G, t) {
  c.fillStyle = 'rgba(13,22,38,.78)'; rr(c, 14, 12, 1252, 62, 14); c.fill();
  c.strokeStyle = 'rgba(255,217,138,.55)'; c.lineWidth = 2; c.stroke();
  text(c, '✦ Dawnlight Dock', 30, 44, 27, '#ffe9bb');
  text(c, `Day ${G.day}`, 292, 44, 21, '#bfe3ff');
  // day arc
  const ax = 392, ay = 50;
  c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 3;
  c.beginPath(); c.arc(ax, ay, 34, Math.PI, 0); c.stroke();
  const dt = Math.max(0, Math.min(1, (G.hour - 6) / 13));
  c.fillStyle = '#ffd94d'; c.beginPath();
  c.arc(ax + Math.cos(Math.PI - dt * Math.PI) * 34, ay - Math.sin(dt * Math.PI) * 34, 7, 0, 7); c.fill();
  text(c, clockLabel(G.hour), 448, 36, 26, '#fff');
  text(c, G.hour < 8.5 ? 'dawn bite!' : G.hour > 17 ? 'dusk bite!' : 'daylight', 448, 60, 15, '#ffd98a');
  text(c, `Caught ${G.caughtCount}`, 580, 44, 28, '#a8f0c0');
  text(c, `${G.coins} coins`, 775, 44, 26, '#ffd94d');
  const creelValue = G.creel.reduce((a, f) => a + f.value, 0);
  text(c, `Creel ${creelValue}c`, 900, 44, 23, '#ffe9bb');
  text(c, `Day worth ${G.soldTotal + creelValue}c`, 1046, 44, 23, '#ffc4dd');
  // creel log panel
  c.fillStyle = 'rgba(13,22,38,.74)'; rr(c, 1018, 86, 248, 452, 14); c.fill();
  c.strokeStyle = 'rgba(255,217,138,.45)'; c.lineWidth = 2; c.stroke();
  text(c, 'CREEL LOG', 1142, 112, 22, '#ffe9bb', 'center');
  text(c, `${G.caughtCount} caught · best ${G.best ? G.best.kg + ' kg' : '—'}`, 1142, 138, 15, '#bfe3ff', 'center');
  const rows = G.creel.slice(-9).reverse();
  if (!rows.length) {
    text(c, 'nothing yet —', 1142, 210, 17, '#9fb8cc', 'center');
    text(c, 'cast into the light', 1142, 236, 17, '#9fb8cc', 'center');
  }
  rows.forEach((f, i) => {
    const y = 172 + i * 34;
    drawFish(c, 1052, y, 15, f.sp, 1);
    text(c, f.sp.name, 1082, y - 7, 16, RARITY_COLOR[f.sp.rarity]);
    text(c, `${f.kg} kg · ${f.value}c`, 1082, y + 11, 14, '#d7e6f2');
  });
  const ly = Math.max(292, 172 + rows.length * 34 + 14);
  c.strokeStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.moveTo(1036, ly - 12); c.lineTo(1248, ly - 12); c.stroke();
  text(c, `Sold today  ${G.soldTotal}c`, 1038, ly + 8, 17, '#d7e6f2');
  text(c, `In creel  ${creelValue}c`, 1038, ly + 34, 17, '#d7e6f2');
  text(c, `DAY WORTH  ${G.soldTotal + creelValue}c`, 1038, ly + 64, 20, '#ffd94d');
  text(c, 'S shop · sell & gear', 1142, 516, 15, '#9fb8cc', 'center');
}
function drawPrompt(c, G, t) {
  if (G.shopOpen || G.state === 'ledger' || G.state === 'caught') return;
  c.fillStyle = 'rgba(13,22,38,.72)'; rr(c, 238, 648, 640, 56, 14); c.fill();
  c.strokeStyle = 'rgba(255,217,138,.4)'; c.lineWidth = 1.6; c.stroke();
  text(c, G.message, 558, 668, 24, '#fff', 'center');
  text(c, G.submessage, 558, 692, 16, '#bfe3ff', 'center');
  if (G.charging || G.state === 'aim') { // power meter
    const x = 238, y = 620, w = 640;
    c.fillStyle = 'rgba(13,22,38,.7)'; rr(c, x, y, w, 20, 9); c.fill();
    const grad = c.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#57c785'); grad.addColorStop(0.65, '#ffd94d'); grad.addColorStop(1, '#e2452e');
    c.fillStyle = grad; if (G.power > 0.01) { rr(c, x + 3, y + 3, (w - 6) * G.power, 14, 7); c.fill(); }
    text(c, 'POWER', x + w + 14, y + 11, 15, '#ffe9bb');
  }
  if (G.state === 'reel' && G.hooked) { // tension meter: keep the needle in the green
    const x = 268, y = 604, w = 580, green = G.greenZone();
    c.fillStyle = 'rgba(13,22,38,.82)'; rr(c, x - 14, y - 42, w + 28, 92, 14); c.fill();
    c.strokeStyle = 'rgba(255,217,138,.5)'; c.lineWidth = 2; c.stroke();
    text(c, `REEL!  ${G.hooked.sp.name} · ${Math.max(0, G.reelDist).toFixed(0)} m out`, x + w / 2, y - 26, 21, '#fff', 'center');
    c.fillStyle = '#c0392b'; rr(c, x, y, w, 22, 10); c.fill();
    c.fillStyle = '#e9c46a'; c.fillRect(x + w * 0.16, y, w * (green[0] - 0.16), 22);
    c.fillStyle = '#3fae5a'; c.fillRect(x + w * green[0], y, w * (green[1] - green[0]), 22);
    c.fillStyle = '#e9c46a'; c.fillRect(x + w * green[1], y, w * (0.93 - green[1]), 22);
    const nx = x + w * Math.max(0, Math.min(1, G.tension));
    c.fillStyle = '#fff'; c.beginPath();
    c.moveTo(nx, y - 7); c.lineTo(nx - 9, y - 20); c.lineTo(nx + 9, y - 20); c.closePath(); c.fill();
    c.fillRect(nx - 2.5, y - 4, 5, 30);
    const pull = G.pullDir;
    text(c, pull < 0 ? '◀ A  lean left!' : pull > 0 ? 'lean right!  D ▶' : 'steady…', x + w / 2, y + 38, 19,
      pull === 0 ? '#bfe3ff' : (Math.sin(t * 10) > 0 ? '#ffd94d' : '#fff'), 'center');
  }
}
function drawCard(c, G, t) {
  if (G.state !== 'caught' || !G.card) return;
  const f = G.card, pop = Math.min(1, f.t * 3.2), s = 0.8 + 0.2 * pop;
  c.save(); c.translate(520, 330); c.scale(s, s);
  c.fillStyle = 'rgba(16,28,46,.92)'; rr(c, -265, -168, 530, 336, 22); c.fill();
  c.strokeStyle = RARITY_COLOR[f.sp.rarity]; c.lineWidth = 4; c.stroke();
  for (let i = 0; i < 22; i++) { // sparkles
    const a = i * 2.4 + t * 1.6, r = 150 + (i % 5) * 26;
    c.fillStyle = `rgba(255,224,140,${0.35 + 0.4 * Math.abs(Math.sin(t * 3 + i))})`;
    c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r * 0.62 - 20, 3.4, 0, 7); c.fill();
  }
  text(c, f.sp.rarity.toUpperCase() + ' CATCH!', 0, -132, 30, RARITY_COLOR[f.sp.rarity], 'center');
  drawFish(c, 0, -34, 118, f.sp, 1, 1, Math.sin(t * 2.2) * 0.06);
  text(c, f.sp.name, 0, 62, 42, '#fff', 'center');
  text(c, `${f.kg} kg   ·   worth ${f.value} coins`, 0, 104, 25, '#ffd94d', 'center');
  text(c, `Catch #${G.caughtCount} today — click / Space to cast again`, 0, 142, 18, '#bfe3ff', 'center');
  c.restore();
}
function drawShop(c, G, t) {
  if (!G.shopOpen && G.state !== 'ledger') return;
  const ledger = G.state === 'ledger';
  c.fillStyle = 'rgba(8,12,24,.45)'; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(18,30,50,.96)'; rr(c, 252, 92, 640, 540, 22); c.fill();
  c.strokeStyle = '#ffd98a'; c.lineWidth = 3; c.stroke();
  text(c, ledger ? `End of Day ${G.day} — the Ledger` : 'Dockside Shop', 572, 134, 34, '#ffe9bb', 'center');
  const creelValue = G.creel.reduce((a, f) => a + f.value, 0);
  if (ledger) {
    const rows = [
      ['Fish caught', `${G.caughtCount}`], ['Fish that got away', `${G.escaped}`],
      ['Best fish', G.best ? `${G.best.sp.name} · ${G.best.kg} kg` : '—'],
      ['Sold at the shop', `${G.soldTotal} coins`], ['Still in the creel', `${creelValue} coins`],
    ];
    rows.forEach(([k, v], i) => {
      text(c, k, 330, 196 + i * 44, 23, '#d7e6f2');
      text(c, v, 812, 196 + i * 44, 23, '#fff', 'right');
    });
    c.strokeStyle = 'rgba(255,217,138,.6)'; c.beginPath(); c.moveTo(322, 424); c.lineTo(822, 424); c.stroke();
    text(c, 'WHAT THE DAY WAS WORTH', 572, 458, 24, '#bfe3ff', 'center');
    text(c, `${G.soldTotal + creelValue} coins`, 572, 502, 52, '#ffd94d', 'center');
    text(c, 'Press Enter — sell the creel & start a new dawn', 572, 562, 21, '#a8f0c0', 'center');
    text(c, 'S opens the shop instead', 572, 594, 16, '#9fb8cc', 'center');
    return;
  }
  text(c, `${G.coins} coins   ·   creel worth ${creelValue}c   ·   day worth ${G.soldTotal + creelValue}c`, 572, 176, 21, '#ffd94d', 'center');
  SHOP.forEach((item, i) => {
    const y = 226 + i * 76, lv = G.gear[item.id], maxed = lv >= item.max;
    const price = maxed ? null : item.price[lv];
    c.fillStyle = 'rgba(255,255,255,.06)'; rr(c, 292, y - 32, 560, 64, 12); c.fill();
    text(c, `${i + 1}`, 322, y, 26, '#ffd94d', 'center');
    text(c, item.name, 352, y - 12, 24, '#fff');
    text(c, item.desc, 352, y + 16, 16, '#9fb8cc');
    text(c, '●'.repeat(lv) + '○'.repeat(item.max - lv), 648, y, 20, '#a8f0c0', 'center');
    text(c, maxed ? 'MAX' : `${price}c`, 824, y, 24, maxed ? '#9fb8cc' : (G.coins >= price ? '#ffd94d' : '#e88a7a'), 'right');
  });
  text(c, `B — sell whole creel (+${Math.round(creelValue * (G.gear.net ? 1.25 : 1))}c)`, 572, 548, 23, '#a8f0c0', 'center');
  text(c, '1–4 buy gear · S or Esc back to the water', 572, 586, 17, '#9fb8cc', 'center');
}
export function draw(c, G, t) {
  const pal = palette(G.hour);
  drawSky(c, G, t, pal);
  drawWater(c, G, t, pal);
  // spot labels
  for (const [x, name] of [[535, 'Lily Beds'], [750, 'Deep Channel'], [935, 'Reed Edge']])
    text(c, name, x, HORIZON + 26, 16, 'rgba(240,250,255,.85)', 'center');
  // fish shadows under the surface
  for (const s of G.shadows) {
    const wig = Math.sin(t * 3 + s.phase) * 0.08;
    drawFish(c, s.x, s.y, s.size, s.sp, s.dir, 0.8, wig * s.dir, true);
  }
  if (G.state === 'aim' || G.charging) { // aim target rings
    const pulse = 1 + Math.sin(t * 5) * 0.12;
    c.strokeStyle = 'rgba(255,217,77,.95)'; c.lineWidth = 3;
    c.beginPath(); c.ellipse(G.aimX, G.aimY, 34 * pulse, 12 * pulse, 0, 0, 7); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2;
    c.beginPath(); c.ellipse(G.aimX, G.aimY, 17 * pulse, 6 * pulse, 0, 0, 7); c.stroke();
    text(c, G.aimSpot.name, G.aimX, G.aimY - 34, 18, '#ffe9bb', 'center');
  }
  drawDock(c, G, t);
  const tip = drawAngler(c, G, t);
  drawLine(c, G, t, tip);
  if (G.state === 'reel' && G.hooked) {
    const h = G.hooked;
    drawFish(c, h.x, h.y, h.size, h.sp, h.dir, 1, h.tilt);
    for (const p of G.particles) {
      c.fillStyle = `rgba(235,250,255,${Math.max(0, 0.9 - p.age)})`;
      c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill();
    }
  }
  // foreground grass silhouettes frame the bottom corners
  c.strokeStyle = 'rgba(16,42,34,.9)'; c.lineWidth = 5; c.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const left = i < 11, x = left ? 8 + i * 17 : 1010 + (i - 11) * 24;
    const sway = Math.sin(t * 1.4 + i * 1.7) * 7, hgt = 52 + (i * 31) % 58;
    c.beginPath(); c.moveTo(x, H + 4);
    c.quadraticCurveTo(x + sway * 0.4, H - hgt * 0.6, x + sway, H - hgt); c.stroke();
  }
  drawHud(c, G, t);
  drawPrompt(c, G, t);
  drawCard(c, G, t);
  drawShop(c, G, t);
}
