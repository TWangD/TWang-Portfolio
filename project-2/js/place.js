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
  history: '#e0a11a',             // art, design history, heritage: the cut columns
  ecology: '#a9b400',             // sustainability, ecology, planning: the trees
  justice: '#6f8f2a',             // communities and how they experience change: the shared green, the round table
  spatial: '#0f8f8c',             // spatial computing, immersive media, spatial audio: the sound rings
  writing: '#0b5f6b',             // writing and visual storytelling: the page on the desk
};
const KNOWN = {w: 1.15};                          // ordinary solid line
const HEAVY = {w: 2.7};                           // walls where they meet the floor
const THIN  = {w: .7, a: .62};                    // light solid line
const AXIS  = {w: .6, a: .2, dash: [20, 5, 2, 5]};// construction lines

// ---------- view ----------
const K = 12.4, OX = 478, OY = 372;                // design space is 1600 x 900
const TURN_X = 12, TURN_Y = 38, DEPTH = .6;       // a low, wide view: the long side runs almost level across the page, the short side recedes
const rad = d => d * Math.PI / 180;
const AX = [Math.cos(rad(TURN_X)), Math.sin(rad(TURN_X))], AY = [-Math.cos(rad(TURN_Y)) * DEPTH, Math.sin(rad(TURN_Y)) * DEPTH];
const P = (x, y, z = 0) => [OX + (x * AX[0] + y * AY[0]) * K, OY + (x * AX[1] + y * AY[1]) * K - z * K];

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
const SIL = [Math.atan2(AY[0], AX[0]), Math.atan2(AY[0], AX[0]) + Math.PI];        // where a round thing's outline sits in this view
function lathe(cx, cy, prof, s = KNOWN) {            // a turned shape: [radius, height] pairs from bottom to top
  for (const [r, z] of prof) if (r > 0) add(ring(cx, cy, r, r, z, 28), s === KNOWN ? THIN : s);
  for (const a of SIL) add(prof.map(([r, z]) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r, z]), s);
  const [r0, z0] = prof[0], [r1, z1] = prof[prof.length - 1];
  if (r0 > 0) add(ring(cx, cy, r0, r0, z0, 28), s); if (r1 > 0) add(ring(cx, cy, r1, r1, z1, 28), s);
}
function legs(x0, y0, x1, y1, z, inset = .5) { for (const [x, y] of [[x0+inset,y0+inset],[x1-inset,y0+inset],[x1-inset,y1-inset],[x0+inset,y1-inset]]) line([x, y, 0], [x, y, z], THIN); }
function arc(cx, cy, r, a0, a1, z = 0, n = 18) { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, z]); } return o; }
const CL = {w: .6, a: .5, dash: [14, 4, 2, 4]};    // centre line
const WALL = 5, T = 1.4;                          // wall height at the cut, wall thickness
function wallSeg(x0, y0, x1, y1, z0 = 0, z1 = WALL, hatch = true) {   // a piece of cut wall: outline, and hatching on the cut face
  add(rect(x0, y0, x1, y1, z0), z0 ? KNOWN : HEAVY); for (const [x, y] of [[x0,y0],[x1,y0],[x1,y1],[x0,y1]]) line([x, y, z0], [x, y, z1]);
  add(rect(x0, y0, x1, y1, z1), KNOWN); if (!hatch) return;
  if (x1 - x0 > y1 - y0) { const t = y1 - y0; for (let x = x0 + .5; x + t <= x1; x += 1.3) line([x, y1, z1], [x + t, y0, z1], THIN); }
  else { const t = x1 - x0; for (let y = y0 + .5; y + t <= y1; y += 1.3) line([x0, y, z1], [x1, y + t, z1], THIN); }
}
function windowSeg(x0, y0, x1, y1) {                // a window: sill wall, glass lines, head
  wallSeg(x0, y0, x1, y1, 0, 1.1, false); add(rect(x0, y0, x1, y1, WALL), THIN);
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, along = x1 - x0 > y1 - y0;
  for (const z of [1.1, WALL]) along ? line([x0, my, z], [x1, my, z], THIN) : line([mx, y0, z], [mx, y1, z], THIN);
}
function treeSym(x, y, r, h) {                       // landscape plan symbol for a tree, with its height as a centre line
  fill(ring(x, y, r, r, 0, 40), ACCENT.ecology, .42); add(ring(x, y, r, r, 0, 44, .035, x)); add(ring(x, y, .32, .32, 0, 10));
  for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2 + x, k = .55 + .4 * Math.abs(Math.sin(i * 2.3 + y)); line([x + Math.cos(a) * .5, y + Math.sin(a) * .5], [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k], THIN); }
  line([x, y, 0], [x, y, h], CL); add(ring(x, y, r, r, h, 40), {w: .6, a: .4}); line([x - .7, y, h], [x + .7, y, h], THIN); line([x, y - .7, h], [x, y + .7, h], THIN);
}
function shrub(x, y, r, z) { const o = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2; const k = 1 + .16 * Math.abs(Math.sin(a * 3.5)); o.push([x + Math.cos(a) * r * k, y + Math.sin(a) * r * k, z]); } add(o); add(ring(x, y, .18, .18, z, 8), THIN); }
function tick(x, y) { line([x - .8, y + .8], [x + .8, y - .8]); }                                    // dimension tick
function bubble(x, y) { add(ring(x, y, 1.9, 1.9, 0, 28)); }                                            // grid bubble
const POND = {x: 40, y: 42, rx: 7.5, ry: 4.8}, SP = {x: 63, y: 38}, PP = 26;   // pond; station point and picture plane of the perspective set-up
function fishPts(i, time) {                          // a fish circling the pond
  const a = i * 2.3 + time * (.10 + i * .025), rx = POND.rx * (.42 + i * .13), ry = POND.ry * (.42 + i * .13);
  const cx = POND.x + Math.cos(a) * rx, cy = POND.y + Math.sin(a) * ry;
  let tx = -Math.sin(a) * rx, ty = Math.cos(a) * ry; const n = Math.hypot(tx, ty); tx /= n; ty /= n;
  const q = (f, s) => [cx + tx * f - ty * s, cy + ty * f + tx * s, 0];
  return [q(-1.5, .5), q(-.9, 0), q(-.3, .38), q(.5, .28), q(1.1, 0), q(.5, -.28), q(-.3, -.38), q(-.9, 0), q(-1.5, -.5)];
}

