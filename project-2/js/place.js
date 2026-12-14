// Project 2: Portrait in the Cyber Space.
// A person as a machine described them, drafted as a place. Everything is drawn on one canvas.
//
// The place is one room laid out on a ground plan (x to the right, y toward the viewer, z up) and shown
// in an isometric view. Each line is added to a list in the order the machine "drafts" it:
// lines = what it says it knows or guesses, nothing = what it did not read.
//
// Things to change are at the top: timing, colours, and the line styles.

const DRAW_SECONDS = 90;          // how long the drawing takes to draft itself (it runs once, then stays)
const ACCENT = {                  // one accent colour for each of the six recurring interests
  design:  '#f26a1b',             // interior / architecture / landscape / product design: the work table
  history: '#e0a11a',             // art, design history, heritage: the painting
  ecology: '#a9b400',             // sustainability, ecology, planning: the trees
  justice: '#6f8f2a',             // communities and how they experience change: the shared green, the balance
  spatial: '#0f8f8c',             // spatial computing, immersive media, spatial audio: the sound rings
  writing: '#0b5f6b',             // writing and visual storytelling: the page on the desk
};
const KNOWN = {w: 1.15};                          // ordinary solid line
const HEAVY = {w: 2.7};                           // walls where they meet the floor
const THIN  = {w: .7, a: .62};                    // light solid line
const AXIS  = {w: .6, a: .2, dash: [20, 5, 2, 5]};// construction lines

// ---------- view ----------
const K = 9.5, OX = 777, OY = 171;                  // design space is 1600 x 900
const P = (x, y, z = 0) => [OX + (x - y) * .866 * K, OY + (x + y) * .5 * K - z * K];

