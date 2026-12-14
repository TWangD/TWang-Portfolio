// Project 2: Portrait in the Cyber Space.
// A person as a machine described them, drafted as a place. Everything is drawn on one canvas.
//
// The place is a tower: every floor is laid out on a plan (x to the right, y toward the viewer, z up) and shown
// in an isometric view. Each line is added to a list in the order the machine "drafts" it:
// lines = what it says it knows or guesses, nothing = what it did not read.
//
// Things to change are at the top: timing, colours, and the line styles.

const DRAW_SECONDS = 90;          // how long the drawing takes to draft itself (it runs once, then stays)
const COLOUR = '#c6cbd0';         // the flowing shape behind the tower: a quiet darker silver (red was too loud)
const PAPER = '#fff';             // things picked out in white on each floor
const ACCENT = {design: PAPER, history: PAPER, ecology: PAPER, justice: PAPER, spatial: '#000', marine: PAPER, writing: PAPER};
const KNOWN = {w: 1.15};                          // ordinary solid line
const HEAVY = {w: 2.7};                           // walls where they meet the floor
const THIN  = {w: .7, a: .62};                    // light solid line
const AXIS  = {w: .6, a: .2, dash: [20, 5, 2, 5]};// construction lines

// ---------- view ----------
const DW = 1600, DH = 2120;                       // the page is drawn in a 1600 x 2120 space and scaled to the window's width
const K = 11.5, OX = 750, OY = 1540;
const TURN_X = 30, TURN_Y = 30, DEPTH = 1;        // the view: 30 / 30 is a true isometric
const rad = d => d * Math.PI / 180;
const LOW = .56;                                  // below 1 = seen from lower down, so the floors of the tower do not hide each other
const AX = [Math.cos(rad(TURN_X)), Math.sin(rad(TURN_X)) * LOW], AY = [-Math.cos(rad(TURN_Y)) * DEPTH, Math.sin(rad(TURN_Y)) * DEPTH * LOW];
const P = (x, y, z = 0) => [OX + (x * AX[0] + y * AY[0]) * K, OY + (x * AX[1] + y * AY[1]) * K - z * K];

// ---------- the list of marks ----------
const marks = [];
let GROUP = -1;                                    // marks are drafted group by group, highest first: the tower is read from the roof down
let BASE = [0, 0, 0];                               // where the next marks are placed: [x, y, height]. Each floor sets it.
function add(pts, style = KNOWN, extra = {}) {
  const B = BASE, p = extra.screen ? pts : pts.map(q => P(q[0] + B[0], q[1] + B[1], (q[2] || 0) + B[2]));
  let len = 0; const cum = [0];
  for (let i = 1; i < p.length; i++) { len += Math.hypot(p[i][0] - p[i-1][0], p[i][1] - p[i-1][1]); cum.push(len); }
  marks.push({p, cum, len: Math.max(len, 1), w: style.w || 1, a: style.a ?? 1, dash: style.dash || null,
              col: extra.col || '#000', fill: extra.fill || null, fa: extra.fa ?? .78, live: extra.live || null, base: B, group: GROUP, fade: extra.fade || null, cost: extra.fill ? 90 : Math.max(len, 12)});
}
const line = (a, b, s, e) => add([a, b], s, e);
// A callout: a dot on the element, a leader line with a level shoulder, then a heading and a few lines of text.
// at = the point on the element [x, y, height]; side = 'L' or 'R' column; dy moves the text up or down from that point.
const COL = {L: 96, R: 1196, width: 310};
function callout(at, head, body, side, dy = 0) {
  const a = P(at[0] + BASE[0], at[1] + BASE[1], (at[2] || 0) + BASE[2]), y = a[1] + dy, dot = [];
  const end = side === 'R' ? COL.R - 14 : COL.L + COL.width + 14, sh = side === 'R' ? end - 50 : end + 50;
  for (let i = 0; i <= 12; i++) { const t = i / 12 * Math.PI * 2; dot.push([a[0] + Math.cos(t) * 3, a[1] + Math.sin(t) * 3]); }
  add(dot, KNOWN, {fill: '#000', fa: 1, screen: true});
  add([a, [sh, y], [end, y]], {w: .9}, {screen: true});
  marks.push({head, body, x: COL[side], y, cost: 120, group: GROUP});
}
function note(at, text, dx, dy) {                    // a small label beside something on the site
  const a = P(at[0], at[1], at[2] || 0), ex = a[0] + dx, ey = a[1] + dy, right = dx > 0;
  add([a, [ex + (right ? -40 : 40), ey], [ex - (right ? 8 : -8), ey]], {w: .8}, {screen: true});
  marks.push({note: text, x: ex, y: ey, align: right ? 'left' : 'right', cost: 60, group: GROUP});
}
function blob(x, y, w, h, r, cut = false) { marks.push({blob: [x, y, w, h, r], cut, cost: 45, group: GROUP}); }   // a rounded patch of the colour (cut = rubs the colour out instead)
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
const WALL = 4, T = 1;                          // wall height at the cut, wall thickness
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
const POND = {x: 36, y: 52, rx: 7.5, ry: 4.8}, SP = {x: 17, y: 17}, PP = 6;   // pond; station point and picture plane of the perspective set-up
function fishPts(i, time) {                          // a fish circling the pond
  const a = i * 2.3 + time * (.10 + i * .025), rx = POND.rx * (.42 + i * .13), ry = POND.ry * (.42 + i * .13);
  const cx = POND.x + Math.cos(a) * rx, cy = POND.y + Math.sin(a) * ry;
  let tx = -Math.sin(a) * rx, ty = Math.cos(a) * ry; const n = Math.hypot(tx, ty); tx /= n; ty /= n;
  const q = (f, s) => [cx + tx * f - ty * s, cy + ty * f + tx * s, 0];
  return [q(-1.5, .5), q(-.9, 0), q(-.3, .38), q(.5, .28), q(1.1, 0), q(.5, -.28), q(-.3, -.38), q(-.9, 0), q(-1.5, -.5)];
}

