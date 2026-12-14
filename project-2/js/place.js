// Project 2: Portrait in the Cyber Space.
// A person as a machine described them, drafted as a place. Everything is drawn on one canvas.
//
// The place is laid out on a ground plan (x to the right, y toward the viewer, z up) and shown
// in an isometric view. Each line is added to a list in the order the machine "drafts" it:
// solid = what it says it knows, dashed = what it guesses, nothing = what it did not read.
//
// Things to change are at the top: timing, colours, and the line styles.

const DRAW_SECONDS = 75;          // how long the drawing takes to draft itself (it runs once, then stays)
const ACCENT = {                  // one accent colour for each of the six recurring interests
  design:  '#f26a1b',             // interior / architecture / landscape / product design: the studio table
  history: '#e0a11a',             // art, design history, heritage: a frame in the gallery
  ecology: '#a9b400',             // sustainability, ecology, planning: the trees
  justice: '#6f8f2a',             // communities and how they experience change: the shared green
  spatial: '#0f8f8c',             // spatial computing, immersive media, spatial audio: the sound rings
  writing: '#0b5f6b',             // writing and visual storytelling: the page on the desk
};
const KNOWN = {w: 1.15};                          // ordinary solid line
const HEAVY = {w: 2.7};                           // walls where they meet the floor
const THIN  = {w: .7, a: .62};                    // light solid line
const GUESS = {w: 1, a: .82, dash: [7, 5]};       // dashed = guessed
const AXIS  = {w: .6, a: .2, dash: [20, 5, 2, 5]};// construction lines

// ---------- view ----------
const K = 8.4, OX = 1004, OY = 325;                  // design space is 1600 x 900
const P = (x, y, z = 0) => [OX + (x - y) * .866 * K, OY + (x + y) * .5 * K - z * K];

// ---------- the list of marks ----------
const marks = [];
function add(pts, style = KNOWN, extra = {}) {
  const p = pts.map(q => P(q[0], q[1], q[2] || 0));
  let len = 0; const cum = [0];
  for (let i = 1; i < p.length; i++) { len += Math.hypot(p[i][0] - p[i-1][0], p[i][1] - p[i-1][1]); cum.push(len); }
  marks.push({p, cum, len: Math.max(len, 1), w: style.w || 1, a: style.a ?? 1, dash: style.dash || null,
              col: extra.col || '#000', fill: extra.fill || null, fa: extra.fa ?? .78, live: extra.live || null, cost: extra.fill ? 110 : Math.max(len, 14)});
}
const line = (a, b, s, e) => add([a, b], s, e);
const closed = pts => pts.concat([pts[0]]);
const rect = (x0, y0, x1, y1, z = 0) => closed([[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]]);
function ring(cx, cy, rx, ry = rx, z = 0, n = 56, wob = 0, ph = 0) {
  const o = [];
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, k = 1 + wob * Math.sin(a * 5 + ph); o.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k, z]); }
  return o;
}
function box(x0, y0, x1, y1, z0, z1, s = KNOWN, top = s) {
  add(rect(x0, y0, x1, y1, z0), s); add(rect(x0, y0, x1, y1, z1), top);
  for (const [x, y] of [[x0,y0],[x1,y0],[x1,y1],[x0,y1]]) line([x, y, z0], [x, y, z1], THIN);
}
const fill = (pts, col, fa) => add(pts, KNOWN, {fill: col, fa});
const WALL = 4.2;
function wall(ax, ay, bx, by, gaps = []) {         // gaps: [from, to] in plan units along the wall (doorways)
  const L = Math.hypot(bx - ax, by - ay), at = d => [ax + (bx - ax) * d / L, ay + (by - ay) * d / L];
  let d = 0; const parts = [];
  for (const [g0, g1] of gaps) { parts.push([d, g0]); d = g1; }
  parts.push([d, L]);
  for (const [s, e] of parts) {
    const a = at(s), b = at(e);
    line([...a, 0], [...b, 0], HEAVY); line([...a, WALL], [...b, WALL], THIN);
    line([...a, 0], [...a, WALL], THIN); line([...b, 0], [...b, WALL], THIN);
  }
}
function tree(x, y, r, tint) {
  const canopy = ring(x, y, r, r, 0, 56, .07, x);
  if (tint) fill(canopy, ACCENT.ecology, .6);
  add(canopy); add(ring(x, y, r * .55, r * .55, 0, 36, .1, y), THIN); add(ring(x, y, .35, .35, 0, 10));
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + x; line([x + Math.cos(a) * r * .6, y + Math.sin(a) * r * .6], [x + Math.cos(a) * r * .92, y + Math.sin(a) * r * .92], THIN); }
}
const POND = {x: -27, y: 31, rx: 8, ry: 5.2};
function fishPts(i, time) {                        // a small fish circling the pond
  const a = i * 2.3 + time * (.10 + i * .025), rx = POND.rx * (.42 + i * .13), ry = POND.ry * (.42 + i * .13);
  const cx = POND.x + Math.cos(a) * rx, cy = POND.y + Math.sin(a) * ry;
  let tx = -Math.sin(a) * rx, ty = Math.cos(a) * ry; const n = Math.hypot(tx, ty); tx /= n; ty /= n;
  const q = (f, s) => [cx + tx * f - ty * s, cy + ty * f + tx * s, 0];
  return [q(-1.7, .55), q(-1.1, 0), q(-.3, .42), q(.6, .3), q(1.2, 0), q(.6, -.3), q(-.3, -.42), q(-1.1, 0), q(-1.7, -.55)];
}