// ---------- the list of marks ----------
const marks = [];
function add(pts, style = KNOWN, extra = {}) {
  const p = extra.screen ? pts : pts.map(q => P(q[0], q[1], q[2] || 0));
  let len = 0; const cum = [0];
  for (let i = 1; i < p.length; i++) { len += Math.hypot(p[i][0] - p[i-1][0], p[i][1] - p[i-1][1]); cum.push(len); }
  marks.push({p, cum, len: Math.max(len, 1), w: style.w || 1, a: style.a ?? 1, dash: style.dash || null,
              col: extra.col || '#000', fill: extra.fill || null, fa: extra.fa ?? .78, live: extra.live || null, fade: extra.fade || null, cost: extra.fill ? 90 : Math.max(len, 12)});
}
const line = (a, b, s, e) => add([a, b], s, e);
const closed = pts => pts.concat([pts[0]]);
const rect = (x0, y0, x1, y1, z = 0) => closed([[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]]);
function ring(cx, cy, rx, ry = rx, z = 0, n = 40, wob = 0, ph = 0) {
  const o = [];
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, k = 1 + wob * Math.sin(a * 5 + ph); o.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k, z]); }
  return o;
}
const fill = (pts, col, fa, extra = {}) => add(pts, KNOWN, {fill: col, fa, ...extra});
function box(x0, y0, x1, y1, z0, z1, s = KNOWN, top = s) {
  add(rect(x0, y0, x1, y1, z0), s); add(rect(x0, y0, x1, y1, z1), top);
  for (const [x, y] of [[x0,y0],[x1,y0],[x1,y1],[x0,y1]]) line([x, y, z0], [x, y, z1], s === HEAVY ? KNOWN : s);
}
const SIL = [-Math.PI / 4, Math.PI * 3 / 4];        // where a round thing's outline sits in this view
function lathe(cx, cy, prof, s = KNOWN) {            // a turned shape: [radius, height] pairs from bottom to top
  for (const [r, z] of prof) if (r > 0) add(ring(cx, cy, r, r, z, 28), s === KNOWN ? THIN : s);
  for (const a of SIL) add(prof.map(([r, z]) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r, z]), s);
  const [r0, z0] = prof[0], [r1, z1] = prof[prof.length - 1];
  if (r0 > 0) add(ring(cx, cy, r0, r0, z0, 28), s); if (r1 > 0) add(ring(cx, cy, r1, r1, z1, 28), s);
}
function ball(cx, cy, cz, r, tint, fa = .6) {         // a sphere: outline, equator and one meridian
  const c = P(cx, cy, cz), R = r * K * 1.2247, o = [];
  for (let i = 0; i <= 44; i++) { const a = i / 44 * Math.PI * 2; o.push([c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R]); }
  if (tint) add(o, KNOWN, {fill: tint, fa, screen: true});
  add(o, KNOWN, {screen: true}); add(ring(cx, cy, r, r, cz, 32), THIN);
  const m = []; for (let i = 0; i <= 32; i++) { const a = i / 32 * Math.PI * 2; m.push([cx + Math.cos(a) * r * .707, cy - Math.cos(a) * r * .707, cz + Math.sin(a) * r]); } add(m, THIN);
}
function legs(x0, y0, x1, y1, z, inset = .5) { for (const [x, y] of [[x0+inset,y0+inset],[x1-inset,y0+inset],[x1-inset,y1-inset],[x0+inset,y1-inset]]) line([x, y, 0], [x, y, z], THIN); }
function person(x, y, h = 4.6) { lathe(x, y, [[.95, 0], [.3, h * .68]]); ball(x, y, h * .68 + .62, .62); }
function tree(x, y, h, r) { lathe(x, y, [[.5, 0], [.3, h - r * .8]]); ball(x, y, h, r, ACCENT.ecology); for (const [dx, dy, dz] of [[-.5, .2, .3], [.6, -.3, -.4], [0, .5, .9]]) add(ring(x + dx * r, y + dy * r, r * .28, r * .28, h + dz * r, 14), THIN); }
const WALL = 4.2;
function wall(ax, ay, bx, by) { line([ax, ay, 0], [bx, by, 0], HEAVY); line([ax, ay, WALL], [bx, by, WALL], THIN); line([ax, ay, 0], [ax, ay, WALL], THIN); }
const POND = {x: 40, y: 42, rx: 7.5, ry: 4.8}, RING = {x: 63, y: 29, z: 5}, TURB = {x: 70, y: 17, z: 10.5};
function fishPts(i, time) {                          // a fish circling the pond
  const a = i * 2.3 + time * (.10 + i * .025), rx = POND.rx * (.42 + i * .13), ry = POND.ry * (.42 + i * .13);
  const cx = POND.x + Math.cos(a) * rx, cy = POND.y + Math.sin(a) * ry;
  let tx = -Math.sin(a) * rx, ty = Math.cos(a) * ry; const n = Math.hypot(tx, ty); tx /= n; ty /= n;
  const q = (f, s) => [cx + tx * f - ty * s, cy + ty * f + tx * s, 0];
  return [q(-2.1, .7), q(-1.3, 0), q(-.4, .55), q(.7, .4), q(1.5, 0), q(.7, -.4), q(-.4, -.55), q(-1.3, 0), q(-2.1, -.7)];
}
function turbinePts(time) { const o = [], h = [TURB.x, TURB.y, TURB.z]; for (let i = 0; i < 3; i++) { const a = time * .5 + i * Math.PI * 2 / 3 + .4; o.push(h, [TURB.x + Math.cos(a) * 3.6, TURB.y, TURB.z + Math.sin(a) * 3.6]); } o.push(h); return o; }

// ---------- 1. construction lines ----------
for (const y of [0, 25, 50]) line([-30, y], [112, y], AXIS);
for (const x of [0, 40, 80]) line([x, -24], [x, 78], AXIS);

// ---------- 2. one room that holds everything ----------
wall(0, 0, 80, 0); wall(80, 0, 80, 50); wall(80, 50, 0, 50); wall(0, 50, 0, 0);

