// Project 2: Portrait in the Cyber Space.
// A person as a machine described them, drafted as a place. Everything is drawn on one canvas.
//
// The place is a tower: every floor is laid out on a plan (x to the right, y toward the viewer, z up) and shown
// in an isometric view. Each line is added to a list in the order the machine "drafts" it:
// the tower is read from the top floor down, and it has no roof: floors not built yet are dashed.
//
// Things to change are at the top: timing, colours, and the line styles.

const DRAW_SECONDS = 90;          // how long the drawing takes to draft itself (it runs once, then stays)
const DESCRIPTIONS = false;       // false = headings only; true brings back the sentences under each heading
const COLOUR = '#c6cbd0';         // the flowing shape behind the tower: a quiet darker silver (red was too loud)
const PAPER = '#fff';             // things picked out in white on each floor
const ACCENT = {design: PAPER, history: PAPER, ecology: PAPER, justice: PAPER, spatial: '#000', marine: PAPER, writing: PAPER};
const KNOWN = {w: 1.15};                          // ordinary solid line
const HEAVY = {w: 2.7};                           // walls where they meet the floor
const THIN  = {w: .7, a: .62};                    // light solid line
const AXIS  = {w: .6, a: .2, dash: [20, 5, 2, 5]};// construction lines

// ---------- view ----------
const DW = 1600, DH = 2505;                       // the page is drawn in a 1600 x 2505 space and scaled to the window's width
const K = 11.5, OX = 750, OY = 1935;
const TURN_X = 30, TURN_Y = 30, DEPTH = 1;        // the view: 30 / 30 is a true isometric
const rad = d => d * Math.PI / 180;
const LOW = .56;                                  // below 1 = seen from lower down, so the floors of the tower do not hide each other
const AX = [Math.cos(rad(TURN_X)), Math.sin(rad(TURN_X)) * LOW], AY = [-Math.cos(rad(TURN_Y)) * DEPTH, Math.sin(rad(TURN_Y)) * DEPTH * LOW];
const P = (x, y, z = 0) => [OX + (x * AX[0] + y * AY[0]) * K, OY + (x * AX[1] + y * AY[1]) * K - z * K];