// ---------- 1. construction lines ----------
for (const y of [0, 24, 40]) line([-58, y], [84, y], AXIS);
for (const x of [0, 34, 60]) line([x, -22], [x, 66], AXIS);

// ---------- 2. the house: walls ----------
wall(0, 0, 60, 0);                                 // north
wall(60, 0, 60, 40);                               // east
wall(60, 40, 34, 40);                              // south, sound room
wall(0, 40, 16, 40, [[5.5, 10.5]]);                // south, writing room, with the front door
wall(0, 0, 0, 40, [[9.5, 14.5]]);                  // west, with the garden door
wall(34, 0, 34, 24, [[5, 9]]);                     // studio | gallery and sound room
wall(34, 14, 60, 14, [[9, 14]]);                   // gallery | sound room
wall(0, 24, 16, 24, [[6, 10]]);                    // studio | writing room
add([[10.5, 40], [10.5, 45], ...ring(5.5, 40, 5, 5, 0, 12).slice(3, 7).reverse()], THIN);   // front door swing
add([[0, 9.5], [-5, 9.5], ...ring(0, 14.5, 5, 5, 0, 12).slice(6, 10).reverse()].slice(0, 5), THIN);

// ---------- 3. studio (design) ----------
fill(rect(10, 8, 25, 15, 2.4), ACCENT.design, .82);
box(10, 8, 25, 15, 2.1, 2.4);
for (const [x, y] of [[10.6,8.6],[24.4,8.6],[24.4,14.4],[10.6,14.4]]) line([x, y, 0], [x, y, 2.1], THIN);
for (let i = 0; i < 4; i++) add(rect(12 + i * 2.2, 9.2, 13.6 + i * 2.2, 10.8, 2.4), THIN);   // material samples
add(ring(21.5, 12.6, 1, 1, 2.4, 20)); add(ring(21.5, 12.6, .55, .55, 4.4, 16)); line([20.5, 12.6, 2.4], [20.95, 12.6, 4.4], THIN); line([22.5, 12.6, 2.4], [22.05, 12.6, 4.4], THIN);  // an object being made
for (const [x, y] of [[13, 17], [19, 17], [16, 5]]) box(x, y, x + 2.2, y + 2.2, 0, 1.4, THIN, KNOWN);   // stools
box(3, 1, 17, 3.4, 0, 2.6); for (let i = 1; i < 5; i++) line([3 + i * 2.8, 3.4, 0], [3 + i * 2.8, 3.4, 2.6], THIN);                // plan chest
add(rect(26, 17, 32, 22), THIN); line([26, 17], [32, 22], THIN); line([32, 17], [26, 22], THIN);                               // drawing board on the floor