// ---------- 3. DESIGN (interior, architecture, landscape, product): a work table with a model house, a chair, a lamp ----------
fill(rect(8, 6, 22, 13, 3.3), ACCENT.design, .82);
box(8, 6, 22, 13, 3, 3.3); legs(8, 6, 22, 13, 3);
box(10, 7.6, 14.6, 11.4, 3.3, 5.4);                                                         // model house
line([10, 9.5, 6.9], [14.6, 9.5, 6.9]); for (const x of [10, 14.6]) { line([x, 7.6, 5.4], [x, 9.5, 6.9]); line([x, 11.4, 5.4], [x, 9.5, 6.9]); }
add(closed([[16.5, 7.6, 3.3], [21, 7.6, 3.3], [16.5, 11.6, 3.3]]), THIN); line([15.6, 12.2, 3.3], [21.4, 12.2, 3.3]); line([15.9, 11.6, 3.3], [15.9, 12.8, 3.3]);   // set square and T-square
box(24.5, 13.5, 27.3, 16.3, 1.8, 2.1); legs(24.5, 13.5, 27.3, 16.3, 1.8, .2);                // chair
add(closed([[27.3, 13.5, 2.1], [27.3, 16.3, 2.1], [27.3, 16.3, 5.2], [27.3, 13.5, 5.2]])); line([27.3, 13.5, 3.8], [27.3, 16.3, 3.8], THIN);
lathe(5, 17, [[1.1, 0], [.15, .3], [.15, 6.2]]); lathe(5, 17, [[1.6, 6.2], [.6, 7.9]]);        // lamp

// ---------- 4. HISTORY, HERITAGE: a column, a painting on an easel, a vase on a plinth ----------
box(42.4, 4.4, 45.6, 7.6, 0, .6); lathe(44, 6, [[1.15, .6], [1, 7.6]]); box(42.4, 4.4, 45.6, 7.6, 7.6, 8.3);
for (const a of [.2, .75, 1.3]) line([44 + Math.cos(a) * 1.12, 6 + Math.sin(a) * 1.12, .6], [44 + Math.cos(a) * .98, 6 + Math.sin(a) * .98, 7.6], THIN);
fill([[51, 7, 2.4], [57, 7, 2.4], [57, 7, 7.2], [51, 7, 7.2]], ACCENT.history, .85);
add(closed([[51, 7, 2.4], [57, 7, 2.4], [57, 7, 7.2], [51, 7, 7.2]])); add(closed([[51.7, 7, 3], [56.3, 7, 3], [56.3, 7, 6.6], [51.7, 7, 6.6]]), THIN);
line([51.6, 7, 2.4], [50.8, 7.6, 0]); line([56.4, 7, 2.4], [57.2, 7.6, 0]); line([54, 7, 7.2], [54, 10.4, 0]);
box(62, 4, 65, 7, 0, 2.6); lathe(63.5, 5.5, [[.55, 2.6], [1.25, 3.5], [1.1, 4.3], [.4, 5.1], [.65, 5.6]]);

// ---------- 5. ECOLOGY, SUSTAINABILITY, PLANNING: a tree, a wind turbine, a model of city blocks ----------
tree(73, 7, 8.5, 2.9); tree(6, 44, 7, 2.4);
lathe(TURB.x, TURB.y, [[.7, 0], [.22, TURB.z]]); add(turbinePts(0), KNOWN, {live: turbinePts});
box(39, 14, 52, 23, 0, .5);
{ const hts = [2.2, 4.6, 1.6, 3.2, 1.2, 2.8, 5.4, 2, 3.6, 1.4, 2.4, 1.8]; let i = 0;
  for (let gy = 0; gy < 3; gy++) for (let gx = 0; gx < 4; gx++) { const x = 40 + gx * 3, y = 15 + gy * 2.7; box(x, y, x + 2.1, y + 1.9, .5, .5 + hts[i++], KNOWN, KNOWN); } }