// ---------- the list of marks ----------
const marks = [];
let GROUP = -1;                                    // marks are drafted group by group, highest first: the tower is read from the roof down
let ZOOM = null;                                    // [x, y, k]: draws the next marks k times larger around that point (used for the pond and the garden)
let BASE = [0, 0, 0];                               // where the next marks are placed: [x, y, height]. Each floor sets it.
function add(pts, style = KNOWN, extra = {}) {
  if (ZOOM && !extra.screen) { const [zx, zy, k] = ZOOM, z = q => [zx + (q[0] - zx) * k, zy + (q[1] - zy) * k, (q[2] || 0) * k]; pts = pts.map(z); if (extra.live) { const f = extra.live; extra = {...extra, live: t => f(t).map(z)}; } }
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
  const a = P(at[0] + BASE[0], at[1] + BASE[1], (at[2] || 0) + BASE[2]), y = a[1], dot = [];   // leaders are level: the heading sits at the height of its point (dy is no longer used)
  const end = side === 'R' ? COL.R - 14 : COL.L + COL.width + 14, sh = side === 'R' ? end - 50 : end + 50;
  for (let i = 0; i <= 12; i++) { const t = i / 12 * Math.PI * 2; dot.push([a[0] + Math.cos(t) * 3, a[1] + Math.sin(t) * 3]); }
  add(dot, KNOWN, {fill: '#000', fa: 1, screen: true});
  add([a, [end, y]], {w: .9}, {screen: true});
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
const FISH_TOP = [[-1.8,.38],[-1.25,.05],[-.5,.2],[.1,.3],[.35,.62],[.6,.28],[1.05,.17],[1.45,0],[1.05,-.17],[.6,-.28],[.35,-.62],[.1,-.3],[-.5,-.2],[-1.25,-.05],[-1.8,-.38],[-1.55,0],[-1.8,.38]];   // a fish from above: body, side fins, forked tail
const FISH_SIDE = [[-1.8,.6],[-1.3,.07],[-.7,.3],[-.2,.42],[.1,.78],[.55,.42],[1.05,.2],[1.45,0],[1.05,-.2],[.5,-.36],[.25,-.66],[-.1,-.4],[-.7,-.26],[-1.3,-.07],[-1.8,-.6],[-1.55,0],[-1.8,.6]];        // and from the side: back fin, belly fin, tail
function fishPts(i, time) {                          // a fish circling the pond, its tail beating
  const a = i * 2.3 + time * (.10 + i * .025), rx = POND.rx * (.36 + i * .13), ry = POND.ry * (.36 + i * .13);
  const cx = POND.x + Math.cos(a) * rx, cy = POND.y + Math.sin(a) * ry;
  let tx = -Math.sin(a) * rx, ty = Math.cos(a) * ry; const n = Math.hypot(tx, ty); tx /= n; ty /= n;
  return FISH_TOP.map(([f, w]) => { const k = w + (f < 0 ? Math.sin(time * 3 + i * 2) * .2 * -f : 0); return [cx + tx * f - ty * k, cy + ty * f + tx * k, 0]; });
}
function tree(x, y, r, h) {                          // a tree as it stands: tapering trunk, boughs, and a rounded crown of uneven foliage
  const s = x * 1.7 + y, zc = h * .66, hc = h * .36;
  for (const d of [-.3, .3]) add([[x + d * 1.7, y, 0], [x + d, y, h * .15], [x + d * .6, y, h * .36]]);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + s, k = .5 + .3 * Math.abs(Math.sin(i * 1.9 + s)); add([[x, y, h * .28], [x + Math.cos(a) * r * k * .45, y + Math.sin(a) * r * k * .45, h * .42], [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k, h * (.5 + .06 * (i % 3))]], THIN); }
  for (let k = 0; k < 9; k++) { const u = (k + .7) / 9.6, rr = r * Math.sin(Math.PI * u) ** .6 * (.92 + .1 * Math.sin(k * 2.1 + s)), o = [];
    for (let i = 0; i <= 54; i++) { const a = i / 54 * Math.PI * 2, w = 1 + .06 * Math.sin(a * 5 + k * 1.9 + s) + .05 * Math.sin(a * 11 + k + s * 2); o.push([x + Math.cos(a) * rr * w, y + Math.sin(a) * rr * w, zc - hc + 2 * hc * u]); }
    add(o, {w: .6, a: .5}); }
  for (const g of SIL) { const o = []; for (let i = 0; i <= 60; i++) { const u = i / 60 * Math.PI * 2, w = 1 + .06 * Math.sin(u * 9 + s) + .04 * Math.sin(u * 17 + s * 3); o.push([x + Math.cos(g) * Math.cos(u) * r * w, y + Math.sin(g) * Math.cos(u) * r * w, zc + Math.sin(u) * hc * w]); } add(o); break; }
}
function plant(x, y, z, h, s) {                      // a plant: long leaves arching out of one crown
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + s, l = h * (.5 + .25 * Math.abs(Math.sin(i * 2.3 + s))), up = h * (.75 + .3 * Math.sin(i * 1.7 + s)), c = Math.cos(a), n = Math.sin(a);
    add([[x, y, z], [x + c * l * .25, y + n * l * .25, z + up * .7], [x + c * l * .7, y + n * l * .7, z + up], [x + c * l, y + n * l, z + up * .8]], THIN); }
}
function island(x, y, z, r, s, top) {                // a piece of ground adrift beside the tower, with whatever stands on it
  const keep = BASE; BASE = [x, y, z];
  const edge = (k, zz, wob) => { const o = []; for (let i = 0; i <= 36; i++) { const a = i / 36 * Math.PI * 2, w = 1 + wob * Math.sin(a * 3 + s) + wob * .6 * Math.sin(a * 7 + s * 2); o.push([Math.cos(a) * r * k * w, Math.sin(a) * r * k * w, zz]); } return o; };
  fill(edge(1, 0, .08), PAPER, .9); add(edge(1, 0, .08), HEAVY); add(edge(.8, -r * .5, .12), THIN); add(edge(.5, -r * 1.1, .16), THIN); add(edge(.22, -r * 1.7, .2), THIN);
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + s, q = (k, d, zz) => [Math.cos(a + d) * r * k, Math.sin(a + d) * r * k, zz]; add([q(1, 0, 0), q(.8, .2, -r * .5), q(.5, -.1, -r * 1.1), q(.22, .3, -r * 1.7), [0, 0, -r * 2.2]], THIN); }
  if (top) top(); BASE = keep;
}
// ---------- the tower ----------
// A plate of 34 x 24 on every floor, floors FLOOR apart. From the ground up:
// site and entrance, design, history, planning, marine biology, spatial media, writing, and an open top floor.
const PX = 34, PY = 24, FLOOR = 17, SLAB = .8;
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
  wallSeg(x0, y - T, x1, y, 0, h); for (const x of [x0, x1]) line([x, y, h], [x, y, FLOOR - SLAB], THIN); for (let i = 0; i < n; i++) { const c = x0 + (x1 - x0) * (i + .5) / n; opening((u, z) => [c + u, y, z], half, sill, h - half - 1.6); }
}
function archWallY(y0, y1, x, n, h = 6.6, sill = 1.1, half = 1.5) {                  // the same along y
  wallSeg(x - T, y0, x, y1, 0, h); for (const y of [y0, y1]) line([x, y, h], [x, y, FLOOR - SLAB], THIN); for (let i = 0; i < n; i++) { const c = y0 + (y1 - y0) * (i + .5) / n; opening((u, z) => [x, c + u, z], half, sill, h - half - 1.6); }
}
function roundFloor(r, drum = 6, balcony = true) {   // a round floor: glazed drum at the back, columns and a curved balcony at the front
  plate(ring(CX, CY, r, r, 0, 56).slice(0, 56).map(q => [q[0], q[1]]), false);
  add(arc(CX, CY, r, 135 * DEG, 315 * DEG, drum, 30)); add(arc(CX, CY, r - T, 135 * DEG, 315 * DEG, drum, 30), THIN);
  add(arc(CX, CY, r, 135 * DEG, 315 * DEG, drum * .45, 30), THIN);                                                             // transom
  for (let a = 135; a <= 315; a += 15) { const c = Math.cos(a * DEG), n = Math.sin(a * DEG); line([CX + c * r, CY + n * r, 0], [CX + c * r, CY + n * r, drum], a % 45 ? THIN : KNOWN); line([CX + c * r, CY + n * r, drum], [CX + c * (r - T), CY + n * (r - T), drum], THIN); if (a % 45 == 0) line([CX + c * r, CY + n * r, drum], [CX + c * r, CY + n * r, FLOOR - SLAB], THIN); }
  for (const a of [-30, 15, 60, 105]) col(CX + Math.cos(a * DEG) * (r - 1.2), CY + Math.sin(a * DEG) * (r - 1.2));
  if (!balcony) return;
  const R2 = r + 2.4; add(arc(CX, CY, R2, -40 * DEG, 130 * DEG, 0, 30)); add(arc(CX, CY, R2, -40 * DEG, 130 * DEG, 1.4, 30)); add(arc(CX, CY, R2, -40 * DEG, 130 * DEG, -SLAB, 30), THIN);
  for (let a = -40; a <= 130; a += 5) line([CX + Math.cos(a * DEG) * R2, CY + Math.sin(a * DEG) * R2, 0], [CX + Math.cos(a * DEG) * R2, CY + Math.sin(a * DEG) * R2, 1.4], THIN);
  for (const a of [-40, 130]) line([CX + Math.cos(a * DEG) * r, CY + Math.sin(a * DEG) * r, 0], [CX + Math.cos(a * DEG) * R2, CY + Math.sin(a * DEG) * R2, 0]);
  for (let a = -30; a <= 122; a += 4) { const l = 1.5 + 5.5 * Math.abs(Math.sin(a * .37 + r)) ** 2, x = CX + Math.cos(a * DEG) * R2, y = CY + Math.sin(a * DEG) * R2, o = []; for (let i = 0; i <= 8; i++) o.push([x + Math.sin(i * 1.1 + a) * .18, y, 1.4 - (l + 1.4) * i / 8]); add(o, {w: .6, a: .7}); }   // plants trailing over the balcony
}
function flight(p0, p1, wide, steps) {               // a stair flight from p0 to p1 [x, y, z]; wide = [dx, dy] across the treads
  const at = (u, k) => [p0[0] + (p1[0] - p0[0]) * u + wide[0] * k, p0[1] + (p1[1] - p0[1]) * u + wide[1] * k, p0[2] + (p1[2] - p0[2]) * u];
  for (const k of [0, 1]) { const o = []; for (let i = 0; i < steps; i++) { const a = at(i / steps, k), b = at((i + 1) / steps, k); o.push(a, [b[0], b[1], a[2]]); } o.push(at(1, k)); add(o); }
  for (let i = 0; i <= steps; i++) { const a = at(i / steps, 0), b = at(i / steps, 1); line(a, b, THIN); if (i < steps) { const n = at((i + 1) / steps, 0), m = at((i + 1) / steps, 1); line([n[0], n[1], a[2]], [m[0], m[1], a[2]], THIN); } }
}
function spiral(floors, reach) {                      // a spiral stair in its own turret beside the round floors, one turn per floor, with a bridge to each floor
  const d = 14.5, x0 = CX + d, y0 = CY - d, r = 2.3, n = floors * 18, o = [], inner = [], far = d * Math.SQRT2, u = Math.SQRT1_2;
  for (let i = 0; i <= n; i++) { const a = i * 20 * DEG + 135 * DEG, z = i / 18 * FLOOR; o.push([x0 + Math.cos(a) * r, y0 + Math.sin(a) * r, z]); inner.push([x0 + Math.cos(a) * .35, y0 + Math.sin(a) * .35, z]); }
  add(o); for (let i = 0; i <= n; i++) line(inner[i], o[i], THIN);
  line([x0, y0, 0], [x0, y0, floors * FLOOR + 3]);
  reach.forEach((edge, k) => { const z = k * FLOOR, at = (t, w) => [x0 - u * t + u * w, y0 + u * t + u * w, z];     // edge = how far that floor reaches from the centre of the tower
    for (const w of [-.9, .9]) { line(at(r, w), at(far - edge, w)); line([...at(r, w).slice(0, 2), z + 1.2], [...at(far - edge, w).slice(0, 2), z + 1.2], THIN); } });
}
const outside = up => flight([PX + 1, up ? 22 : 2, 0], [PX + 1, up ? 2 : 22, FLOOR], [2.6, 0], 24);   // the stair on the outside of the tower, one flight per floor

