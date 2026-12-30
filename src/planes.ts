/* Turns a depth map and a label map into the flat surfaces of a room: the floor, each wall, the stairs, the counter tops.
   A flat surface has an inverse depth that changes evenly across the picture, so each one is found by fitting
   q = a*x + b*y + c to 1/depth. The fitted (a, b, c) is the surface's normal over its distance from the camera,
   which is what lets the stone be laid on it in true perspective. */

type V3 = [number, number, number];
export type Plane = { n: V3; d: number; e1: V3; e2: V3; o1: number; o2: number };
export type Kind = 'floor' | 'wall' | 'stairs' | 'counter';
export type Item = { id: number; kind: Kind; label: string; main: number };
/** map: surface id per pixel (0 none). plane: index into planes for that pixel. f: focal length in map pixels. */
export type Surfaces = { w: number; h: number; f: number; map: Uint8Array; plane: Uint8Array; planes: Plane[]; items: Item[] };

// ADE20K label ids (DeepLab numbering, 0 is background)
const STRUCT = new Set([0, 1, 2, 4, 6, 7, 12, 14, 26, 43, 47, 49, 53, 55, 92, 95]); // bare building surfaces: wall, floor, ceiling, road, column...
const FLOORISH = new Set([4, 7, 12, 14, 53, 55, 92, 95]);
// Things that can sit flat on a floor or stand on thin legs, so the depth alone cannot tell them from it. Anything else the labels
// say while the depth says "level with the floor" is taken to be floor: a sunlit patch read as a bed or a step is still the floor.
const NOT_FLOOR = new Set([3, 5, 9, 10, 13, 15, 18, 19, 20, 21, 22, 23, 27, 28, 29, 31, 37, 40, 42, 48, 58, 61, 65, 66, 67, 68, 70, 82, 93, 98, 99, 109, 110, 111, 113, 116, 120, 121, 126, 127, 128, 129, 132, 136]);
const WALLISH = new Set([1, 2, 43]);
const STAIRS = new Set([54, 60, 122]);
const VAGUE = new Set([0, 3, 5, 10, 17, 18, 35, 67, 69, 73]); // sky, tree, plant and the like: labels that spill over whatever is behind them
const COUNTER = new Set([46, 71, 74]);
const COUNTER_OK = new Set([46, 71, 74, 11, 16, 36]);

const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const off = (a: V3, n: V3): V3 => { const k = dot(a, n); return unit([a[0] - k * n[0], a[1] - k * n[1], a[2] - k * n[2]]); }; // a with its part along n removed

function boxBlur(src: Float32Array, w: number, h: number, r: number) {
  const tmp = new Float32Array(src.length);
  for (let y = 0; y < h; y++) {
    let acc = 0, n = 0;
    for (let x = -r; x < w + r; x++) {
      if (x + r < w) { acc += src[y * w + x + r]; n++; }
      if (x - r - 1 >= 0) { acc -= src[y * w + x - r - 1]; n--; }
      if (x >= 0 && x < w) tmp[y * w + x] = acc / n;
    }
  }
  for (let x = 0; x < w; x++) {
    let acc = 0, n = 0;
    for (let y = -r; y < h + r; y++) {
      if (y + r < h) { acc += tmp[(y + r) * w + x]; n++; }
      if (y - r - 1 >= 0) { acc -= tmp[(y - r - 1) * w + x]; n--; }
      if (y >= 0 && y < h) src[y * w + x] = acc / n;
    }
  }
}

/** Grows (v = 1) or shrinks (v = 0) a 0/1 mask by r pixels. */
function morph(m: Uint8Array, w: number, h: number, r: number, v: number) {
  const tmp = new Uint8Array(m.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let hit = 0;
    for (let k = Math.max(0, x - r); k <= Math.min(w - 1, x + r) && !hit; k++) if (m[y * w + k] === v) hit = 1;
    tmp[y * w + x] = hit ? v : 1 - v;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let hit = 0;
    for (let k = Math.max(0, y - r); k <= Math.min(h - 1, y + r) && !hit; k++) if (tmp[k * w + x] === v) hit = 1;
    m[y * w + x] = hit ? v : 1 - v;
  }
}