// ---------- the tower ----------
// A plate of 34 x 24 on every floor, floors FLOOR apart. From the ground up:
// site and entrance, design, history, planning, marine biology, the floor that was not read, spatial media, writing, roof.
const PX = 34, PY = 24, FLOOR = 11.5, SLAB = .8;
const level = n => { BASE = [0, 0, n * FLOOR]; GROUP = n; };
const levelY = n => P(PX / 2, PY / 2, n * FLOOR)[1];   // where a level sits down the page
// The tower is built from a kit of parts, so no two floors have the same outline:
// plate (any outline), round floors with a glazed drum and a curved balcony, walls with arched openings, round columns, stairs.
const CX = PX / 2, CY = PY / 2, DEG = Math.PI / 180;
function plate(poly, verts = true) {                 // a floor: white plate and the edge of its slab
  fill(poly.map(q => [q[0], q[1], 0]), PAPER, .93);
  add(closed(poly.map(q => [q[0], q[1], -SLAB])), THIN); add(closed(poly.map(q => [q[0], q[1], 0])), HEAVY);
  if (verts) for (const q of poly) line([q[0], q[1], -SLAB], [q[0], q[1], 0]);
}
const rectPoly = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const col = (x, y, h = FLOOR - SLAB) => lathe(x, y, [[.5, 0], [.5, h]]);            // a round column
function core() { add(rect(24, 3, 28, 7, 0)); line([24, 3], [28, 7], THIN); line([28, 3], [24, 7], THIN); for (const [x, y] of [[24, 7], [28, 7], [28, 3]]) line([x, y, 0], [x, y, FLOOR - SLAB], {w: .6, a: .4}); }
function opening(at, half, sill, spring) {           // an arched opening drawn on a wall face; at(u, z) gives the point u along the wall at height z
  const o = [at(-half, sill)]; for (let i = 0; i <= 14; i++) { const a = Math.PI * (1 - i / 14); o.push(at(Math.cos(a) * half, spring + Math.sin(a) * half)); } o.push(at(half, sill));
  if (sill) o.push(at(-half, sill)); add(o);
}
function archWallX(x0, x1, y, n, h = 6.6, sill = 1.1, half = 1.5) {                  // a wall along x with n arched openings
  wallSeg(x0, y - T, x1, y, 0, h); for (let i = 0; i < n; i++) { const c = x0 + (x1 - x0) * (i + .5) / n; opening((u, z) => [c + u, y, z], half, sill, h - half - 1.6); }
}
function archWallY(y0, y1, x, n, h = 6.6, sill = 1.1, half = 1.5) {                  // the same along y
  wallSeg(x - T, y0, x, y1, 0, h); for (let i = 0; i < n; i++) { const c = y0 + (y1 - y0) * (i + .5) / n; opening((u, z) => [x, c + u, z], half, sill, h - half - 1.6); }
}
function roundFloor(r, drum = 6, balcony = true) {   // a round floor: glazed drum at the back, columns and a curved balcony at the front
  plate(ring(CX, CY, r, r, 0, 56).slice(0, 56).map(q => [q[0], q[1]]), false);
  add(arc(CX, CY, r, 135 * DEG, 315 * DEG, drum, 30)); add(arc(CX, CY, r - T, 135 * DEG, 315 * DEG, drum, 30), THIN);
  add(arc(CX, CY, r, 135 * DEG, 315 * DEG, drum * .45, 30), THIN);                                                             // transom
  for (let a = 135; a <= 315; a += 15) { const c = Math.cos(a * DEG), n = Math.sin(a * DEG); line([CX + c * r, CY + n * r, 0], [CX + c * r, CY + n * r, drum], a % 45 ? THIN : KNOWN); line([CX + c * r, CY + n * r, drum], [CX + c * (r - T), CY + n * (r - T), drum], THIN); }
  for (const a of [-30, 15, 60, 105]) col(CX + Math.cos(a * DEG) * (r - 1.2), CY + Math.sin(a * DEG) * (r - 1.2));
  if (!balcony) return;
  const R2 = r + 2.4; add(arc(CX, CY, R2, -40 * DEG, 130 * DEG, 0, 30)); add(arc(CX, CY, R2, -40 * DEG, 130 * DEG, 1.4, 30)); add(arc(CX, CY, R2, -40 * DEG, 130 * DEG, -SLAB, 30), THIN);
  for (let a = -40; a <= 130; a += 5) line([CX + Math.cos(a * DEG) * R2, CY + Math.sin(a * DEG) * R2, 0], [CX + Math.cos(a * DEG) * R2, CY + Math.sin(a * DEG) * R2, 1.4], THIN);
  for (const a of [-40, 130]) line([CX + Math.cos(a * DEG) * r, CY + Math.sin(a * DEG) * r, 0], [CX + Math.cos(a * DEG) * R2, CY + Math.sin(a * DEG) * R2, 0]);
}
function flight(p0, p1, wide, steps) {               // a stair flight from p0 to p1 [x, y, z]; wide = [dx, dy] across the treads
  const at = (u, k) => [p0[0] + (p1[0] - p0[0]) * u + wide[0] * k, p0[1] + (p1[1] - p0[1]) * u + wide[1] * k, p0[2] + (p1[2] - p0[2]) * u];
  for (const k of [0, 1]) { const o = []; for (let i = 0; i < steps; i++) { const a = at(i / steps, k), b = at((i + 1) / steps, k); o.push(a, [b[0], b[1], a[2]]); } o.push(at(1, k)); add(o); }
  for (let i = 0; i <= steps; i++) { const a = at(i / steps, 0), b = at(i / steps, 1); line(a, b, THIN); if (i < steps) { const n = at((i + 1) / steps, 0), m = at((i + 1) / steps, 1); line([n[0], n[1], a[2]], [m[0], m[1], a[2]], THIN); } }
}
const outside = up => flight([PX + 1, up ? 21 : 3, 0], [PX + 1, up ? 3 : 21, FLOOR], [2.6, 0], 16);   // the stair on the outside of the tower, one flight per floor