GROUP = 99;
marks.push({head: '295 CHATS', body: 'I scanned the titles of 295 chats from 2023–2026 and read several conversations. I didn’t read every message, so this is a pattern-based impression.', x: 1196, y: 150, cost: 120, group: 99});
GROUP = -1;

// ---------- 0. the site: grid, contours and spot levels, trees, water, planter ----------
for (let c = 0; c < 7; c++) { const o = []; for (let x = -110; x <= 120; x += 2) o.push([x + c * 6, x * -.55 + c * 15 - 20 + 5 * Math.sin(x * .07 + c * 1.3)]); add(o, {w: .6, a: .3}); }
tree(-16, 26, 5, 15); tree(50, 22, 4.2, 12); tree(66, 4, 3.4, 9);
ZOOM = [36, 52, 1.9];
// angling: water with an uneven bank, ripples, stones, reeds, fish, and a jetty with a rod left on it
{ const bank = k => { const o = []; for (let i = 0; i <= 72; i++) { const a = i / 72 * Math.PI * 2, w = 1 + .09 * Math.sin(a * 3 + 1) + .05 * Math.sin(a * 7 + 2); o.push([POND.x + Math.cos(a) * POND.rx * w * k, POND.y + Math.sin(a) * POND.ry * w * k, 0]); } return o; };
  add(bank(1)); add(bank(1.09), THIN); add(bank(.9), {w: .6, a: .4});
  for (const [x, y] of [[33, 51], [39.5, 53.5]]) for (const r of [.6, 1.2, 1.9]) add(ring(x, y, r, r * .9, 0, 24), {w: .6, a: .6 - r * .2});
  for (const [x, y, r] of [[28.4, 54.6, .9], [29.7, 55.8, .6], [43.8, 49.3, .8], [42.7, 48.3, .5]]) { add(ring(x, y, r, r * .8, 0, 9, .12, x)); add(ring(x, y, r * .6, r * .5, .5, 9, .12, x), THIN); }
  for (const [x, y] of [[29.8, 48.9], [31.1, 48.2], [41.6, 56], [42.8, 55.3], [28.9, 52.6]]) for (let i = 0; i < 5; i++) { const dx = (i - 2) * .28, h = 1.3 + ((i * 7 + Math.round(x * 3)) % 5) * .25, lean = (i - 2) * .16; add([[x + dx, y, 0], [x + dx + lean * .4, y, h * .6], [x + dx + lean, y, h]], THIN); if (i % 2 == 0) line([x + dx + lean, y, h], [x + dx + lean, y, h + .45], {w: 1.8}); }
  for (let i = 0; i < 3; i++) add(fishPts(i, 0), THIN, {live: t => fishPts(i, t)});
  add(rect(35, 54, 37.2, 60, .6)); for (let y = 54.6; y < 60; y += .6) line([35, y, .6], [37.2, y, .6], THIN); for (const [x, y] of [[35, 54], [37.2, 54], [35, 57], [37.2, 57], [35, 60], [37.2, 60]]) line([x, y, 0], [x, y, .6]);
  add([[36.6, 55.8, .7], [35.4, 54.2, 3], [34.2, 52.7, 4.6], [33.2, 51.5, 5.2]]); line([33.2, 51.5, 5.2], [33, 51, 0], THIN); add(ring(33, 51, .22, .22, .15, 8)); }