/** Least-squares fit of q = a*x + b*y + c over the given pixels. */
function fit(idx: Int32Array | number[], n: number, X: Float32Array, Y: Float32Array, q: Float32Array): V3 | null {
  let sxx = 0, sxy = 0, sx = 0, syy = 0, sy = 0, sxq = 0, syq = 0, sq = 0;
  for (let k = 0; k < n; k++) {
    const i = idx[k], x = X[i], y = Y[i], v = q[i];
    sxx += x * x; sxy += x * y; sx += x; syy += y * y; sy += y; sxq += x * v; syq += y * v; sq += v;
  }
  const det = sxx * (syy * n - sy * sy) - sxy * (sxy * n - sy * sx) + sx * (sxy * sy - syy * sx);
  if (Math.abs(det) < 1e-12) return null;
  const a = (sxq * (syy * n - sy * sy) - sxy * (syq * n - sy * sq) + sx * (syq * sy - syy * sq)) / det;
  const b = (sxx * (syq * n - sq * sy) - sxq * (sxy * n - sy * sx) + sx * (sxy * sq - syq * sx)) / det;
  const c = (sxx * (syy * sq - sy * syq) - sxy * (sxy * sq - sx * syq) + sxq * (sxy * sy - syy * sx)) / det;
  return [a, b, c];
}

