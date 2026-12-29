'use strict';
/* The night lookout, drawn in text: one grid of characters, one <pre> per colour. */
(() => {
const art = document.querySelector('.art');
const COLOURS = {
  star: '#6d8296', bright: '#dbe4e6', halo: '#4d5a63', moon: '#e3e8ea', rim: '#b4c0c8', crater: '#b9b3a0', sea: '#71828f', sea2: '#93a3ae', dusk: '#71828f', night: '#33475a', night2: '#27394a',
  far: '#2b4456', far2: '#39586a', pine: '#2f5f5e', pine2: '#4b8478', house: '#8a7566', roof: '#6f86a0', lit: '#ffd06b',
  bark: '#7d6358', bloom: '#8e4f69', bloom2: '#cf7f9b', bloom3: '#f6bfcf', path: '#6e6a5c', earth: '#54493f', stone: '#7d7568', grass: '#4d7f63', grass2: '#83b27c', flower: '#f2d98a',
};
const pres = Object.fromEntries(Object.entries(COLOURS).map(([k, c]) => { const p = document.createElement('pre'); p.style.color = c; art.append(p); return [k, p]; }));
const HOUSE = String.raw`
        _
   ____| |__
  /~~~~~~~~~\
 /~~~~~~~~~~~\
/_____________\
 |~##~~_~~##~|
 |~##~| |~##~|
 |____|_|____| `.slice(1).split('\n');

const FOSSILS = [['  .--.  ', ' / .. \\ ', '| (_)| |', ' \\ `-\' /', '  `--\'  '], ['o=====o'], ['><((((*>'], ['_/\\_/\\_/\\_'], ['8==8']];
let W, H, cw, lh, grid, blades = [], gust = 0, petals = [], source = null;
const put = (x, y, c, l) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < W && y >= 0 && y < H) grid[y][x] = c === null ? null : [c, l]; };
const h01 = (a, b = 0) => { let h = Math.imul(a ^ 0x9e3779b9, 2654435761) ^ Math.imul(b + 77, 2246822519); h ^= h >>> 15; h = Math.imul(h, 3266489917); return ((h ^ h >>> 13) >>> 0) / 4294967296; };
const wave = (x, s) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return h01(i, s) * (1 - u) + h01(i + 1, s) * u; };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);