// ---------- the colour: a flowing shape behind the tower, missing where the machine did not read ----------
GROUP = 99;
{ const y = levelY, R = 66;
  blob(470, y(9.25), 660, y(-1.25) - y(9.25), 90);                  // the spine behind the tower
  blob(800, y(9.25), 700, y(7) - y(9.25), R);                       // right: roof and writing
  blob(90, y(7) + 14, 710, y(6) - y(7) - 14, R);                    // left: spatial media
  blob(800, y(5), 760, y(3) - y(5), R);                             // right: marine biology and planning
  blob(40, y(3) + 14, 760, y(1) - y(3) - 14, R);                    // left: history and design
  blob(800, y(1) + 14, 690, y(-1.25) - y(1) - 14, R);               // right: the ground
  blob(0, y(6) + 26, DW, y(5) - y(6) - 52, 0, true); }              // the storey that was not read: no colour at all
marks.push({head: '295 CHATS', body: 'I scanned the titles of 295 chats from 2023–2026 and read several conversations. I didn’t read every message, so this is a pattern-based impression.', x: 1196, y: 150, cost: 120, group: 99});
GROUP = -1;

// ---------- 0. the site: grid, contours and spot levels, trees, water, planter ----------
for (const x of [0, PX]) { line([x, -20], [x, 46], CL); bubble(x, -21.9); }
for (const y of [0, PY]) { line([-20, y], [56, y], CL); bubble(-21.9, y); }
for (let c = 0; c < 7; c++) { const o = []; for (let x = -110; x <= 120; x += 2) o.push([x + c * 6, x * -.55 + c * 15 - 20 + 5 * Math.sin(x * .07 + c * 1.3)]); add(o, {w: .6, a: .3}); }
for (const [x, y] of [[-14, 12], [46, 8], [-40, 48], [60, 40], [20, 44], [-52, 20]]) { line([x - .9, y], [x + .9, y], THIN); line([x, y - .9], [x, y + .9], THIN); }
treeSym(-14, 2, 4.4, 14); treeSym(48, 22, 3.6, 10); treeSym(66, 4, 2.8, 7);
// fishing: water, drawn with a water hatch, and a section line cut through it
add(ring(POND.x, POND.y, POND.rx, POND.ry, 0, 60, .04, 1)); add(ring(POND.x, POND.y, POND.rx + .8, POND.ry + .8, 0, 60, .04, 1), THIN);
for (let j = -3; j <= 3; j++) { const y = POND.y + j * 1.15, w = POND.rx * Math.sqrt(Math.max(0, 1 - (j * 1.15 / POND.ry) ** 2)) - 1; for (let x = POND.x - w + (j % 2 ? .8 : 0); x < POND.x + w - 1.2; x += 3.1) line([x, y], [x + 1.7, y], {w: .6, a: .55}); }
for (let i = 0; i < 3; i++) add(fishPts(i, 0), THIN, {live: t => fishPts(i, t)});
line([POND.x - 12, POND.y], [POND.x + 12, POND.y], {w: 1.4, dash: [16, 4, 3, 4]});
for (const sx of [-1, 1]) { const x = POND.x + sx * 13.8; add(ring(x, POND.y, 1.8, 1.8, 0, 24)); fill([[x - 1.8, POND.y], [x + 1.8, POND.y], [x, POND.y - 3]], '#000', 1); }
// gardening: a planter with shrubs
wallSeg(42, 32, 53, 36.5, 0, 1.3, false); for (const [x, y, r] of [[44.2, 34.2, 1.3], [47.5, 34, 1.5], [50.8, 34.4, 1.2]]) shrub(x, y, r, 1.3);
note([POND.x - 5, POND.y], 'FISHING', -110, 30); note([47.5, 34.2, 1.3], 'GARDENING', 90, 30);
marks.push({head: 'THE PLACE-CENTERED MAKER', body: 'Someone who notices how spaces, objects, and systems shape people’s feelings and daily lives, then tries to make them more meaningful, useful, and connected to their surroundings.', x: COL.R, y: levelY(-2.75), cost: 120, group: -1});
// dimension strings, north arrow, graphic scale
line([0, 32], [PX, 32]); for (const x of [0, PX]) { line([x, PY + 1.5], [x, 33.6], THIN); tick(x, 32); }
line([42, 0], [42, PY]); for (const y of [0, PY]) { line([PX + 1.5, y], [43.6, y], THIN); tick(42, y); }
add(ring(62, 46, 3.6, 3.6, 0, 36)); fill([[62, 42.4], [63.7, 48.4], [62, 47.2], [60.3, 48.4]], '#000', 1); line([62, 41], [62, 51], THIN);
for (let i = 0; i < 4; i++) { if (i % 2 == 0) fill(rect(6 + i * 6, 48, 12 + i * 6, 49.2), '#000', 1); add(rect(6 + i * 6, 48, 12 + i * 6, 49.2)); }