// ---------- 4. gallery (history, heritage) ----------
fill([[44,0,1.2],[49,0,1.2],[49,0,3.6],[44,0,3.6]], ACCENT.history, .85);
for (const [a, b, z0, z1] of [[37.5, 42, 1.4, 3.4], [44, 49, 1.2, 3.6], [51, 57, 1.7, 3.2]]) add(closed([[a,0,z0],[b,0,z0],[b,0,z1],[a,0,z1]]));
box(45, 6, 48, 9, 0, 2.2); add(ring(46.5, 7.5, .9, .9, 2.2, 18)); add(ring(46.5, 7.5, .5, .5, 3.5, 14)); line([45.6, 7.5, 2.2], [46, 7.5, 3.5], THIN); line([47.4, 7.5, 2.2], [47, 7.5, 3.5], THIN);
for (const z of [1, 2, 3]) line([60, 2, z], [60, 12, z], THIN);                                                               // shelves

// ---------- 5. sound room (spatial computing, audio) ----------
for (let i = 0; i < 7; i++) add(ring(47, 27, 2 + i * 1.5), {w: 1}, {col: ACCENT.spatial, live: 'ring' + i});
line([46, 27], [48, 27]); line([47, 26], [47, 28]);
for (const [x, y] of [[37, 17], [57, 17], [57, 37], [37, 37]]) { box(x - .8, y - .8, x + .8, y + .8, 0, 2.6, THIN, KNOWN); line([x, y, 2.6], [47, 27, 1.6], THIN); }

// ---------- 6. writing room ----------
box(2.5, 30, 11, 34.5, 2.1, 2.4); for (const [x, y] of [[3,30.5],[10.5,30.5],[10.5,34],[3,34]]) line([x, y, 0], [x, y, 2.1], THIN);
fill(rect(4, 30.8, 7.4, 33.8, 2.4), ACCENT.writing, .85);
add(rect(4, 30.8, 7.4, 33.8, 2.4)); for (let i = 0; i < 5; i++) line([4.5, 31.3 + i * .5, 2.4], [6.9 - (i % 2) * .8, 31.3 + i * .5, 2.4], {w: .7}, {col: '#fff'});
for (const [x, y, t] of [[12, 27, .3], [13.5, 36, -.4], [8.5, 37.2, .15]]) add(closed([[x,y],[x+2.2*Math.cos(t),y+2.2*Math.sin(t)],[x+2.2*Math.cos(t)-3*Math.sin(t),y+2.2*Math.sin(t)+3*Math.cos(t)],[x-3*Math.sin(t),y+3*Math.cos(t)]]), THIN);  // loose pages
for (const z of [1, 2, 3]) line([0, 26, z], [0, 38, z], THIN);

// ---------- 7. the room that was not read: only its corners ----------
for (const [x, y, dx, dy] of [[16,24,1,1],[34,24,-1,1],[34,40,-1,-1],[16,40,1,-1]]) { line([x + dx * 2.4, y], [x, y], HEAVY); line([x, y], [x, y + dy * 2.4], HEAVY); }

// ---------- 8. garden (ecology) ----------
add(rect(-44, -3, -2.5, 43), THIN);
for (let c = 0; c < 5; c++) { const o = []; for (let x = -44; x <= -2.5; x += 1.5) o.push([x, 3 + c * 8.4 + 3.2 * Math.sin(x * .13 + c * 1.1)]); add(o, {w: .6, a: .32}); }
tree(-10, 6, 5, true); tree(-22, 3.5, 3.6, false); tree(-36, 12, 5.6, true); tree(-12, 24, 3.2, false); tree(-39, 37, 4, true);

// ---------- 9. the street (communities) ----------
line([-58, 45], [84, 45], THIN); line([-58, 50], [84, 50], THIN); line([-58, 47.5], [84, 47.5], AXIS);
add([[6.5, 40], [6.5, 45]], THIN); add([[9.5, 40], [9.5, 45]], THIN);
let hx = -50; const widths = [9, 7, 11, 8, 0, 10, 7, 9, 12, 8, 9];
for (const wd of widths) {
  if (!wd) { fill(rect(hx, 52, hx + 13, 61), ACCENT.justice, .55); add(rect(hx, 52, hx + 13, 61)); tree(hx + 6.5, 56.5, 3, false); hx += 15; continue; }
  box(hx, 52, hx + wd, 60, 0, 2.6, KNOWN, THIN); line([hx, 56, 4.4], [hx + wd, 56, 4.4], THIN);
  for (const x of [hx, hx + wd]) { line([x, 52, 2.6], [x, 56, 4.4], THIN); line([x, 60, 2.6], [x, 56, 4.4], THIN); }
  hx += wd + 2;
}
for (const [x, y] of [[-20, 46.6], [-18.6, 47.2], [3, 48.6], [22, 46.4], [23.2, 47.1], [24.4, 46.3], [44, 48.8], [45.3, 48.2]]) add(ring(x, y, .45, .45, 0, 10));   // people