// today's real moon: 0 new, .25 first quarter, .5 full. The mean moon plus its biggest wobbles (Meeus, Astronomical Algorithms), right to within an hour or so
const phase = () => {
  const d = Date.now() / 864e5 - 10957.5, s = a => Math.sin(a * Math.PI / 180), D = 297.8502 + 12.19074912 * d, sun = 357.5291 + .98560028 * d, m = 134.9634 + 13.06499295 * d;
  return (((D + 6.289 * s(m) - 2.1 * s(sun) + 1.274 * s(2 * D - m) + .658 * s(2 * D) + .214 * s(2 * m) + .11 * s(D)) / 360) % 1 + 1) % 1;
};
// how bright each part of the near side is, 0 to 9, north up: made from NASA's map of the moon (CREDITS.txt)
const FACE = `
555555555555899999998889555555555555
555555555599988889888788995555555555
555555556876554444555567998655555555
555555944445555556544443587778555555
555553333465432335655554567667855555
555542113531101222565654555656785555
555521114310001124457653345666788555
555201112110011123445123233567867555
552001111110011113432111144677767855
552101211211012133431111104778767855
521004311111111144340001003775655685
531002211221211114530001002456632375
820000111222232234321110001215831064
610000121445444222103232000003751153
620000231456643201100230000000373255
730000452345433024432441000001345535
750000232344211024465652000000224636
750000122234311222467864100221210245
650000001122322453467676531554100245
641000001212333666566678843554111244
753000001411331455668778744575212655
666121200201141455556788885446323566
666423421132221345566677995336553556
766544421242211257676767795326535457
578756101333211366666666787555547565
587976310223110266767876887767767675
557778521433322488988668877778987655
557667844524766899987787776778997655
555767654556788999988777677779876555
555677566666789999998887777786654555
555577655677789999998777778866545555
555556765567789999998777788665455555
555555777756788999987877876644555555
555555557888788999888878878655555555
555555555599989999998889985555555555
555555555555898899999988555555555555`.trim().split('\n').map(r => [...r].map(Number)), N = FACE.length;
const face = (dx, dy) => {
  const at = v => Math.max(0, Math.min(N - 1.001, (v + 1) / 2 * N - .5)), x = at(dx), y = at(dy), i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
  return (FACE[j][i] * (1 - u) + FACE[j][i + 1] * u) * (1 - v) + (FACE[j + 1][i] * (1 - u) + FACE[j + 1][i + 1] * u) * v;
};
const INK = [[2.2, ':;', 'sea'], [4.2, '+=', 'sea2'], [6.4, '%#', 'rim'], [10, '&8@', 'moon']];
function moon(cx, cy, R) {
  window.moonAt = cx * cw;   // Clawd looks at it
  const a = lh / cw, p = phase() * 2 * Math.PI, sx = Math.sin(p), sz = -Math.cos(p), full = (1 + sz) / 2;   // where the sun is, and how much of the face it lights
  for (let y = -R * 2.4; y <= R * 2.4; y++) for (let x = -R * 2.4 * a; x <= R * 2.4 * a; x++) {
    const X = Math.round(cx + x), Y = Math.round(cy + y), dx = (X - cx) / a / R, dy = (Y - cy) / R, d = Math.hypot(dx, dy);
    if (d > 1.03) { if (BAYER[(Y & 3) << 2 | X & 3] < (2.3 - d) * .42 * (.35 + .65 * full) * (1 + sx * dx / d * (1 - full))) put(X, Y, '.', 'halo'); continue; }
    // how far inside the lit side this is, along the row; the ball counts as a little bigger, so a full moon has no dark edge
    const sun = dx * (sx < 0 ? -1 : 1) + Math.sqrt(1.1 - dy * dy) * sz, [, chars, ink] = INK.find(([top]) => face(dx, dy) < top);
    // the night side is the same moon in earthlight, so it is always a whole ball
    put(X, Y, chars[Math.floor(h01(Y, X) * chars.length)], sun > .1 * Math.abs(sx) ? ink : sun > 0 ? 'dusk' : ink === 'sea' || ink === 'sea2' ? 'night2' : 'night');
  }
}

function cherry(x0, y0, h) {
  const a = lh / cw, limbs = [[-.62, .5, .15], [-.4, .66, .2], [-.14, .8, .2], [.14, .84, .19], [.4, .7, .2], [.58, .52, .15], [-.08, .6, .19], [.2, .56, .17]];
  const line = (ax, ay, bx, by, w0, w1) => { const n = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 2) || 1;
    for (let i = 0; i <= n; i++) { const t = i / n, w = w0 + (w1 - w0) * t, X = ax + (bx - ax) * t, Y = ay + (by - ay) * t; for (let k = -w / 2; k <= w / 2; k++) put(X + k, Y, k < -w / 4 ? '(' : k > w / 4 ? ')' : '|/;|\\!'[Math.floor(h01(Math.round(X + k), Math.round(Y)) * 6)], 'bark'); } };
  const fork = [x0 - h * .05 * a, y0 - h * .34], w = h * .12;
  line(x0, y0, x0 + h * .03 * a, y0 - h * .16, w * 1.5, w); line(x0 + h * .03 * a, y0 - h * .16, ...fork, w, w * .8);
  for (const [dx, dy] of limbs) line(...fork, x0 + dx * h * a * .85, y0 - dy * h * .92, w * .5, 1);
  for (let y = Math.floor(y0 - h * 1.06); y < y0 - h * .3; y++) for (let x = Math.floor(x0 - h * a * .82); x < x0 + h * a * .8; x++) {
    let light = -1;
    limbs.forEach(([dx, dy, r], i) => { const u = (x - x0 - dx * h * a) / (r * h * a), v = (y - y0 + dy * h) / (r * h), d = u * u + v * v; if (d < .72 + wave(x / 2.4 + y * 1.7, i) * .5) light = Math.max(light, .5 - u * .22 - v * .42 + (h01(x, y) - .5) * .4); });
    if (light < 0 || h01(x, y + 999) < .06) continue;
    put(x, y, light < .34 ? '.:;,'[Math.floor(h01(y, x) * 4)] : light < .68 ? 'o%*c'[Math.floor(h01(y, x) * 4)] : '@&8%'[Math.floor(h01(y, x) * 4)], light < .34 ? 'bloom' : light < .68 ? 'bloom2' : 'bloom3');
  }
  source = { x: x0, y: y0 - h * .5, w: h * a * .7, h: h * .3, ground: y0 };
}