ZOOM = [47.5, 34, 1.7];
// horticulture: a raised bed with plants, and canes tied for climbers
wallSeg(42, 32, 53, 36.5, 0, 1.3, false); add(rect(42.4, 32.4, 52.6, 36.1, 1.1), THIN);
for (let i = 0; i < 5; i++) for (const y of [33.4, 35.2]) plant(43.4 + i * 1.6 + (y > 34 ? .5 : 0), y, 1.1, 1.7 + ((i * 3 + (y > 34 ? 1 : 0)) % 4) * .35, i * 2.1 + y);
{ const top = [51.6, 34.3, 5.6]; for (const [x, y] of [[50.8, 33.2], [52.3, 34.2], [51, 35.6]]) line([x, y, 1.1], top); const o = []; for (let i = 0; i <= 40; i++) { const u = i / 40, a = u * 5 * Math.PI; o.push([51.6 + Math.cos(a) * .9 * (1 - u), 34.3 + Math.sin(a) * .9 * (1 - u), 1.1 + u * 4.3]); } add(o, THIN); }
ZOOM = null;
note([POND.x - 9, POND.y + 3], 'ANGLING', -170, 30); note([52, 36, 1.3], 'HORTICULTURE', 110, 30);
tree(70, 30, 4, 12); tree(58, 63, 4.4, 13); tree(10, 62, 3.4, 10); tree(-22, 8, 3.6, 11);
// the fiction: water leaves the tank on the marine floor by a channel and falls past the tower into the pond
{ const z0 = 4 * FLOOR, S = [15.5, 29.4], E = [27, 49], at = (t, k) => [S[0] + (E[0] - S[0]) * t + k, S[1] + (E[1] - S[1]) * t, z0 * (1 - t * t)];
  for (const x of [14.5, 16.5]) add([[x, 19, z0 + .4], [x, 29.4, z0 + .4]]); line([14.5, 29.4, z0 + .4], [16.5, 29.4, z0 + .4]);
  const side = k => { const o = []; for (let i = 0; i <= 30; i++) o.push(at(i / 30, k)); return o; };
  fill(side(-1).concat(side(1).reverse()), PAPER, .6);
  for (const k of [-1, -.5, 0, .5, 1]) { const f = t => { const o = []; for (let i = 0; i <= 40; i++) { const u = i / 40; o.push(at(u, k + Math.sin(u * 30 - t * 6 + k * 4) * .12 * u)); } return o; }; add(f(0), Math.abs(k) == 1 ? KNOWN : THIN, {live: f}); }
  for (const r of [1.2, 2.2, 3.4, 4.8]) add(ring(E[0], E[1], r, r * .9, 0, 30), {w: .7, a: .8 - r * .13}, {live: t => ring(E[0], E[1], r + Math.sin(t * 2 + r) * .25, (r + Math.sin(t * 2 + r) * .25) * .9, 0, 30)}); }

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
callout([15, 13, 2.5], 'COMMONS', 'Environmental justice and how communities experience change. A person’s sense of belonging.', 'L', 10);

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
callout([24, 16, 6], 'HERITAGE', 'Art, design history, cultural heritage, and provenance. Memory, identity, and lived experience.', 'R', -92);