/** Z: depth in metres. lab: ADE20K label per pixel. rgb: the photo as RGBA, all on the same w x h grid. */
export function analyse(Z: Float32Array, w: number, h: number, lab: Uint8Array, rgb: Uint8ClampedArray): Surfaces {
  const N = w * h, f0 = 0.85 * Math.max(w, h);
  const q = new Float32Array(N), X = new Float32Array(N), Y = new Float32Array(N);
  for (let i = 0; i < N; i++) { q[i] = 1 / Math.max(0.2, Z[i]); X[i] = ((i % w) - w / 2) / f0; Y[i] = (((i / w) | 0) - h / 2) / f0; }
  boxBlur(q, w, h, 2); boxBlur(q, w, h, 2);

  // every pixel's own guess at the surface it lies on, from the local slope of q
  const A = new Float32Array(N), B = new Float32Array(N), C = new Float32Array(N), L = new Float32Array(N);
  const free = new Uint8Array(N);
  for (let y = 4; y < h - 4; y++) for (let x = 4; x < w - 4; x++) {
    const i = y * w + x;
    const a = ((q[i + 3] - q[i - 3]) / 6) * f0, b = ((q[i + 3 * w] - q[i - 3 * w]) / 6) * f0, c = q[i] - a * X[i] - b * Y[i];
    A[i] = a; B[i] = b; C[i] = c; L[i] = Math.hypot(a, b, c) || 1e-9; free[i] = 1;
  }

  // pull out the big flat surfaces one at a time, largest first
  let seed = 7;
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const TOL = 0.04, COS = Math.cos((25 * Math.PI) / 180), COS2 = Math.cos((35 * Math.PI) / 180), MIN = 0.012 * N;
  const raw: { m: V3; n: number }[] = [];
  const pid = new Int8Array(N).fill(-1);
  const sample = new Int32Array(Math.ceil(N / 9) + w), cur = new Uint8Array(N), list = new Int32Array(N);
  for (let round = 0; round < 12; round++) {
    let ns = 0, left = 0;
    for (let y = 4; y < h - 4; y++) for (let x = 4; x < w - 4; x++) { const i = y * w + x; if (free[i]) { left++; if (y % 3 === 0 && x % 3 === 0) sample[ns++] = i; } }
    if (left < MIN || ns < 50) break;
    let best = 0, bm: V3 = [0, 0, 1];
    for (let t = 0; t < 220; t++) {
      const s = sample[(rnd() * ns) | 0], a = A[s], b = B[s], c = C[s], l = L[s] * COS;
      let n = 0;
      for (let k = 0; k < ns; k++) {
        const i = sample[k], e = a * X[i] + b * Y[i] + c - q[i];
        if ((e < 0 ? -e : e) < TOL * q[i] && A[i] * a + B[i] * b + C[i] * c > l * L[i]) n++;
      }
      if (n > best) { best = n; bm = [a, b, c]; }
    }
    if (best * 9 < MIN) break;
    let n = 0;
    for (let pass = 0; pass < 3; pass++) {
      const [a, b, c] = bm, l = Math.hypot(a, b, c) * (pass ? COS2 : COS);
      n = 0;
      for (let i = 0; i < N; i++) {
        if (!free[i]) continue;
        const e = a * X[i] + b * Y[i] + c - q[i];
        if ((e < 0 ? -e : e) < TOL * q[i] && A[i] * a + B[i] * b + C[i] * c > l * L[i]) list[n++] = i;
      }
      if (pass < 2) { const m = n > 20 ? fit(list, n, X, Y, q) : null; if (m) bm = m; }
    }
    cur.fill(0);
    for (let k = 0; k < n; k++) cur[list[k]] = 1;
    morph(cur, w, h, 2, 0); morph(cur, w, h, 2, 1);
    let kept = 0;
    for (let i = 0; i < N; i++) if (cur[i] && free[i]) { free[i] = 0; pid[i] = raw.length; kept++; }
    if (kept >= MIN) raw.push({ m: bm, n: kept });
    else for (let i = 0; i < N; i++) if (pid[i] === raw.length) pid[i] = -1;
  }

  // which way is down, and what each surface is
  const nrm = (m: V3, k: number): V3 => unit([m[0] * k, m[1] * k, m[2]]);
  const pick = (test: (n: V3) => boolean) => raw.map((p, i) => ({ p, i })).filter((x) => test(nrm(x.p.m, 1))).sort((a, b) => b.p.n - a.p.n)[0];
  const up0 = pick((n) => n[1] > 0.8), dn0 = pick((n) => n[1] < -0.8);
  const gOf = (k: number): V3 => (up0 ? nrm(up0.p.m, k) : dn0 ? (nrm(dn0.p.m, k).map((v) => -v) as V3) : [0, 1, 0]);

  // the focal length is not known; when a floor and walls are both in view, take the one that makes them meet squarely
  let kf = 1;
  if (up0 || dn0) {
    let bestCost = Infinity;
    const g1 = gOf(1), walls = raw.filter((p) => Math.abs(dot(nrm(p.m, 1), g1)) < 0.4), W = walls.reduce((s, p) => s + p.n, 0);
    if (W > 0) for (let k = 0.7; k <= 1.5; k += 0.04) {
      const g = gOf(k);
      let cost = 0.04 * W * Math.log(k) ** 2;
      for (const p of walls) cost += p.n * dot(nrm(p.m, k), g) ** 2;
      if (cost < bestCost) { bestCost = cost; kf = k; }
    }
  }
  const f = f0 * kf, g = gOf(kf);
  const P = raw.map((p) => { const m: V3 = [p.m[0] * kf, p.m[1] * kf, p.m[2]]; return { m, n: unit(m), d: 1 / Math.hypot(m[0], m[1], m[2]), size: p.n, cg: dot(unit(m), g) }; });
  if (kf !== 1) for (let i = 0; i < N; i++) { X[i] /= kf; Y[i] /= kf; } // rays for the chosen focal length; the fits below use them

  const map = new Uint8Array(N), plane = new Uint8Array(N);
  const planes: Plane[] = [], items: Item[] = [];
  const add = (kind: Kind, label: string) => { items.push({ id: items.length + 1, kind, label, main: 0 }); return items.length; };
  const mk = (n: V3, d: number, e1: V3, e2: V3, o1 = 0, o2 = 0) => planes.push({ n, d, e1, e2, o1, o2 }) - 1;
  const err = (m: V3, i: number) => Math.abs(m[0] * X[i] + m[1] * Y[i] + m[2] - q[i]) / q[i];
  const faces = (n: V3, i: number, min = 0.8) => (A[i] * kf * n[0] + B[i] * kf * n[1] + C[i] * n[2]) / Math.hypot(A[i] * kf, B[i] * kf, C[i]) > min; // the pixel's own slope agrees with the surface

  // walls, grouped by the way they face
  const wallPlanes = P.map((p, i) => ({ ...p, i })).filter((p) => Math.abs(p.cg) < 0.35).sort((a, b) => b.size - a.size);
  const groups: { n: V3; members: typeof wallPlanes; area: number }[] = [];
  const share = new Float64Array(P.length);
  for (let i = 0; i < N; i++) if (pid[i] >= 0 && (STRUCT.has(lab[i]) || !NOT_FLOOR.has(lab[i]))) share[pid[i]]++;
  for (const p of wallPlanes) {
    const gr = groups.find((x) => dot(x.n, p.n) > 0.94);
    if (gr) { gr.members.push(p); gr.area += share[p.i]; } else groups.push({ n: p.n, members: [p], area: share[p.i] });
  }
  const wallGroups = groups.filter((x) => x.area >= 0.02 * N).sort((a, b) => b.area - a.area).slice(0, 5);
  const along: V3 = wallGroups.length ? unit(cross(g, wallGroups[0].n)) : off([1, 0, 0], g); // level direction the floor tiles run along

  // floor and counter tops
  const ups = P.map((p, i) => ({ ...p, i })).filter((p) => p.cg > 0.85);
  const ref = ups.slice().sort((a, b) => b.size - a.size)[0];
  const owner = new Int16Array(P.length).fill(-1);  // surface id of each found plane
  const pidx = new Int16Array(P.length).fill(-1);   // index into planes
  const flat = (p: { n: V3; d: number }) => { const e1 = off(along, p.n); return mk(p.n, p.d, e1, cross(p.n, e1)); };
  let floorId = 0, floorD = 0;
  const floorPlanes: { m: V3; n: V3; pi: number }[] = [];
  if (ref) {
    floorD = ref.d;
    const fl = ups.filter((p) => Math.abs(p.d - ref.d) < Math.max(0.15, 0.12 * ref.d) && dot(p.n, ref.n) > 0.985); // same level and same tilt as the main floor
    if (fl.reduce((s, p) => s + share[p.i], 0) >= 0.02 * N) {
      floorId = add('floor', 'Floor');
      for (const p of fl) { owner[p.i] = floorId; pidx[p.i] = flat(p); floorPlanes.push({ m: p.m, n: p.n, pi: pidx[p.i] }); }
      items[floorId - 1].main = pidx[ref.i];
    }
  }
  for (const gr of wallGroups) {
    const nx = gr.n[0], base = nx < -0.45 ? 'Left wall' : nx > 0.45 ? 'Right wall' : 'Back wall';
    const same = items.filter((x) => x.label.startsWith(base)).length;
    const id = add('wall', same ? `${base} ${same + 1}` : base);
    for (const p of gr.members) {
      const e2 = off(g, p.n);
      owner[p.i] = id; pidx[p.i] = mk(p.n, p.d, cross(p.n, e2), e2, 0, floorId ? floorD : 0); // tiles start at the floor line
    }
    items[id - 1].main = pidx[gr.members[0].i];
  }
  let counterId = 0;
  if (ref) {
    const cnt = new Float64Array(P.length);
    for (let i = 0; i < N; i++) if (pid[i] >= 0 && COUNTER.has(lab[i])) cnt[pid[i]]++;
    for (const p of ups) {
      const rise = ref.d - p.d;
      if (owner[p.i] >= 0 || rise < 0.3 || rise > 1.4 || cnt[p.i] < 0.3 * p.size) continue;
      counterId ||= add('counter', 'Countertop');
      owner[p.i] = -2 - counterId; pidx[p.i] = flat(p);
      items[counterId - 1].main ||= pidx[p.i];
    }
  }

  for (let i = 0; i < N; i++) {
    const p = pid[i];
    if (p < 0) continue;
    const o = owner[p];
    if (o > 0 && (o === floorId ? !NOT_FLOOR.has(lab[i]) : STRUCT.has(lab[i]))) { map[i] = o; plane[i] = pidx[p]; }
    else if (o < -1 && COUNTER_OK.has(lab[i])) { map[i] = -2 - o; plane[i] = pidx[p]; }
  }

  // pixels the labels call floor or wall that the surface search left out: give them to the surface they sit closest to
  const wallOpts = wallGroups.flatMap((gr) => gr.members.map((p) => ({ m: p.m, n: p.n, pi: pidx[p.i], id: owner[p.i] })));
  for (let i = 0; i < N; i++) {
    if (map[i]) continue;
    if (floorId && FLOORISH.has(lab[i])) {
      let b = 0.15, bi = -1;
      for (const p of floorPlanes) { const e = err(p.m, i); if (e < b && faces(p.n, i)) { b = e; bi = p.pi; } }
      if (bi >= 0) { map[i] = floorId; plane[i] = bi; }
    } else if (WALLISH.has(lab[i])) {
      let b = 0.1, bo = null as (typeof wallOpts)[0] | null;
      for (const p of wallOpts) { const e = err(p.m, i); if (e < b && faces(p.n, i)) { b = e; bo = p; } }
      if (bo) { map[i] = bo.id; plane[i] = bo.pi; }
    }
  }

  // The labels come in coarse blobs: wall behind a tree is called "tree", a bright floor corner "sky". Where the depth says a
  // pixel lies on a found surface and its colour matches that surface, believe those two over the label.
  const col = items.map(() => [0, 0, 0, 0]);
  for (let i = 0; i < N; i++) if (map[i]) { const c = col[map[i] - 1]; c[0] += rgb[i * 4]; c[1] += rgb[i * 4 + 1]; c[2] += rgb[i * 4 + 2]; c[3]++; }
  const like = (id: number, i: number, tint: number, lo: number, hi: number) => {
    const c = col[id - 1], s = c[0] + c[1] + c[2] + 1, r = rgb[i * 4], gg = rgb[i * 4 + 1], b = rgb[i * 4 + 2], t = r + gg + b + 1, bright = (t * c[3]) / s;
    return bright > lo && bright < hi && Math.hypot(r / t - c[0] / s, gg / t - c[1] / s, b / t - c[2] / s) < tint;
  };
  for (let i = 0; i < N; i++) {
    if (map[i] || pid[i] < 0) continue;
    const o = owner[pid[i]];
    // (on the floor any label qualifies: the label for a chair or stool covers the bare floor between its legs)
    if (o > 0 && (o === floorId ? lab[i] !== 29 && lab[i] !== 13 : VAGUE.has(lab[i])) && col[o - 1][3] && like(o, i, 0.045, 0.55, 1.6)) { map[i] = o; plane[i] = pidx[pid[i]]; }
  }

  // Depth is smeared where a sofa or a plant stands in front of a surface, which leaves a bare band around it.
  // Let the floor and walls creep a few pixels into neighbours the labels agree are floor or wall.
  for (let pass = 0; pass < 8; pass++) {
    const grown: number[] = [];
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (map[i]) continue;
      const fl = FLOORISH.has(lab[i]), wl = WALLISH.has(lab[i]);
      for (const j of [i - 1, i + 1, i - w, i + w]) {
        const v = map[j];
        if (!v || items[v - 1].kind === 'stairs' || items[v - 1].kind === 'counter') continue;
        // by label for up to 8 pixels, or by matching colour for the last 3 pixels up to an object's real edge
        if (((v === floorId ? fl : wl) && faces(planes[plane[j]].n, i, 0.35)) || (pass < 2 && like(v, i, 0.02, 0.85, 1.2))) { grown.push(i, v, plane[j]); break; } // not onto a surface that plainly faces another way, like a counter top under a wall
      }
    }
    if (!grown.length) break;
    for (let k = 0; k < grown.length; k += 3) { map[grown[k]] = grown[k + 1]; plane[grown[k]] = grown[k + 2]; }
  }

  // surfaces known only from the labels: stairs always, and a floor, wall or counter the search above did not turn up
  const byLabel = (kind: Kind, label: string, set: Set<number>, min: number, basis: (n: V3) => [V3, V3]) => {
    let n = 0;
    for (let i = 0; i < N; i++) if (!map[i] && set.has(lab[i])) list[n++] = i;
    if (n < min * N) return;
    let m = fit(list, n, X, Y, q), bad = 0;
    if (m) { for (let k = 0; k < n; k += 7) if (err(m, list[k]) > 0.08) bad++; if (bad * 7 > n * 0.4) m = null; }
    let pi: number;
    if (m) { const nn = unit(m), [e1, e2] = basis(nn); pi = mk(nn, 1 / Math.hypot(m[0], m[1], m[2]), e1, e2); }
    else { let z = 0; for (let k = 0; k < n; k++) z += 1 / q[list[k]]; pi = mk([0, 0, 1], z / n, [1, 0, 0], [0, 1, 0]); } // not flat enough to trust: lay it facing the camera
    const id = add(kind, label);
    items[id - 1].main = pi;
    for (let k = 0; k < n; k++) { map[list[k]] = id; plane[list[k]] = pi; }
  };
  const level = (n: V3): [V3, V3] => { const e1 = off(along, n); return [e1, cross(n, e1)]; };
  if (!floorId) byLabel('floor', 'Floor', FLOORISH, 0.03, level);
  byLabel('stairs', 'Stairs', STAIRS, 0.02, (n) => { const c = cross(n, g), e1 = Math.hypot(c[0], c[1], c[2]) > 0.2 ? unit(c) : off(along, n); return [e1, cross(n, e1)]; });
  if (!counterId) byLabel('counter', 'Countertop', new Set([46, 71]), 0.015, level);
  if (!wallGroups.length) byLabel('wall', 'Wall', WALLISH, 0.04, (n) => { const e2 = off(g, n); return [cross(n, e2), e2]; });

  // tidy: fill pinholes
  for (let pass = 0; pass < 2; pass++) for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    if (map[i] || !(STRUCT.has(lab[i]) || STAIRS.has(lab[i]) || COUNTER_OK.has(lab[i]))) continue;
    const v = map[i - 1];
    if (!v) continue;
    let c = 0;
    for (const o of [-w - 1, -w, -w + 1, -1, 1, w - 1, w, w + 1]) if (map[i + o] === v) c++;
    if (c >= 6) { map[i] = v; plane[i] = plane[i - 1]; }
  }
  // tidy: drop specks, and drop patches whose colour is far from the surface's main patch (a wooden cabinet read as wall)
  const seen = new Uint8Array(N), small = Math.round(0.003 * N), area = new Float64Array(items.length + 1);
  const parts: { k: number; px: Int32Array; c: V3 }[] = [];
  for (let s = 0; s < N; s++) {
    if (!map[s] || seen[s]) continue;
    const k = map[s];
    let top = 0, at = 0, r = 0, gg = 0, b = 0;
    list[top++] = s; seen[s] = 1;
    while (at < top) {
      const p = list[at++], x = p % w;
      r += rgb[p * 4]; gg += rgb[p * 4 + 1]; b += rgb[p * 4 + 2];
      if (x > 0 && !seen[p - 1] && map[p - 1] === k) { seen[p - 1] = 1; list[top++] = p - 1; }
      if (x < w - 1 && !seen[p + 1] && map[p + 1] === k) { seen[p + 1] = 1; list[top++] = p + 1; }
      if (p >= w && !seen[p - w] && map[p - w] === k) { seen[p - w] = 1; list[top++] = p - w; }
      if (p < N - w && !seen[p + w] && map[p + w] === k) { seen[p + w] = 1; list[top++] = p + w; }
    }
    const sum = r + gg + b + 1;
    if (top < small) for (let i = 0; i < top; i++) map[list[i]] = 0;
    else parts.push({ k, px: list.slice(0, top), c: [r / sum, gg / sum, b / sum] });
  }
  for (const it of items) {
    const mine = parts.filter((p) => p.k === it.id).sort((a, b) => b.px.length - a.px.length);
    mine.forEach((p, n) => {
      const tint = Math.hypot(p.c[0] - mine[0].c[0], p.c[1] - mine[0].c[1], p.c[2] - mine[0].c[2]); // hue only, so a wall in shadow still matches itself
      if (n && tint > 0.09) for (const i of p.px) map[i] = 0; else area[it.id] += p.px.length;
    });
  }
  // the surface search skips a thin frame around the photo; carry each surface out to the edge
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (x >= 5 && x < w - 5 && y >= 5 && y < h - 5) continue;
    const j = Math.min(h - 6, Math.max(5, y)) * w + Math.min(w - 6, Math.max(5, x));
    map[y * w + x] = map[j]; plane[y * w + x] = plane[j];
  }
  const order: Kind[] = ['floor', 'wall', 'stairs', 'counter'];
  const keep = items.filter((it) => area[it.id] >= 0.012 * N).sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || area[b.id] - area[a.id]);
  const renum = new Uint8Array(items.length + 1);
  keep.forEach((it, i) => (renum[it.id] = i + 1));
  for (let i = 0; i < N; i++) map[i] = renum[map[i]];
  return { w, h, f, map, plane, planes, items: keep.map((it, i) => ({ ...it, id: i + 1 })) };
}