// ---------- 1. grid lines with bubbles ----------
for (const x of [0, 40, 80]) { line([x, -9], [x, 60], CL); bubble(x, -10.9); }
for (const y of [0, 25, 50]) { line([-7, y], [90, y], CL); bubble(-8.9, y); }

// ---------- 2. the room: cut walls with hatching, a door on two sides, two windows ----------
wallSeg(-T, -T, 50, 0); windowSeg(50, -T, 62, 0); wallSeg(62, -T, 80 + T, 0);                 // north
wallSeg(80, 0, 80 + T, 14); windowSeg(80, 14, 80 + T, 26); wallSeg(80, 26, 80 + T, 50);        // east
wallSeg(-T, 50, 8, 50 + T); wallSeg(14, 50, 80 + T, 50 + T);                                  // south, with a door
wallSeg(-T, 0, 0, 20); wallSeg(-T, 26, 0, 50);                                                // west, with a door
line([8, 50], [8, 44]); add(arc(8, 50, 6, -Math.PI / 2, 0), THIN);                             // door leaves and swings
line([0, 20], [6, 20]); add(arc(0, 20, 6, 0, Math.PI / 2), THIN);

// ---------- 3. dimension strings, north arrow, graphic scale ----------
line([0, 57], [80, 57]); for (const x of [0, 40, 80]) { line([x, 52.6], [x, 58.4], THIN); tick(x, 57); }
line([87, 0], [87, 50]); for (const y of [0, 25, 50]) { line([82.6, y], [88.4, y], THIN); tick(87, y); }
add(ring(-9, 37, 3, 3, 0, 36)); fill([[-9, 34], [-7.6, 39], [-9, 38], [-10.4, 39]], '#000', 1); line([-9, 33], [-9, 41], THIN);
for (let i = 0; i < 4; i++) { if (i % 2 == 0) fill(rect(56 + i * 5, 62, 61 + i * 5, 63), '#000', 1); add(rect(56 + i * 5, 62, 61 + i * 5, 63)); }