// ---------- level 0. COMMUNITIES: the open ground floor, a door, a round table with seats ----------
level(0);
plate(rectPoly(-5, -4, PX + 5, PY + 5)); for (const [x, y] of [[-5, PY + 5], [PX + 5, PY + 5], [PX + 5, -4]]) line([x, y, -SLAB], [x, y, -6], THIN);   // a plinth
add([[-5, PY + 5, -6], [PX + 5, PY + 5, -6], [PX + 5, -4, -6]], THIN);
archWallX(0, PX, 0, 5); archWallY(0, PY, 0, 3, 6.6, 0, 1.9);
for (const [x, y] of [[1, PY - 1], [PX - 1, PY - 1], [PX - 1, 1]]) col(x, y); core(); outside(true);
flight([6, PY + 5, 0], [6, PY + 17, -6], [13, 0], 14);                                                       // the grand stair down to the ground
add(rect(6, PY + 17, 19, PY + 22, -6)); flight([6, PY + 17, -6], [-6, PY + 17, -10], [0, 5], 10);
flight([PX + 5, 5, 0], [PX + 16, 5, -6], [0, 11], 13);
fill(ring(15, 13, 3.2, 3.2, 2.5, 32), ACCENT.justice, .7); lathe(15, 13, [[3.2, 2.3], [3.2, 2.5]]); line([15, 13, 0], [15, 13, 2.3], THIN);
for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + .3, x = 15 + Math.cos(a) * 4.9, y = 13 + Math.sin(a) * 4.9; add(ring(x, y, .9, .9, 0, 16), THIN); add(ring(x, y, .9, .9, 1.6, 16)); }
callout([15, 13, 2.5], 'COMMUNITY', 'Environmental justice and how communities experience change. A person’s sense of belonging.', 'L', 10);

// ---------- level 1. DESIGN: a drafting table with a sheet and parallel bar, a stool, a plan chest ----------
level(1); plate(rectPoly(0, 0, PX, PY)); archWallX(0, PX, 0, 4); archWallY(0, PY, 0, 3);
for (const [x, y] of [[1, PY - 1], [PX - 1, PY - 1], [PX - 1, 1]]) col(x, y); core(); outside(false);
fill(rect(8, 8, 22, 15, 3), ACCENT.design, .85);
wallSeg(8, 8, 22, 15, 2.7, 3, false); legs(8, 8, 22, 15, 2.7);
add(rect(10, 9, 19, 14, 3)); add(rect(11.2, 10, 17.8, 13, 3), THIN); line([14.5, 10, 3], [14.5, 13, 3], THIN); line([11.2, 11.6, 3], [14.5, 11.6, 3], THIN);
line([8.6, 14.4, 3], [21.4, 14.4, 3]); line([8.6, 14.1, 3], [21.4, 14.1, 3], THIN);
lathe(25, 18, [[1.05, 1.9], [1.05, 2.1]]); line([25, 18, 0], [25, 18, 1.9], THIN); add(ring(25, 18, 1.05, 1.05, 0, 20), THIN);
wallSeg(3, 1, 17, 3.6, 0, 2.6, false); for (const z of [.65, 1.3, 1.95]) line([3, 3.6, z], [17, 3.6, z], THIN);
callout([20, 12, 3], 'DESIGN', 'Interior, architectural, landscape, and product design. A design student or emerging designer.', 'R', -84);