/** A first guess from the labels alone, for the seconds before the depth model has loaded: one floor seen from standing
    height, and the wall, stairs and counter laid facing the camera. analyse() replaces it once the room's shape is known. */
export function rough(lab: ArrayLike<number>, w: number, h: number): Surfaces {
  const N = w * h, f = 0.85 * Math.max(w, h);
  const sets: [Kind, string, Set<number>, number][] = [['floor', 'Floor', FLOORISH, 0.03], ['wall', 'Wall', WALLISH, 0.04], ['stairs', 'Stairs', STAIRS, 0.02], ['counter', 'Countertop', new Set([46, 71]), 0.015]];
  const map = new Uint8Array(N), plane = new Uint8Array(N), planes: Plane[] = [], items: Item[] = [];
  for (const [kind, label, set, min] of sets) {
    let n = 0, top = h;
    for (let i = 0; i < N; i++) if (set.has(lab[i])) n++;
    if (n < min * N) continue;
    const id = items.length + 1;
    for (let i = 0; i < N; i++) if (set.has(lab[i])) { map[i] = id; plane[i] = planes.length; }
    if (kind === 'floor') {
      for (let y = 0; y < h && top === h; y++) { let c = 0; for (let x = 0; x < w; x++) if (map[y * w + x] === id) c++; if (c > w * 0.03) top = y; }
      const nn = unit([0, 1, -(top - 0.16 * h - h / 2) / f]); // the floor runs out to a horizon a little above its far edge
      planes.push({ n: nn, d: 1.4, e1: [1, 0, 0], e2: cross(nn, [1, 0, 0]), o1: 0, o2: 0 });
    } else planes.push({ n: [0, 0, 1], d: kind === 'wall' ? 4 : 3, e1: [1, 0, 0], e2: [0, 1, 0], o1: 0, o2: 0 });
    items.push({ id, kind, label, main: planes.length - 1 });
  }
  return { w, h, f, map, plane, planes, items };
}