// ---------- 6. COMMUNITIES, JUSTICE: people on a shared green, and a balance ----------
fill(rect(62, 42.6, 74.5, 48.6), ACCENT.justice, .55); add(rect(62, 42.6, 74.5, 48.6));
for (const [x, y, h] of [[64, 44.4, 4.6], [66.4, 46.8, 4.2], [68.6, 44.2, 4.8], [70.8, 46.8, 3.4], [72.6, 44.6, 4.4]]) person(x, y, h);
lathe(76, 31, [[1.2, 0], [.2, .4], [.2, 7]]); line([73.2, 31, 6.8], [78.8, 31, 6.8]);
for (const [x, z] of [[73.2, 4.4], [78.8, 3.8]]) { fill(ring(x, 31, 1.3, 1.3, z, 24), ACCENT.justice, .7); add(ring(x, 31, 1.3, 1.3, z, 24)); line([x, 31, 6.8], [x - 1.3, 31, z], THIN); line([x, 31, 6.8], [x + 1.3, 31, z], THIN); line([x, 31, 6.8], [x, 32.3, z], THIN); }

// ---------- 7. SPATIAL COMPUTING, IMMERSIVE MEDIA, SPATIAL AUDIO: a listening head in rings of sound, four speakers ----------
for (let i = 0; i < 7; i++) add(ring(RING.x, RING.y, 2 + i), {w: 1}, {col: ACCENT.spatial, live: t => ring(RING.x, RING.y, 2 + (i + t * .4) % 7), fade: t => 1 - ((i + t * .4) % 7) / 7 * Math.min(1, t / 5) * .85});
ball(RING.x, RING.y, RING.z, 1.7);
add(closed([[RING.x - 1.9, RING.y + .9, RING.z - .1], [RING.x + .9, RING.y + 2.1, RING.z - .1], [RING.x + .9, RING.y + 2.1, RING.z + 1], [RING.x - 1.9, RING.y + .9, RING.z + 1]]), KNOWN, {col: ACCENT.spatial});   // headset
lathe(RING.x, RING.y, [[.5, 0], [.5, RING.z - 1.7]], THIN);
for (const [dx, dy] of [[-7.6, -7.6], [7.6, -7.6], [7.6, 7.6], [-7.6, 7.6]]) { const x = RING.x + dx, y = RING.y + dy; box(x - 1, y - 1, x + 1, y + 1, 0, 3.6); add(ring(x, y, .6, .6, 3.6, 14), THIN); line([x, y, 3.6], [RING.x, RING.y, RING.z], {w: .6, a: .4}); }

// ---------- 8. WRITING, STORYTELLING, MAKING: a desk with an open book, pencils, a stack of books ----------
box(3, 29, 12, 34.5, 2.6, 2.9); legs(3, 29, 12, 34.5, 2.6);
fill([[4.4, 30.3, 3.5], [6.9, 30.3, 2.95], [9.4, 30.3, 3.5], [9.4, 33.4, 3.5], [6.9, 33.4, 2.95], [4.4, 33.4, 3.5]], ACCENT.writing, .85);
add(closed([[4.4, 30.3, 3.5], [6.9, 30.3, 2.95], [9.4, 30.3, 3.5], [9.4, 33.4, 3.5], [6.9, 33.4, 2.95], [4.4, 33.4, 3.5]])); line([6.9, 30.3, 2.95], [6.9, 33.4, 2.95]);
for (let i = 0; i < 5; i++) { const y = 30.8 + i * .52; line([4.8, y, 3.42], [6.5, y, 3.05], {w: .7}, {col: '#fff'}); line([7.3, y, 3.05], [9 - (i % 2) * .7, y, 3.42], {w: .7}, {col: '#fff'}); }
lathe(10.6, 30.4, [[.7, 2.9], [.8, 4.2]]); for (const [dx, dy] of [[-.5, .2], [.3, -.4], [.4, .5]]) line([10.6 + dx * .5, 30.4 + dy * .5, 3], [10.6 + dx * 1.6, 30.4 + dy * 1.6, 6.2]);
for (let i = 0; i < 4; i++) { const o = [0, .5, -.3, .3][i]; box(13 + o, 37 - o * .5, 17 + o, 40 - o * .5, i * .8, i * .8 + .8); }