// ---------- 4. the ground: contours with spot levels ----------
for (let c = 0; c < 5; c++) { const o = []; for (let x = 0; x <= 80; x += 1.5) o.push([x, 4 + c * 10.4 + 3 * Math.sin(x * .11 + c * 1.1)]); add(o, {w: .6, a: .28}); }
for (const [x, y] of [[22, 22], [58, 12], [48, 34], [74, 40], [14, 46]]) { line([x - .7, y], [x + .7, y], THIN); line([x, y - .7], [x, y + .7], THIN); }

// ---------- 5. DESIGN: a drafting table with a sheet and parallel bar, a stool, a plan chest ----------
fill(rect(8, 6, 22, 13, 3), ACCENT.design, .82);
wallSeg(8, 6, 22, 13, 2.7, 3, false); legs(8, 6, 22, 13, 2.7);
add(rect(10, 7, 19, 12, 3)); add(rect(11.2, 8, 17.8, 11, 3), THIN); line([14.5, 8, 3], [14.5, 11, 3], THIN); line([11.2, 9.6, 3], [14.5, 9.6, 3], THIN);   // the sheet: a small plan
line([8.6, 12.4, 3], [21.4, 12.4, 3]); line([8.6, 12.1, 3], [21.4, 12.1, 3], THIN);                                                                       // parallel bar
lathe(25, 15, [[1.05, 1.9], [1.05, 2.1]]); line([25, 15, 0], [25, 15, 1.9], THIN); add(ring(25, 15, 1.05, 1.05, 0, 20), THIN);
wallSeg(3, 1, 17, 3.6, 0, 2.6, false); for (const z of [.65, 1.3, 1.95]) line([3, 3.6, z], [17, 3.6, z], THIN);

// ---------- 6. HISTORY, HERITAGE: a colonnade (cut columns, centre lines, beam) and an arch ----------
for (const x of [44, 50, 56, 62]) {
  fill(ring(x, 7, 1.05, 1.05, 0, 24), ACCENT.history, .85); lathe(x, 7, [[1.05, 0], [1.05, 10]]);
  line([x - 2.4, 7], [x + 2.4, 7], CL); line([x, 4.6], [x, 9.4], CL);
}
add(rect(42.6, 5.9, 63.4, 8.1, 10)); add(rect(42.6, 5.9, 63.4, 8.1, 11.2)); for (const [x, y] of [[42.6,5.9],[63.4,5.9],[63.4,8.1],[42.6,8.1]]) line([x, y, 10], [x, y, 11.2]);
{ const gx = 35, gy = 9, half = 2.8, spring = 4.4, face = x => [[x, gy - half, 0], ...arc(0, 0, half, Math.PI, 0, 0, 20).map(q => [x, gy + q[0], spring + q[1]]), [x, gy + half, 0]];
  add(rect(gx, gy - 5.5, gx + T, gy + 5.5, 0), HEAVY); add(rect(gx, gy - 5.5, gx + T, gy + 5.5, 9.6));
  for (const [x, y] of [[gx, gy - 5.5], [gx + T, gy - 5.5], [gx + T, gy + 5.5], [gx, gy + 5.5]]) line([x, y, 0], [x, y, 9.6]);
  add(face(gx)); add(face(gx + T), THIN);
  line([gx, gy, 0], [gx, gy, 11], CL); line([gx, gy - half - 1, spring], [gx, gy + half + 1, spring], CL); line([gx, gy, spring], [gx, gy + half * .707, spring + half * .707], THIN); }   // centre lines and the radius

// ---------- 7. ECOLOGY, PLANNING: trees as plan symbols with their heights; a block model of a neighbourhood ----------
treeSym(73, 7, 3.4, 12); treeSym(6, 44, 3, 9.5); treeSym(71, 19, 2.2, 7);
add(rect(39, 14, 52, 23.4, 0), HEAVY); add(rect(39, 14, 52, 23.4, .5)); for (const [x, y] of [[39,14],[52,14],[52,23.4],[39,23.4]]) line([x, y, 0], [x, y, .5]);
{ const hts = [3.4, 7.2, 2.4, 5, 1.8, 0, 8.6, 3, 5.6, 2.2, 3.8, 2.8]; let i = 0;
  for (let gy = 0; gy < 3; gy++) for (let gx = 0; gx < 4; gx++) { const x = 40 + gx * 3, y = 15 + gy * 2.8, h = hts[i++];
    if (!h) { fill(rect(x, y, x + 2.1, y + 1.9, .5), ACCENT.justice, .8); add(rect(x, y, x + 2.1, y + 1.9, .5)); continue; }     // COMMUNITIES: the shared green in the middle of the blocks
    add(rect(x, y, x + 2.1, y + 1.9, .5), THIN); add(rect(x, y, x + 2.1, y + 1.9, .5 + h)); for (const [a, b] of [[x,y],[x+2.1,y],[x+2.1,y+1.9],[x,y+1.9]]) line([a, b, .5], [a, b, .5 + h], THIN); } }