// ---------- level 3. ECOLOGY, PLANNING: a block model of a neighbourhood with its shared green ----------
level(3); plate([[4, 0], [30, 0], [PX, 4], [PX, 20], [30, PY], [4, PY], [0, 20], [0, 4]]); archWallX(4, 30, 0, 4); archWallY(4, 20, 0, 3);   // an octagon: the square base turns toward the round floors above
for (const [x, y] of [[1, 19.5], [4.5, PY - 1], [29.5, PY - 1], [PX - 1, 19.5], [PX - 1, 4.5]]) col(x, y); core(); spiral(4, [17.7, 15, 13.8, 12.6, 11.4]);
add(rect(9, 7, 25, 19, 0)); add(rect(9, 7, 25, 19, .5), HEAVY); for (const [x, y] of [[9,19],[25,19],[25,7]]) line([x, y, 0], [x, y, .5]);
{ const hts = [3.4, 7.2, 2.4, 5, 1.8, 0, 8.6, 3, 5.6, 2.2, 3.8, 2.8]; let i = 0;
  for (let gy = 0; gy < 3; gy++) for (let gx = 0; gx < 4; gx++) { const x = 10.2 + gx * 3.6, y = 8.2 + gy * 3.6, h = hts[i++];
    if (!h) { fill(rect(x, y, x + 2.6, y + 2.6, .5), ACCENT.ecology, .9); add(rect(x, y, x + 2.6, y + 2.6, .5)); continue; }
    add(rect(x, y, x + 2.6, y + 2.6, .5), THIN); add(rect(x, y, x + 2.6, y + 2.6, .5 + h)); for (const [a, b] of [[x,y],[x+2.6,y],[x+2.6,y+2.6],[x,y+2.6]]) line([a, b, .5], [a, b, .5 + h], THIN); } }