function pine(x, y, h) {
  put(x, y, '|', 'bark');
  for (let j = 0; j < h; j++) { const w = Math.floor((j % 3 + j * .75) * .8); for (let i = -w; i <= w; i++) put(x + i, y - h + j, i === -w && w ? '/' : i === w && w ? '\\' : w ? '^*;:'[Math.floor(h01(x + i, y + j) * 4)] : '^', i < 0 || !w ? 'pine2' : 'pine'); }
}

function draw() {
  const probe = document.createElement('span'); probe.textContent = '0'.repeat(100); pres.star.replaceChildren(probe);
  cw = probe.getBoundingClientRect().width / 100; lh = parseFloat(getComputedStyle(pres.star).lineHeight);
  // the rows are counted from the foot of the room, so Clawd's path is always where he walks; whatever is below it is earth
  const height = document.querySelector('.scene').offsetHeight, room = document.querySelector('.room').getBoundingClientRect(), foot = room.bottom + scrollY, top = foot % lh;
  W = Math.ceil(document.documentElement.clientWidth / cw); H = Math.ceil((height - top) / lh - .01);
  art.style.top = top + 'px'; art.style.setProperty('--ground', foot - top + 'px');
  grid = Array.from({ length: H }, () => Array(W).fill(null)); blades = [];
  const wide = matchMedia('(min-width: 80rem)').matches, floor = Math.round((foot - top) / lh) - 1, ground = floor - 6, a = lh / cw, rows = Math.round(room.height / lh);

  // stars, never behind the words
  const boxes = [...document.querySelectorAll('main img, h1, .bio, .find a, h2, .tabs, .credits a, ' + (wide ? '.panels' : '.panel.on li'))].map(e => e.getBoundingClientRect())
    .map(b => [b.left / cw - 2, (b.top + scrollY - top) / lh - 1, b.right / cw + 2, (b.bottom + scrollY - top) / lh + 1]);
  const free = (x, y) => !boxes.some(b => x > b[0] && x < b[2] && y > b[1] && y < b[3]);
  for (let i = 0; i < W * H / 42; i++) { const x = Math.floor(h01(i, 1) * W), y = Math.floor(h01(i, 2) * H), k = h01(i, 3); if (free(x, y)) put(x, y, k < .62 ? '.' : k < .82 ? "'" : k < .94 ? '+' : '*', k < .8 ? 'star' : 'bright'); }

  const roomTop = Math.ceil((room.top + scrollY - top) / lh);
  if (wide) moon(W * .63, H * .25, Math.min(10, H * .16, W * .05)); else if (rows < 22) moon(W * .85, 6, 4.5);   // a low, wide window: no room over the house, so beside the name
  else { const R = Math.max(3, Math.min(8, (rows - 17) / 2, W * .24 / a - 1)); moon(W * .24, roomTop + R - .5, R); }

  // mountains far away, then a hill with pines and a house
  const tall = wide ? 1 : Math.min(1, rows / 40), ridge = x => (9 + wave(x / 26, 5) * 9 + wave(x / 7, 6) * 2.5) * tall;
  for (let x = 0; x < W; x++) { const r = Math.round(ridge(x)), up = ridge(x + 1) - ridge(x - 1); for (let y = ground - r; y <= ground; y++) { const d = y - ground + r; put(x, y, d === 0 ? (up > .35 ? '/' : up < -.35 ? '\\' : '-') : h01(x, y) < .5 - d * .03 ? (d < 4 ? "'" : '.') : ' ', d < 4 ? 'far2' : 'far'); } }
  const hill = x => 2 + wave(x / 34, 9) * 4;
  for (let x = 0; x < W; x++) for (let y = Math.round(ground - hill(x)); y <= ground; y++) put(x, y, h01(x, y) < .4 ? ':' : h01(y, x) < .3 ? ',' : ' ', 'pine');
  const hx = Math.floor(W * (wide ? .36 : .04)), hy = Math.round(ground - 2);
  for (let i = 0; i < W / 7; i++) { const x = Math.floor((i + h01(i, 20) * .9) * 7), h = 5 + Math.floor(h01(i, 21) * (wide ? 9 : 5)); if (Math.abs(x - hx - 7) > 13 && h01(i, 22) < .8 && x < W * (wide ? .72 : .5)) pine(x, Math.round(ground - hill(x) * .5 + h01(i, 23) * 2), h); }
  HOUSE.forEach((l, j) => [...l].forEach((c, i) => { if (c !== ' ') put(hx + i, hy - HOUSE.length + 1 + j, c === '~' ? ' ' : c, c === '#' ? 'lit' : j < 5 ? 'roof' : 'house'); }));

  // the ground: grass, a path, grass
  blades.top = ground; blades.end = floor + 1;
  for (let x = 0; x < W; x++) {
    for (let y = ground; y <= floor; y++) {
      const path = y > ground + 1 && y < floor - 1; put(x, y, path ? (h01(x, y) < .22 ? '.' : h01(x, y) < .3 ? '-' : ' ') : ' ', 'path');
      if (!path && (y !== ground || h01(x, 31) < .6)) { put(x, y, '|', h01(x, y) < .3 ? 'grass2' : 'grass'); blades.push([x, y, h01(x, y + 50)]); }
    }
    if (h01(x, 40) < .05) put(x, floor - 1, '*', 'flower'); if (h01(x, 41) < .04) put(x, ground, 'o', 'flower');
  }
  cherry(W * (wide ? .87 : .76), ground + 1, wide ? Math.min(38, H * .6, W * .155) : Math.min(30, rows * .74, W * .34));
  // under the grass: earth, pebbles, roots, and somebody who's been down there for a very long time
  const bare = (x, y) => !free(x, y);
  const bury = (x, y, s, l) => [...s].forEach((c, i) => { if (!bare(x + i, y)) put(x + i, y, c, l); });
  for (let x = 0; x < W; x++) for (let y = floor + 1; y < H; y++) { const deep = y - floor, k = h01(x, y + 7) / Math.max(.3, 1 - Math.max(0, deep - 4) / 12); if (!bare(x, y)) put(x, y, k < .3 ? '.' : k < .46 ? ':' : k < .56 ? ',' : k < .6 ? '~' : deep === 1 && k < .85 ? '"' : ' ', 'earth'); }
  for (let i = 0; i < W / 9; i++) bury(Math.floor((i + h01(i, 60)) * 9), floor + 2 + Math.floor(h01(i, 61) * 3), ['o', '()', 'O', '(_)', 'o.'][Math.floor(h01(i, 62) * 5)], 'stone');
  if (wide) bury(Math.floor(W * .52), H - 1, '><((((*>', 'crater');
  else {   // more earth here, so more of it to find, wherever there are no words
    for (let i = 0; i < W * (H - floor) / 160; i++) bury(Math.floor(h01(i, 70) * W), floor + 5 + Math.floor(h01(i, 71) * (H - floor - 5)), ['o', '()', '(_)', 'o.'][Math.floor(h01(i, 72) * 4)], 'stone');
    const taken = []; FOSSILS.forEach((s, n) => { const w = s[0].length, h = s.length;
      for (let i = 0; i < 60; i++) { const x = 1 + Math.floor(h01(i, 80 + n) * (W - w - 2)), y = floor + 3 + Math.floor(h01(i, 90 + n) * (H - floor - h - 3)); let ok = !taken.some(t => Math.abs(t - y) < 7);
        for (let j = 0; ok && j < h; j++) for (let k = 0; k < w; k++) if (bare(x + k, y + j)) ok = false;
        if (ok) { s.forEach((l, j) => bury(x, y + j, l, 'crater')); taken.push(y); break; } } });
  }
  const rx = Math.round(W * (wide ? .87 : .76)); [[-9, 2, '_.-~'], [-3, 1, '/(|)\\'], [2, 2, '\\~-._'], [-2, 3, '/ |'], [6, 3, "'~-."]].forEach(([a, b, s]) => bury(rx + a, floor + b, s, 'bark'));
  // the tree must not cover the words either
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (grid[y][x] && !free(x, y) && y < roomTop) grid[y][x] = null;
  sway(); Object.keys(pres).forEach(paint); if (petals.length !== (wide ? 22 : 9)) scatter(wide);
}