// ---------- level 2. HISTORY, HERITAGE: a colonnade (cut columns, centre lines, beam) and an arch ----------
level(2); plate(rectPoly(0, 0, PX, PY)); archWallX(0, PX, 0, 5, 9, 0, 2.3); archWallY(0, PY, 0, 3, 9, 0, 2.6);   // an arcade
for (const [x, y] of [[1, PY - 1], [PX - 1, PY - 1], [PX - 1, 1]]) col(x, y); core(); outside(true);
for (const x of [6, 12, 18, 24]) { fill(ring(x, 16, 1.05, 1.05, 0, 24), ACCENT.history, .9); lathe(x, 16, [[1.05, 0], [1.05, 9]]); line([x - 2.4, 16], [x + 2.4, 16], CL); line([x, 13.6], [x, 18.4], CL); }
add(rect(4.6, 14.9, 25.4, 17.1, 9)); add(rect(4.6, 14.9, 25.4, 17.1, 10)); for (const [x, y] of [[4.6,14.9],[25.4,14.9],[25.4,17.1],[4.6,17.1]]) line([x, y, 9], [x, y, 10]);
{ const gx = 14, gy = 6.5, half = 2.6, spring = 4, face = x => [[x, gy - half, 0], ...arc(0, 0, half, Math.PI, 0, 0, 20).map(q => [x, gy + q[0], spring + q[1]]), [x, gy + half, 0]];
  add(rect(gx, gy - 4.5, gx + T, gy + 4.5, 0), HEAVY); add(rect(gx, gy - 4.5, gx + T, gy + 4.5, 8.4));
  for (const [x, y] of [[gx, gy - 4.5], [gx + T, gy - 4.5], [gx + T, gy + 4.5], [gx, gy + 4.5]]) line([x, y, 0], [x, y, 8.4]);
  add(face(gx)); add(face(gx + T), THIN);
  line([gx, gy, 0], [gx, gy, 9.6], CL); line([gx, gy - half - 1, spring], [gx, gy + half + 1, spring], CL); line([gx, gy, spring], [gx, gy + half * .707, spring + half * .707], THIN); }
callout([24, 16, 6], 'HISTORY', 'Art, design history, cultural heritage, and provenance. Memory, identity, and lived experience.', 'R', -92);

// ---------- level 3. ECOLOGY, PLANNING: a block model of a neighbourhood with its shared green ----------
level(3); plate(rectPoly(-5, -2, PX + 3, PY - 2)); archWallX(-5, PX + 3, -2, 5); archWallY(-2, PY - 2, -5, 3);   // this floor slides out past the ones below
for (const [x, y] of [[-4, PY - 3], [PX + 2, PY - 3], [PX + 2, -1]]) col(x, y); core(); outside(false);
add(rect(9, 7, 25, 19, 0)); add(rect(9, 7, 25, 19, .5), HEAVY); for (const [x, y] of [[9,19],[25,19],[25,7]]) line([x, y, 0], [x, y, .5]);
{ const hts = [3.4, 7.2, 2.4, 5, 1.8, 0, 8.6, 3, 5.6, 2.2, 3.8, 2.8]; let i = 0;
  for (let gy = 0; gy < 3; gy++) for (let gx = 0; gx < 4; gx++) { const x = 10.2 + gx * 3.6, y = 8.2 + gy * 3.6, h = hts[i++];
    if (!h) { fill(rect(x, y, x + 2.6, y + 2.6, .5), ACCENT.ecology, .9); add(rect(x, y, x + 2.6, y + 2.6, .5)); continue; }
    add(rect(x, y, x + 2.6, y + 2.6, .5), THIN); add(rect(x, y, x + 2.6, y + 2.6, .5 + h)); for (const [a, b] of [[x,y],[x+2.6,y],[x+2.6,y+2.6],[x,y+2.6]]) line([a, b, .5], [a, b, .5 + h], THIN); } }
callout([13, 12, 4], 'PLANNING', 'Sustainability, regenerative design, ecology, and urban planning. The feel of a room, a neighborhood.', 'L', 10);