callout([13, 12, 4], 'PROGRAMMING', 'Sustainability, regenerative design, ecology, and urban planning. The feel of a room, a neighborhood.', 'L', 10);

// ---------- level 4. MARINE BIOLOGY: a glass tank with jellyfish, fish and weed ----------
level(4); roundFloor(15, 7);
{ const x0 = 5, y0 = 6, x1 = 25, y1 = 19, top = 8.4, water = 7.2;
  fill([[x0, y1, 0], [x1, y1, 0], [x1, y1, water], [x0, y1, water]], ACCENT.marine, .22); fill(rect(x0, y0, x1, y1, water), ACCENT.marine, .38);
  add(rect(x0, y0, x1, y1, 0), HEAVY); add(rect(x0, y0, x1, y1, top)); for (const [x, y] of [[x0,y0],[x1,y0],[x1,y1],[x0,y1]]) line([x, y, 0], [x, y, top]);
  add(rect(x0, y0, x1, y1, water), THIN); for (let i = 0; i < 6; i++) line([x0 + 1.5 + i * 3.2, y1, water - .5 - (i % 2) * .5], [x0 + 3.3 + i * 3.2, y1, water - .5 - (i % 2) * .5], {w: .6, a: .6});   // water line
  const jelly = (cx, cy, cz, r, ph) => {              // a jellyfish in the round: a pulsing bell, a scalloped rim, fine tentacles and frilled arms
    const beat = t => { const p = Math.sin(t * 1.4 + ph); return {z: cz + Math.sin(t * .7 + ph) * .6, k: 1 + p * .1, h: r * .78 * (1 - p * .12)}; }, len = Math.min(r * 2.6, cz - .7);
    const L = (f, st = KNOWN) => add(f(0), st, {live: f});
    for (let d = 0; d < 4; d++) { const a = d * Math.PI / 4; L(t => { const b = beat(t), o = []; for (let i = 0; i <= 16; i++) { const u = Math.PI * (1 - i / 16), q = Math.cos(u) * r * b.k; o.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q, b.z + Math.sin(u) ** .8 * b.h]); } return o; }, d % 2 ? THIN : KNOWN); }
    L(t => { const b = beat(t), o = []; for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, q = r * b.k * (1 + .05 * Math.sin(a * 12)); o.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q, b.z - .12 * r * Math.abs(Math.sin(a * 6))]); } return o; });
    L(t => { const b = beat(t); return ring(cx, cy, r * b.k * .72, r * b.k * .72, b.z + b.h * .62, 32); }, THIN);
    for (let j = 0; j < 10; j++) L(t => { const b = beat(t), a = j / 10 * Math.PI * 2 + ph, o = []; for (let i = 0; i <= 12; i++) { const d = i / 12, sway = Math.sin(i * .8 - t * 1.3 + j + ph) * .22 * r * d; o.push([cx + Math.cos(a) * r * b.k * (1 - d * .25) + sway, cy + Math.sin(a) * r * b.k * (1 - d * .25), b.z - d * len]); } return o; }, THIN);
    for (let j = 0; j < 4; j++) L(t => { const b = beat(t), a = j / 4 * Math.PI * 2 + .4, o = []; for (let i = 0; i <= 44; i++) { const d = i / 44, ruff = Math.sin(i * .8 + j) * .1 * r * (1 - d * .5), sway = Math.sin(i * .22 - t * 1.1 + j) * .22 * r * d; o.push([cx + Math.cos(a) * r * .22 + sway + ruff, cy + Math.sin(a) * r * .22, b.z - d * len * .75 + b.h * .3 * (1 - d)]); } return o; }, {w: .9});
  };
  const fish = (cy, cz, ph, sp) => t => { const u = t * sp + ph, cx = 15 + Math.sin(u) * 7, d = Math.cos(u) >= 0 ? 1 : -1, z = cz + Math.sin(u * 2.3) * .3; return FISH_SIDE.map(([f, h]) => [cx + d * f * .9, cy, z + h * .9]); };
  jelly(10, 10, 5.2, 2.2, 0); jelly(19, 15, 4.6, 1.6, 2); jelly(21.5, 9, 5.6, 1.1, 4);
  for (const f of [fish(13, 2.4, 0, .22), fish(16.5, 3.4, 2.2, .17), fish(11, 5.8, 4, .26)]) add(f(0), THIN, {live: f});
  for (const [x, y, h] of [[7, 16, 3.6], [23, 12, 3], [15, 17.6, 2], [9.5, 8, 2.4]]) for (let b = 0; b < 5; b++) { const hh = h * (.55 + .45 * Math.abs(Math.sin(b * 2.3 + x))), dx = (b - 2) * .3; const weed = t => { const o = []; for (let i = 0; i <= 10; i++) o.push([x + dx + (b - 2) * .12 * i / 3 + Math.sin(i * .5 + t * .9 + x + b) * .3 * i / 6, y, i / 10 * hh]); return o; }; add(weed(0), THIN, {live: weed}); } }
