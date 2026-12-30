/* Finds the floor, walls, stairs and countertops in a room photo, on the visitor's own device.
   Label model: DeepLab v3 (MobileNet v2) trained on ADE20K, Apache-2.0, served from /models. */
import * as tf from '@tensorflow/tfjs-core';
import '@tensorflow/tfjs-backend-webgl';
import { loadGraphModel, type GraphModel } from '@tensorflow/tfjs-converter';

import { analyse, rough, type Surfaces } from './planes';
export type { Surfaces, Plane, Item } from './planes';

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

/** ADE20K label of every pixel, on a grid whose longer side is 513 pixels. */
async function labels(photo: HTMLCanvasElement) {
  const net = await load();
  const s = SIDE / Math.max(photo.width, photo.height);
  const w = Math.round(photo.width * s), h = Math.round(photo.height * s);
  const small = document.createElement('canvas');
  small.width = w; small.height = h;
  small.getContext('2d', { willReadFrequently: true })!.drawImage(photo, 0, 0, w, h);
  const out = tf.tidy(() => tf.squeeze(net.execute(tf.expandDims(tf.browser.fromPixels(small), 0)) as tf.Tensor));
  const data = await out.data();
  out.dispose();
  return { w, h, data };
}

/** Finds the surfaces of the room. A quick answer from the labels alone is handed to on.rough within a few seconds;
    the full answer, which also knows how the room is shaped (depth), is returned once the depth model has loaded and run. */
export async function detect(photo: HTMLCanvasElement, on: { rough: (s: Surfaces) => void; progress: (share: number) => void }): Promise<Surfaces> {
  const lab = await labels(photo);
  on.rough(rough(lab.data, lab.w, lab.h));
  const { depth } = await import('./depth');
  const d = await depth(photo, on.progress);
  await new Promise((r) => setTimeout(r, 30)); // let the page draw before the busy stretch
  const map = new Uint8Array(d.w * d.h);
  for (let y = 0; y < d.h; y++) {
    const sy = Math.min(lab.h - 1, ((y + 0.5) * lab.h / d.h) | 0) * lab.w;
    for (let x = 0; x < d.w; x++) map[y * d.w + x] = lab.data[sy + Math.min(lab.w - 1, ((x + 0.5) * lab.w / d.w) | 0)];
  }
  return analyse(d.z, d.w, d.h, map, d.rgb);
}