// ---------- 8. COMMUNITIES: a round table with seats ----------
fill(ring(17, 45, 2.8, 2.8, 2.5, 32), ACCENT.justice, .6); lathe(17, 45, [[2.8, 2.3], [2.8, 2.5]]); line([17, 45, 0], [17, 45, 2.3], THIN);
for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .3, x = 17 + Math.cos(a) * 4.3, y = 45 + Math.sin(a) * 4.3; add(ring(x, y, .85, .85, 0, 16), THIN); add(ring(x, y, .85, .85, 1.6, 16)); }

// ---------- 9. SPATIAL COMPUTING, IMMERSIVE MEDIA, AUDIO: a perspective set-up (station point, cone of vision, picture plane) inside rings of sound ----------
for (let i = 0; i < 7; i++) add(ring(SP.x, SP.y, 1.5 + i), {w: 1}, {col: ACCENT.spatial, live: t => ring(SP.x, SP.y, 1.5 + (i + t * .4) % 7), fade: t => 1 - ((i + t * .4) % 7) / 7 * Math.min(1, t / 5) * .85});
add(ring(SP.x, SP.y, .7, .7, 0, 16)); line([SP.x - 1.3, SP.y], [SP.x + 1.3, SP.y]); line([SP.x, SP.y - 1.3], [SP.x, SP.y + 1.3]);
line([SP.x, SP.y], [SP.x, PP - 9], CL);
for (const dx of [-7, 7]) line([SP.x, SP.y], [SP.x + dx * 1.75, SP.y - (SP.y - PP) * 1.75], THIN);
add(closed([[SP.x - 8, PP, 0], [SP.x + 8, PP, 0], [SP.x + 8, PP, 9], [SP.x - 8, PP, 9]])); line([SP.x - 8, PP, 0], [SP.x + 8, PP, 0], HEAVY);
line([SP.x - 8, PP, 4.5], [SP.x + 8, PP, 4.5], CL); line([SP.x, PP, 0], [SP.x, PP, 9], CL);                                  // horizon line and centre of vision
for (const [x, z] of [[-8, 0], [8, 0], [8, 9], [-8, 9]]) line([SP.x + x, PP, z], [SP.x, PP, 4.5], {w: .6, a: .4});       // lines to the vanishing point
for (const [dx, dy] of [[-9.5, 0], [9.5, 0]]) { const x = SP.x + dx, y = SP.y + dy; line([x, y, 0], [x, y, 4.6], THIN); wallSeg(x - .8, y - .8, x + .8, y + .8, 4.6, 6.6, false); add(ring(x, y, 1.1, 1.1, 0, 16), THIN); }   // speakers on stands

// ---------- 10. WRITING: a desk with a ruled sheet, a seat, a bookshelf ----------
wallSeg(3, 29, 12, 34.5, 2.6, 2.9, false); legs(3, 29, 12, 34.5, 2.6);
fill(rect(4.4, 30, 9.4, 33.6, 2.9), ACCENT.writing, .85); add(rect(4.4, 30, 9.4, 33.6, 2.9));
for (let i = 0; i < 5; i++) { const y = 30.5 + i * .65; line([4.9, y, 2.9], [8.9, y, 2.9], {w: .6}, {col: '#fff'}); line([4.9, y + .25, 2.9], [8.9 - (i % 3) * .9, y + .25, 2.9], {w: .6}, {col: '#fff'}); }   // lettering guide lines
add(rect(13.4, 30.6, 15.8, 33, 0), THIN); add(rect(13.4, 30.6, 15.8, 33, 1.7)); for (const [x, y] of [[13.4,30.6],[15.8,30.6],[15.8,33],[13.4,33]]) line([x, y, 0], [x, y, 1.7], THIN);
wallSeg(.2, 37, 2.2, 47, 0, 7.8, false); for (const z of [1.3, 2.6, 3.9, 5.2, 6.5]) line([2.2, 37, z], [2.2, 47, z], THIN); for (let i = 0; i < 9; i++) for (const z of [3.9, 5.2]) line([2.2, 37.6 + i * 1.05, z], [2.2, 37.6 + i * 1.05, z + 1.1 - ((i + z * 10) % 3) * .2], THIN);