callout([9, 12, 5], 'MARINE BIOLOGY', '', 'L', -30);

// ---------- level 5. SPATIAL COMPUTING, IMMERSIVE MEDIA, AUDIO: a perspective set-up inside rings of sound ----------
level(5); roundFloor(13.8, 6.6);
for (let i = 0; i < 7; i++) add(ring(SP.x, SP.y, 1.5 + i * 1.6), {w: 1.1}, {col: ACCENT.spatial, live: t => ring(SP.x, SP.y, 1.5 + (i * 1.6 + t * .6) % 11.2), fade: t => 1 - ((i * 1.6 + t * .6) % 11.2) / 11.2 * Math.min(1, t / 5) * .85});
add(ring(SP.x, SP.y, .7, .7, 0, 16)); line([SP.x - 1.3, SP.y], [SP.x + 1.3, SP.y]); line([SP.x, SP.y - 1.3], [SP.x, SP.y + 1.3]);
line([SP.x, SP.y + 4], [SP.x, PP - 4], CL);
for (const dx of [-7, 7]) line([SP.x, SP.y], [SP.x + dx * 1.4, SP.y - (SP.y - PP) * 1.4], THIN);
add(closed([[SP.x - 8, PP, 0], [SP.x + 8, PP, 0], [SP.x + 8, PP, 8], [SP.x - 8, PP, 8]])); line([SP.x - 8, PP, 0], [SP.x + 8, PP, 0], HEAVY);
line([SP.x - 8, PP, 4], [SP.x + 8, PP, 4], CL); line([SP.x, PP, 0], [SP.x, PP, 8], CL);
for (const [x, z] of [[-8, 0], [8, 0], [8, 8], [-8, 8]]) line([SP.x + x, PP, z], [SP.x, PP, 4], {w: .6, a: .4});
for (const dx of [-11, 11]) { const x = SP.x + dx, y = SP.y + 1; line([x, y, 0], [x, y, 4.4], THIN); wallSeg(x - .8, y - .8, x + .8, y + .8, 4.4, 6.2, false); add(ring(x, y, 1.1, 1.1, 0, 16), THIN); }
callout([SP.x + 4, SP.y - 3, 0], 'SPATIAL COMPUTING', 'Spatial computing, immersive media, and spatial audio.', 'R', -30);