// ---------- level 4. MARINE BIOLOGY: a glass tank with jellyfish, fish and weed ----------
level(4); roundFloor(15.5, 7);
{ const x0 = 5, y0 = 6, x1 = 25, y1 = 19, top = 8.4, water = 7.2;
  fill([[x0, y1, 0], [x1, y1, 0], [x1, y1, water], [x0, y1, water]], ACCENT.marine, .22); fill(rect(x0, y0, x1, y1, water), ACCENT.marine, .38);
  add(rect(x0, y0, x1, y1, 0), HEAVY); add(rect(x0, y0, x1, y1, top)); for (const [x, y] of [[x0,y0],[x1,y0],[x1,y1],[x0,y1]]) line([x, y, 0], [x, y, top]);
  add(rect(x0, y0, x1, y1, water), THIN); for (let i = 0; i < 6; i++) line([x0 + 1.5 + i * 3.2, y1, water - .5 - (i % 2) * .5], [x0 + 3.3 + i * 3.2, y1, water - .5 - (i % 2) * .5], {w: .6, a: .6});   // water line
  const jelly = (cx, cy, cz, r, ph) => t => { const z = cz + Math.sin(t * .7 + ph) * .7, k = 1 + Math.sin(t * 1.4 + ph) * .12, o = [];
    for (let i = 0; i <= 14; i++) { const a = Math.PI * (1 - i / 14); o.push([cx + Math.cos(a) * r * k, cy, z + Math.sin(a) * r * .8 / k]); }
    for (let j = 0; j < 5; j++) { const x = cx + r * k * (1 - j / 2); o.push([x, cy, z]); for (let i = 1; i <= 6; i++) o.push([x + Math.sin(i * 1.1 + t * 1.2 + j + ph) * .28 * i / 3, cy, z - i * r * .34]); for (let i = 5; i >= 0; i--) o.push([x + Math.sin(i * 1.1 + t * 1.2 + j + ph) * .28 * i / 3, cy, z - i * r * .34]); }
    return o; };
  const fish = (cy, cz, ph, sp) => t => { const u = t * sp + ph, cx = 15 + Math.sin(u) * 7, d = Math.cos(u) >= 0 ? 1 : -1, z = cz + Math.sin(u * 2.3) * .3, q = (f, h) => [cx + d * f, cy, z + h];
    return [q(-1.5, .5), q(-.9, 0), q(-.3, .38), q(.5, .28), q(1.1, 0), q(.5, -.28), q(-.3, -.38), q(-.9, 0), q(-1.5, -.5)]; };
  for (const f of [jelly(10, 10, 5.2, 2.2, 0), jelly(19, 15, 4.6, 1.6, 2), jelly(21.5, 9, 5.6, 1.1, 4)]) add(f(0), KNOWN, {live: f});
  for (const f of [fish(13, 2.4, 0, .22), fish(16.5, 3.4, 2.2, .17), fish(11, 5.8, 4, .26)]) add(f(0), THIN, {live: f});
  for (const [x, y, h] of [[7, 16, 3.4], [8, 15.4, 2.4], [23, 12, 2.8]]) { const weed = t => { const o = []; for (let i = 0; i <= 10; i++) o.push([x + Math.sin(i * .7 + t * .9 + x) * .35 * i / 5, y, i / 10 * h]); return o; }; add(weed(0), THIN, {live: weed}); } }
callout([9, 12, 5], 'MARINE BIOLOGY', '', 'L', -30);

// ---------- level 5. NOT READ: an empty storey, only its corners ----------
level(5);
{ const g = 4.5, z1 = FLOOR - SLAB;
  for (const [x, dx] of [[0, 1], [PX, -1]]) for (const [y, dy] of [[0, 1], [PY, -1]]) for (const [z, dz] of [[0, 1], [z1, -1]]) {
    const st = z ? KNOWN : HEAVY; line([x + dx * g, y, z], [x, y, z], st); line([x, y, z], [x, y + dy * g, z], st); line([x, y, z], [x, y, z + dz * g * .7], KNOWN); }
  line([0, 0], [PX, PY], {w: .6, a: .3}); line([PX, 0], [0, PY], {w: .6, a: .3}); }
callout([17, 12, 4], 'NOT READ', 'I’ve left out family details.', 'R', 0);