// ---------- 9. NOT READ: an empty volume, only its corners ----------
{ const x0 = 18, y0 = 26, x1 = 31, y1 = 38, z1 = 7.5, g = 2.6;
  for (const [x, dx] of [[x0, 1], [x1, -1]]) for (const [y, dy] of [[y0, 1], [y1, -1]]) for (const [z, dz] of [[0, 1], [z1, -1]]) {
    const st = z ? KNOWN : HEAVY; line([x + dx * g, y, z], [x, y, z], st); line([x, y, z], [x, y + dy * g, z], st); line([x, y, z], [x, y, z + dz * g], KNOWN); } }

// ---------- 10. TOPICS ONLY EXPLORED, in the same room ----------
// fishing: a pond, fish, a rod
add(ring(POND.x, POND.y, POND.rx, POND.ry, 0, 60, .05, 1)); add(ring(POND.x, POND.y, POND.rx * .62, POND.ry * .62, 0, 40, .08, 2), THIN);
for (let i = 0; i < 3; i++) add(fishPts(i, 0), KNOWN, {live: t => fishPts(i, t)});
{ const x0 = POND.x + 9.5, y0 = POND.y + 2.6, o = []; for (let i = 0; i <= 16; i++) { const u = i / 16; o.push([x0 + (POND.x + 2 - x0) * u, y0, 7 * Math.sin(Math.PI * (1 - u) * .5) * (1 - u * .15)]); } add([[x0, y0, 0], ...o]); add(ring(POND.x + 2, y0, .45, .45, 0, 12)); }
// gardening: a planter with seedlings
box(25, 18.5, 34, 22.5, 0, 1.3);
for (let i = 0; i < 6; i++) { const x = 26.2 + i * 1.35, y = 20.5 + (i % 2 ? .7 : -.7); line([x, y, 1.3], [x, y, 2.9]); line([x, y, 2.3], [x - .6, y, 3.1], THIN); line([x, y, 2.6], [x + .6, y, 3.5], THIN); }
// language and culture: a round gate
{ const gx = 35, gy = 8.5, o = [], o2 = []; for (let i = 0; i <= 32; i++) { const a = i / 32 * Math.PI * 2 - Math.PI / 2; o.push([gx, gy + Math.cos(a) * 3.3, 4 + Math.sin(a) * 3.3]); o2.push([gx + 1, gy + Math.cos(a) * 3.3, 4 + Math.sin(a) * 3.3]); }
  box(gx, gy - 5.5, gx + 1, gy + 5.5, 0, 8.6); add(o); add(o2, THIN);
  for (let i = 0; i < 5; i++) add(ring(27.5 + i * 3.6, gy + Math.sin(i * 1.3) * .7, .9, .7, 0, 12), THIN); }
// photography: a camera on a tripod
box(53.2, 44.2, 56, 45.8, 4.6, 6.2); for (const [x, y] of [[52.6, 46.8], [56.6, 46.6], [54.6, 43]]) line([54.6, 45, 4.6], [x, y, 0]);
{ const a = [], b = []; for (let i = 0; i <= 20; i++) { const t = i / 20 * Math.PI * 2; a.push([53.2, 45 + Math.cos(t) * .65, 5.4 + Math.sin(t) * .65]); b.push([52.1, 45 + Math.cos(t) * .65, 5.4 + Math.sin(t) * .65]); } add(a, THIN); add(b); line([53.2, 45, 6.05], [52.1, 45, 6.05], THIN); line([53.2, 45, 4.75], [52.1, 45, 4.75], THIN); }

// ---------- timing: marks are drafted one after another ----------
{ let total = 0; for (const m of marks) total += m.cost; let t = 0; for (const m of marks) { m.t0 = t / total * DRAW_SECONDS; t += m.cost; m.t1 = t / total * DRAW_SECONDS; } }

