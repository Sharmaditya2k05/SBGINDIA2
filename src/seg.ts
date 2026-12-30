/* Finds the floor, walls, stairs and countertops in a room photo, on the visitor's own device.
   Model: DeepLab v3 (MobileNet v2) trained on ADE20K, Apache-2.0, served from /models. */
import * as tf from '@tensorflow/tfjs-core';
import '@tensorflow/tfjs-backend-webgl';
import { loadGraphModel, type GraphModel } from '@tensorflow/tfjs-converter';

/** 1 floor, 2 wall, 3 stairs, 4 countertop; 0 is everything else. */
export type Surfaces = { w: number; h: number; map: Uint8Array; found: number[] };

const GROUP: Record<number, number> = { 4: 1, 1: 2, 54: 3, 60: 3, 122: 3, 46: 4, 71: 4 };
const MIN_SHARE = [0, 0.03, 0.04, 0.02, 0.015]; // smallest share of the photo worth offering, per surface
const SIDE = 513;

let model: Promise<GraphModel> | null = null;
function load() {
  model ??= (async () => {
    if (!(await tf.setBackend('webgl'))) throw new Error('no-webgl');
    await tf.ready();
    return loadGraphModel('/models/deeplab-ade20k/model.json');
  })();
  model.catch(() => (model = null));
  return model;
}

/** Keeps the patches worth painting: drops specks, and drops smaller patches whose colour is far from the surface's
    main patch, which is how a wooden cabinet mistaken for wall gets left alone. */
function clean(map: Uint8Array, w: number, h: number, rgb: Uint8ClampedArray) {
  const seen = new Uint8Array(map.length);
  const stack = new Int32Array(map.length);
  const min = Math.round(map.length * 0.004);
  const parts: { k: number; px: Int32Array; c: number[] }[] = [];
  for (let s = 0; s < map.length; s++) {
    if (!map[s] || seen[s]) continue;
    const k = map[s];
    let top = 0, n = 0, r = 0, g = 0, b = 0;
    stack[top++] = s; seen[s] = 1;
    while (n < top) {
      const p = stack[n++], x = p % w;
      r += rgb[p * 4]; g += rgb[p * 4 + 1]; b += rgb[p * 4 + 2];
      if (x > 0 && !seen[p - 1] && map[p - 1] === k) { seen[p - 1] = 1; stack[top++] = p - 1; }
      if (x < w - 1 && !seen[p + 1] && map[p + 1] === k) { seen[p + 1] = 1; stack[top++] = p + 1; }
      if (p >= w && !seen[p - w] && map[p - w] === k) { seen[p - w] = 1; stack[top++] = p - w; }
      if (p < map.length - w && !seen[p + w] && map[p + w] === k) { seen[p + w] = 1; stack[top++] = p + w; }
    }
    if (top < min) for (let i = 0; i < top; i++) map[stack[i]] = 0;
    else parts.push({ k, px: stack.slice(0, top), c: [r / top, g / top, b / top] });
  }
  for (let k = 1; k <= 4; k++) {
    const mine = parts.filter((p) => p.k === k).sort((a, b) => b.px.length - a.px.length);
    for (const p of mine.slice(1)) {
      const d = Math.hypot(p.c[0] - mine[0].c[0], p.c[1] - mine[0].c[1], p.c[2] - mine[0].c[2]);
      if (d > 70) for (const i of p.px) map[i] = 0;
    }
  }
}

export async function detect(photo: HTMLCanvasElement): Promise<Surfaces> {
  const net = await load();
  const s = SIDE / Math.max(photo.width, photo.height);
  const w = Math.round(photo.width * s), h = Math.round(photo.height * s);
  const small = document.createElement('canvas');
  small.width = w; small.height = h;
  const sg = small.getContext('2d', { willReadFrequently: true })!;
  sg.drawImage(photo, 0, 0, w, h);

  const out = tf.tidy(() => tf.squeeze(net.execute(tf.expandDims(tf.browser.fromPixels(small), 0)) as tf.Tensor));
  const labels = await out.data();
  out.dispose();

  const map = new Uint8Array(w * h);
  for (let i = 0; i < map.length; i++) map[i] = GROUP[labels[i]] ?? 0;
  clean(map, w, h, sg.getImageData(0, 0, w, h).data);
  const count = [0, 0, 0, 0, 0];
  for (let i = 0; i < map.length; i++) count[map[i]]++;
  const found = [1, 3, 4, 2].filter((k) => count[k] / map.length >= MIN_SHARE[k]);
  return { w, h, map, found };
}