// the grass moves all the time, so its layers are only as tall as the grass
const paint = l => { const g = l === 'grass' || l === 'grass2', from = g ? blades.top : 0; if (g) { pres[l].className = 'moves'; pres[l].style.top = from * lh + 'px'; pres[l].style.height = (blades.end - from) * lh + 'px'; } pres[l].textContent = (g ? grid.slice(from, blades.end) : grid).map(row => row.map(c => c && c[1] === l ? c[0] : ' ').join('')).join('\n'); };
function sway() {
  for (const [x, y, k] of blades) { const c = grid[y][x]; if (!c || (c[1] !== 'grass' && c[1] !== 'grass2')) continue; const lean = Math.sin(x / 9 - gust / 5 + k * 5); c[0] = lean > .6 ? '/' : lean < -.8 ? '\\' : k < .3 ? ',' : k < .5 ? ';' : k < .7 ? "'" : '|'; }
}

// petals let go of the tree and drift to the left
function scatter(wide) {
  petals.forEach(p => p.el.remove());
  petals = Array.from({ length: wide ? 22 : 9 }, (_, i) => { const el = document.createElement('i'); el.textContent = "*',"[i % 3]; el.style.color = COLOURS[i % 2 ? 'bloom3' : 'bloom2']; art.append(el); const p = { el, i }; drop(p); p.life = Math.random(); return p; });
}
const drop = p => { p.x0 = source.x + (Math.random() * 2 - 1.2) * source.w; p.y0 = source.y + (Math.random() - .5) * source.h; p.life = 0; p.v = .006 + Math.random() * .005; p.far = 14 + Math.random() * 46; };
function drift() {
  for (const p of petals) { p.life += p.v; if (p.life >= 1) drop(p); const y = p.y0 + (source.ground + 3 - p.y0) * p.life, x = p.x0 - p.far * p.life + Math.sin(p.life * 14 + p.i) * 2.5; p.el.style.transform = `translate(${Math.round(x) * cw}px, ${Math.round(y) * lh}px)`; p.el.style.opacity = x < 0 || x >= W ? 0 : Math.min(1, p.life * 8, (1 - p.life) * 8); }
}

document.fonts.load('14px "DM Mono"').catch(() => {}).then(() => {
  draw(); drift(); window.redraw = draw;   // the tabs call it: other words, other earth
  let t; const watch = new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => { draw(); drift(); }, 80); }); watch.observe(document.body); watch.observe(document.querySelector('.room'));
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(() => { if (document.hidden) return; gust++; drift(); if (gust % 2) { sway(); paint('grass'); paint('grass2'); } }, 130);
});
})();