// ---------- level 6. SPATIAL COMPUTING, IMMERSIVE MEDIA, AUDIO: a perspective set-up inside rings of sound ----------
level(6); plate([[7, 0], [27, 0], [PX, 7], [PX, 17], [27, PY], [7, PY], [0, 17], [0, 7]]); archWallX(7, 27, 0, 3); archWallY(7, 17, 0, 2);   // an octagon
for (const [x, y] of [[1, 16.5], [7.5, PY - 1], [26.5, PY - 1], [PX - 1, 16.5], [PX - 1, 7.5]]) col(x, y); core(); outside(true);
for (let i = 0; i < 7; i++) add(ring(SP.x, SP.y, 1.5 + i * 1.6), {w: 1.1}, {col: ACCENT.spatial, live: t => ring(SP.x, SP.y, 1.5 + (i * 1.6 + t * .6) % 11.2), fade: t => 1 - ((i * 1.6 + t * .6) % 11.2) / 11.2 * Math.min(1, t / 5) * .85});
add(ring(SP.x, SP.y, .7, .7, 0, 16)); line([SP.x - 1.3, SP.y], [SP.x + 1.3, SP.y]); line([SP.x, SP.y - 1.3], [SP.x, SP.y + 1.3]);
line([SP.x, SP.y + 4], [SP.x, PP - 4], CL);
for (const dx of [-7, 7]) line([SP.x, SP.y], [SP.x + dx * 1.4, SP.y - (SP.y - PP) * 1.4], THIN);
add(closed([[SP.x - 8, PP, 0], [SP.x + 8, PP, 0], [SP.x + 8, PP, 8], [SP.x - 8, PP, 8]])); line([SP.x - 8, PP, 0], [SP.x + 8, PP, 0], HEAVY);
line([SP.x - 8, PP, 4], [SP.x + 8, PP, 4], CL); line([SP.x, PP, 0], [SP.x, PP, 8], CL);
for (const [x, z] of [[-8, 0], [8, 0], [8, 8], [-8, 8]]) line([SP.x + x, PP, z], [SP.x, PP, 4], {w: .6, a: .4});
for (const dx of [-11, 11]) { const x = SP.x + dx, y = SP.y + 3; line([x, y, 0], [x, y, 4.4], THIN); wallSeg(x - .8, y - .8, x + .8, y + .8, 4.4, 6.2, false); add(ring(x, y, 1.1, 1.1, 0, 16), THIN); }
callout([SP.x + 4, SP.y - 3, 0], 'SPATIAL MEDIA', 'Spatial computing, immersive media, and spatial audio.', 'R', -30);

// ---------- level 7. WRITING: a desk with a ruled sheet, a seat, a bookshelf ----------
level(7); roundFloor(14, 6.4);
wallSeg(8, 10, 19, 16.5, 2.6, 2.9, false); legs(8, 10, 19, 16.5, 2.6);
fill(rect(10, 11.2, 16, 15.4, 2.9), ACCENT.writing, .9); add(rect(10, 11.2, 16, 15.4, 2.9));
for (let i = 0; i < 5; i++) { const y = 11.8 + i * .75; line([10.6, y, 2.9], [15.4, y, 2.9], {w: .6}, {col: '#fff'}); line([10.6, y + .28, 2.9], [15.4 - (i % 3) * 1.1, y + .28, 2.9], {w: .6}, {col: '#fff'}); }
add(rect(21, 12, 23.6, 14.6, 0), THIN); add(rect(21, 12, 23.6, 14.6, 1.7)); for (const [x, y] of [[21,12],[23.6,12],[23.6,14.6],[21,14.6]]) line([x, y, 0], [x, y, 1.7], THIN);
wallSeg(10, 1, 24, 3, 0, 5.6, false); for (const z of [1.3, 2.6, 3.9]) line([10, 3, z], [24, 3, z], THIN); for (let i = 0; i < 12; i++) for (const z of [1.3, 2.6, 3.9]) line([10.6 + i * 1.1, 3, z], [10.6 + i * 1.1, 3, z + 1.1 - ((i + z * 10) % 3) * .2], THIN);
callout([11, 13, 2.9], 'WRITING', 'Reflective and visual, using familiar images and metaphors to make academic ideas feel human.', 'L', 0);

// ---------- level 8. the roof: photography (a view marker with its cone of view), a mast, the lifted roof frame ----------
level(8);
plate(ring(CX, CY, 11.5, 11.5, 0, 56).slice(0, 56).map(q => [q[0], q[1]]), false);
add(ring(CX, CY, 11.5, 11.5, 1.3, 56)); for (let a = 0; a < 360; a += 6) line([CX + Math.cos(a * DEG) * 11.5, CY + Math.sin(a * DEG) * 11.5, 0], [CX + Math.cos(a * DEG) * 11.5, CY + Math.sin(a * DEG) * 11.5, 1.3], THIN);   // parapet rail
lathe(CX, CY, [[7.5, 0], [7.5, 3.4]]);                                                                       // the drum
{ const R0 = 7.5, z0 = 3.4, dome = a => [Math.cos(a) * R0, z0 + Math.sin(a) * R0 * .92];
  for (const a of [20, 40, 60, 78]) { const [r, z] = dome(a * DEG); add(ring(CX, CY, r, r, z, 40), THIN); }
  for (let m = 0; m < 12; m++) { const o = []; for (let i = 0; i <= 12; i++) { const [r, z] = dome(i / 12 * 82 * DEG); o.push([CX + Math.cos(m * 30 * DEG) * r, CY + Math.sin(m * 30 * DEG) * r, z]); } add(o, m % 3 ? THIN : KNOWN); }
  for (const a of SIL) { const o = []; for (let i = 0; i <= 12; i++) { const [r, z] = dome(i / 12 * 82 * DEG); o.push([CX + Math.cos(a) * r, CY + Math.sin(a) * r, z]); } add(o); }
  lathe(CX, CY, [[1.3, z0 + 6.8], [1.3, z0 + 9.4], [0, z0 + 11]]); line([CX, CY, z0 + 11], [CX, CY, z0 + 22]); line([CX, CY, z0 + 11], [CX, CY, z0 + 28], CL); for (const z of [15, 18, 21]) line([CX - 1.4, CY, z0 + z], [CX + 1.4, CY, z0 + z], THIN); }