// ---------- drawing ----------
const cv = document.getElementById('place'), ctx = cv.getContext('2d');
let W = 0, H = 0, dpr = 1, S = 1, TX = 0, TY = 0, cache = null, pointer = null;
function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  if (W / H > 1.15) { S = Math.max(W / 1600, H / 900); TX = (W - 1600 * S) / 2; TY = (H - 900 * S) / 2; }   // landscape: fill the window
  else { S = W / 1180; TX = W / 2 - 900 * S; TY = H / 2 - 480 * S; }                                        // upright screens: fit the place across
  cache = null;
}
function path(c, p, cum, len, f) {
  c.beginPath(); c.moveTo(p[0][0], p[0][1]);
  const stop = len * f;
  for (let i = 1; i < p.length; i++) {
    if (cum[i] <= stop) c.lineTo(p[i][0], p[i][1]);
    else { const u = (stop - cum[i-1]) / (cum[i] - cum[i-1] || 1); const x = p[i-1][0] + (p[i][0] - p[i-1][0]) * u, y = p[i-1][1] + (p[i][1] - p[i-1][1]) * u; c.lineTo(x, y); return [x, y]; }
  }
  return p[p.length - 1];
}
function drawMark(c, m, f) {
  if (m.fill) { c.globalAlpha = m.fa * f; c.fillStyle = m.fill; path(c, m.p, m.cum, m.len, 1); c.fill(); return null; }
  c.globalAlpha = m.a; c.strokeStyle = m.col; c.lineWidth = m.w * Math.max(1, .85 / S); c.setLineDash(m.dash || []);
  const tip = path(c, m.p, m.cum, m.len, f); c.stroke(); return tip;
}
function project(pts) { const p = pts.map(q => P(q[0], q[1], q[2] || 0)); return {p, cum: p.map((_, i) => i), len: p.length - 1}; }
function setView(c) { c.setTransform(dpr * S, 0, 0, dpr * S, dpr * TX, dpr * TY); c.lineCap = 'butt'; c.lineJoin = 'round'; }
function cross(x, y, a) {                          // drafting cursor: hairlines across the whole window
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = a; ctx.strokeStyle = '#000'; ctx.lineWidth = .6; ctx.setLineDash([]);
  ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  ctx.globalAlpha = Math.min(1, a * 3.5); ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.stroke();
}
function render(t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
  const done = t >= DRAW_SECONDS, after = t - DRAW_SECONDS;
  if (done) {
    if (!cache) {                                  // once finished, the still lines are kept as one picture
      cache = document.createElement('canvas'); cache.width = cv.width; cache.height = cv.height;
      const c = cache.getContext('2d'); setView(c); for (const m of marks) if (!m.live) drawMark(c, m, 1);
    }
    ctx.globalAlpha = 1; ctx.drawImage(cache, 0, 0); setView(ctx);
    for (const m of marks) if (m.live) drawMark(ctx, {...m, ...project(m.live(after)), a: m.fade ? m.fade(after) : m.a}, 1);   // the few things that stay alive: rings, fish, turbine
    if (pointer) cross(pointer[0], pointer[1], .16);
    return;
  }
  setView(ctx); let tip = null;
  for (const m of marks) { if (t <= m.t0) break; const f = Math.min(1, (t - m.t0) / (m.t1 - m.t0)); const p = drawMark(ctx, m, f); if (f < 1 && p) tip = p; }
  if (tip) cross(tip[0] * S + TX, tip[1] * S + TY, .22);
}

// ---------- running ----------
const still = /[?&]still/.test(location.search) || matchMedia('(prefers-reduced-motion: reduce)').matches;
let start = null;
function frame(now) { if (start === null) start = now; render(still ? DRAW_SECONDS + (now - start) / 1000 * 0 : (now - start) / 1000); if (!still) requestAnimationFrame(frame); }
window.renderAt = t => { resize(); render(t); };   // for captures: draws the page as it is t seconds in
addEventListener('resize', () => { resize(); if (still) render(DRAW_SECONDS); });
cv.addEventListener('pointermove', e => { pointer = [e.clientX, e.clientY]; });
cv.addEventListener('pointerleave', () => { pointer = null; });
resize(); requestAnimationFrame(frame);