// ---------- level 6. WRITING: a desk with a ruled sheet, a seat, a bookshelf ----------
level(6); roundFloor(12.6, 6.4);
wallSeg(8, 10, 19, 16.5, 2.6, 2.9, false); legs(8, 10, 19, 16.5, 2.6);
fill(rect(10, 11.2, 16, 15.4, 2.9), ACCENT.writing, .9); add(rect(10, 11.2, 16, 15.4, 2.9));
for (let i = 0; i < 5; i++) { const y = 11.8 + i * .75; line([10.6, y, 2.9], [15.4, y, 2.9], {w: .6}, {col: '#fff'}); line([10.6, y + .28, 2.9], [15.4 - (i % 3) * 1.1, y + .28, 2.9], {w: .6}, {col: '#fff'}); }
add(rect(21, 12, 23.6, 14.6, 0), THIN); add(rect(21, 12, 23.6, 14.6, 1.7)); for (const [x, y] of [[21,12],[23.6,12],[23.6,14.6],[21,14.6]]) line([x, y, 0], [x, y, 1.7], THIN);
wallSeg(11, 2, 23, 4, 0, 5.6, false); for (const z of [1.3, 2.6, 3.9]) line([11, 4, z], [23, 4, z], THIN); for (let i = 0; i < 10; i++) for (const z of [1.3, 2.6, 3.9]) line([11.6 + i * 1.1, 4, z], [11.6 + i * 1.1, 4, z + 1.1 - ((i + z * 10) % 3) * .2], THIN);
callout([11, 13, 2.9], 'LITERATURE', 'Reflective and visual, using familiar images and metaphors to make academic ideas feel human.', 'L', 0);

// ---------- level 7. the top floor so far, open to the sky: photography (a view marker) ----------
level(7);
plate(ring(CX, CY, 11.4, 11.4, 0, 56).slice(0, 56).map(q => [q[0], q[1]]), false);
for (let a = 0; a < 360; a += 45) col(CX + Math.cos((a + 15) * DEG) * 10.2, CY + Math.sin((a + 15) * DEG) * 10.2, FLOOR * 1.15 + (a % 90 ? 0 : 5));   // columns left standing, waiting for the next floor
{ const x = 9.6, y = 17.4, zt = 4.4, lens = (yy, r) => { const o = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI * 2; o.push([x + Math.cos(a) * r, yy, zt + .55 + Math.sin(a) * r]); } return o; };
  for (const a of [90, 210, 330]) line([x + Math.cos(a * DEG) * 1.5, y + Math.sin(a * DEG) * 1.5, 0], [x, y, zt - .4]); line([x, y, zt - .4], [x, y, zt]);
  box(x - .9, y - .55, x + .9, y + .55, zt, zt + 1.1); box(x - .3, y - .5, x + .35, y + .2, zt + 1.1, zt + 1.4, THIN);
  add(lens(y + .55, .45)); add(lens(y + 1.3, .45)); add(lens(y + 1.3, .3), THIN); for (const d of [-.45, .45]) line([x + d, y + .55, zt + .55], [x + d, y + 1.3, zt + .55]); }                    // photography: a view marker on the terrace
callout([9.6, 17.4, 4.9], 'PHOTOGRAPHY', 'A topic explored, not assumed to be a hobby.', 'L', -60);

// ---------- above: the floors not built yet. The tower has no roof. ----------
for (const [n, a, r] of [[8, .55, 10.2], [9, .32, 9.2], [10, .16, 8.2]]) {
  level(n); const st = {w: .9, a, dash: [7, 6]};
  add(ring(CX, CY, r, r, 0, 56), st);                                   // each one a little narrower, as the floors below are
  for (const g of [15, 105, 195, 285]) { const x = CX + Math.cos(g * DEG) * (r - 1), y = CY + Math.sin(g * DEG) * (r - 1); line([x, y, n === 8 ? -FLOOR * .4 : 0], [x, y, FLOOR], {w: .7, a: a * .8, dash: [4, 6]}); }
}
level(8); line([CX, CY, -FLOOR], [CX, CY, FLOOR * 3.2], CL);

// ---------- the fiction, in the tower itself: trees rooted on its floors, and stairs that leave it and stop in the air ----------
level(7); tree(22, 8, 2.8, 9);
level(3); tree(31, 19.5, 2.2, 7);
level(0); tree(-2, 26, 2.6, 9);
level(5); flight([CX - 13.8, 11, 0], [CX - 26, 11, 8], [0, 2.2], 14);
level(6); flight([CX + 12.6, 13, 0], [CX + 23, 13, 7], [0, 2.2], 12);
level(2); flight([8, PY, 0], [8, PY + 13, 9], [2.6, 0], 14);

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
    if (!m.body || !DESCRIPTIONS) return null;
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