add(ring(8.2, 18.6, 1.5, 1.5, 0, 24)); fill([[9.2, 17.6], [7, 17.2], [8.6, 15.8]], '#000', 1);                    // photography: a view marker on the terrace
callout([8.2, 18.6, 0], 'PHOTOGRAPHY', 'A topic explored, not assumed to be a hobby.', 'L', -60);

// ---------- timing: marks are drafted one after another ----------
marks.forEach((m, i) => { m.i = i; }); marks.sort((a, b) => (b.group - a.group) || (a.i - b.i));
{ let total = 0; for (const m of marks) total += m.cost; let t = 0; for (const m of marks) { m.t0 = t / total * DRAW_SECONDS; t += m.cost; m.t1 = t / total * DRAW_SECONDS; } }

// ---------- drawing ----------
const cv = document.getElementById('place'), ctx = cv.getContext('2d');
let W = 0, H = 0, dpr = 1, S = 1, TX = 0, TY = 0, cache = null, pointer = null;
const stage = document.getElementById('stage');
function resize() {
  W = stage.clientWidth; S = W / DW; H = Math.round(DH * S); TX = 0; TY = 0;
  stage.style.height = H + 'px';                   // the page is taller than the window and scrolls
  dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(14e6 / (W * H)));
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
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
  if (m.blob) {                                    // the colour
    const [x, y, w, h, r] = m.blob; c.globalAlpha = f; c.fillStyle = COLOUR; c.globalCompositeOperation = m.cut ? 'destination-out' : 'source-over';
    c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); c.globalCompositeOperation = 'source-over'; return null;
  }
  if (m.note) {                                    // a small label
    c.globalAlpha = f; c.fillStyle = '#000'; c.font = '600 12px "Inter Tight", "Helvetica Neue", Arial, sans-serif'; c.textAlign = m.align; c.textBaseline = 'middle';
    if ('letterSpacing' in c) c.letterSpacing = '1.4px'; c.fillText(m.note, m.x, m.y); return null;
  }
  if (m.head) {                                    // a heading with a few lines of text under it
    c.globalAlpha = f; c.fillStyle = '#000'; c.textAlign = 'left'; c.textBaseline = 'middle';
    if ('letterSpacing' in c) c.letterSpacing = '.5px';
    c.font = '600 30px "Big Shoulders Display", "Arial Narrow", sans-serif'; c.fillText(m.head, m.x, m.y);
    if (!m.body) return null;
    if ('letterSpacing' in c) c.letterSpacing = '0px';
    c.font = '400 14px "Inter Tight", "Helvetica Neue", Arial, sans-serif';
    const rows = []; let row = '';
    for (const word of m.body.split(' ')) { const next = row ? row + ' ' + word : word; if (c.measureText(next).width > COL.width && row) { rows.push(row); row = word; } else row = next; }
    rows.push(row); rows.forEach((r, i) => c.fillText(r, m.x, m.y + 30 + i * 19)); return null;
  }
  if (m.fill) { c.globalAlpha = m.fa * f; c.fillStyle = m.fill; path(c, m.p, m.cum, m.len, 1); c.fill(); return null; }
  c.globalAlpha = m.a; c.strokeStyle = m.col; c.lineWidth = m.w * Math.max(1, .85 / S); c.setLineDash(m.dash || []);
  const tip = path(c, m.p, m.cum, m.len, f); c.stroke(); return tip;
}
function project(pts, B) { const p = pts.map(q => P(q[0] + B[0], q[1] + B[1], (q[2] || 0) + B[2])); return {p, cum: p.map((_, i) => i), len: p.length - 1}; }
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
    for (const m of marks) if (m.live) drawMark(ctx, {...m, ...project(m.live(after), m.base), a: m.fade ? m.fade(after) : m.a}, 1);   // the few things that stay alive: rings of sound, fish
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
addEventListener('resize', () => { if (stage.clientWidth !== W) { resize(); if (still) render(DRAW_SECONDS); } });
cv.addEventListener('pointermove', e => { pointer = [e.offsetX, e.offsetY]; });
cv.addEventListener('pointerleave', () => { pointer = null; });
resize(); requestAnimationFrame(frame);
if (document.fonts) document.fonts.ready.then(() => { cache = null; if (still) render(DRAW_SECONDS); });   // redraw the labels once the typeface has loaded