// ---------- 11. NOT READ: an empty volume, only its corners, crossed out on the floor ----------
{ const x0 = 18, y0 = 26, x1 = 31, y1 = 38, z1 = 10, g = 2.8;
  for (const [x, dx] of [[x0, 1], [x1, -1]]) for (const [y, dy] of [[y0, 1], [y1, -1]]) for (const [z, dz] of [[0, 1], [z1, -1]]) {
    const st = z ? KNOWN : HEAVY; line([x + dx * g, y, z], [x, y, z], st); line([x, y, z], [x, y + dy * g, z], st); line([x, y, z], [x, y, z + dz * g], KNOWN); }
  line([x0, y0], [x1, y1], {w: .6, a: .35}); line([x1, y0], [x0, y1], {w: .6, a: .35}); }

// ---------- 12. TOPICS ONLY EXPLORED, in the same room ----------
// fishing: water, drawn with a water hatch, and a section line cut through it
add(ring(POND.x, POND.y, POND.rx, POND.ry, 0, 60, .04, 1)); add(ring(POND.x, POND.y, POND.rx + .7, POND.ry + .7, 0, 60, .04, 1), THIN);
for (let j = -3; j <= 3; j++) { const y = POND.y + j * 1.15, w = POND.rx * Math.sqrt(Math.max(0, 1 - (j * 1.15 / POND.ry) ** 2)) - 1; for (let x = POND.x - w + (j % 2 ? .8 : 0); x < POND.x + w - 1.2; x += 3.1) line([x, y], [x + 1.7, y], {w: .6, a: .55}); }
for (let i = 0; i < 3; i++) add(fishPts(i, 0), THIN, {live: t => fishPts(i, t)});
line([POND.x - 12, POND.y], [POND.x + 12, POND.y], {w: 1.4, dash: [16, 4, 3, 4]});
for (const sx of [-1, 1]) { const x = POND.x + sx * 13.6; add(ring(x, POND.y, 1.6, 1.6, 0, 24)); fill([[x - 1.6, POND.y], [x + 1.6, POND.y], [x, POND.y - 2.6]], '#000', 1); }
// gardening: a planter with shrubs
wallSeg(25, 18.5, 34, 22.5, 0, 1.2, false); for (const [x, y, r] of [[26.8, 20.5, 1.1], [29.5, 20.2, 1.3], [32.2, 20.8, 1]]) shrub(x, y, r, 1.2);
// photography: a view marker and its cone of view
add(ring(55, 46, 1.5, 1.5, 0, 24)); fill([[53.9, 45], [53.6, 47.3], [51.7, 45.6]], '#000', 1); line([55, 46], [45.5, 40], THIN); line([55, 46], [44, 46.8], THIN);

// ---------- 13. the roof frame, lifted off the walls ----------
{ const z = 14, s = {w: .7, a: .5};
  add(rect(-T, -T, 80 + T, 50 + T, z), {w: 1, a: .75}); add(rect(0, 0, 80, 50, z), s);
  for (let x = 10; x < 80; x += 10) line([x, 0, z], [x, 50, z], s);
  line([0, 25, z], [80, 25, z], s);
  for (const [x, y] of [[-T, -T], [80 + T, -T], [80 + T, 50 + T], [-T, 50 + T]]) line([x, y, WALL], [x, y, z], {w: .7, a: .55, dash: [5, 5]}); }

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
    for (const m of marks) if (m.live) drawMark(ctx, {...m, ...project(m.live(after)), a: m.fade ? m.fade(after) : m.a}, 1);   // the few things that stay alive: rings of sound, fish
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