// ---------- 10. guesses: topics only explored ----------
for (const [x0, y0] of [[-33, 17.5], [-21, 12]]) { add(rect(x0, y0, x0 + 9, y0 + 5), GUESS); for (let i = 1; i < 4; i++) line([x0, y0 + i * 1.25], [x0 + 9, y0 + i * 1.25], {w: .7, a: .6, dash: [3, 4]}); }   // garden beds
add(ring(POND.x, POND.y, POND.rx, POND.ry, 0, 60, .05, 1), GUESS); add(ring(POND.x, POND.y, POND.rx * .62, POND.ry * .62, 0, 40, .08, 2), {w: .7, a: .5, dash: [3, 5]});
for (let i = 0; i < 3; i++) add(fishPts(i, 0), {w: 1, a: .9}, {live: 'fish' + i});
{ const o = []; for (let i = 0; i <= 16; i++) { const u = i / 16; o.push([-17 + (POND.x + 3 + 17) * u, 33.5, 5.5 * Math.sin(Math.PI * (1 - u) * .5) * (1 - u * .15) * (u < 1 ? 1 : 0)]); } add([[-17, 33.5, 0], ...o], GUESS); }   // a rod and its line
{ const o = []; for (let i = 0; i <= 28; i++) { const a = i / 28 * Math.PI * 2 - Math.PI / 2; o.push([-19.5, 20 + Math.cos(a) * 3.6, 3.9 + Math.sin(a) * 3.6]); } add(o, GUESS); add([[-19.5, 13, 0], [-19.5, 13, 5.2], [-19.5, 27, 5.2], [-19.5, 27, 0]], GUESS); }   // a round gate
for (let i = 0; i < 7; i++) { const u = i / 6; add(ring(-3 - u * 14, 12.5 + Math.sin(u * 2.6) * 7.5, .8, .6, 0, 12), GUESS); }   // stepping stones from the garden door
box(-8.6, 34.4, -7.4, 35.6, 2.6, 3.4, GUESS); for (const [x, y] of [[-9.2, 36.2], [-6.8, 36], [-8, 33.6]]) line([-8, 35, 2.6], [x, y, 0], {w: .7, a: .6, dash: [3, 4]});   // a camera on a tripod
line([-8, 35, 3], [-24, 24, 0], {w: .7, a: .5, dash: [2, 6]}); line([-8, 35, 3], [-30, 38, 0], {w: .7, a: .5, dash: [2, 6]});

// ---------- timing: marks are drafted one after another ----------
{ let total = 0; for (const m of marks) total += m.cost; let t = 0; for (const m of marks) { m.t0 = t / total * DRAW_SECONDS; t += m.cost; m.t1 = t / total * DRAW_SECONDS; } }

// ---------- drawing ----------
const cv = document.getElementById('place'), ctx = cv.getContext('2d');
let W = 0, H = 0, dpr = 1, S = 1, TX = 0, TY = 0, cache = null, pointer = null;
function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  if (W / H > 1.15) { S = Math.max(W / 1600, H / 900); TX = (W - 1600 * S) / 2; TY = (H - 900 * S) / 2; }   // landscape: fill the window
  else { S = W / 1180; TX = W / 2 - 840 * S; TY = H / 2 - 470 * S; }                                        // upright screens: fit the place across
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
    for (const m of marks) {                       // the few things that stay alive
      if (!m.live) continue;
      if (m.live[0] === 'r') {
        const i = +m.live.slice(4), span = 10.5, r = 2 + (i * 1.5 + after * .45) % span, fade = 1 - (r - 2) / span * Math.min(1, after / 5) * .85;
        drawMark(ctx, {...m, ...project(ring(47, 27, r)), a: fade}, 1);
      } else drawMark(ctx, {...m, ...project(fishPts(+m.live.slice(4), after))}, 1);
    }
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
