/* Estimates how far every part of a room photo is from the camera, on the visitor's own device.
   Model: Depth Anything V2 metric indoor Small, Apache-2.0, served from /models. Runs on ONNX Runtime Web (WebAssembly). */
import * as ort from 'onnxruntime-web/wasm';
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';

ort.env.wasm.wasmPaths = { wasm: wasmUrl };
ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;

const SIDE = 518, PATCH = 14;
const MEAN = [0.485, 0.456, 0.406], STD = [0.229, 0.224, 0.225];

const MODEL = '/models/depth-anything-v2/depth.onnx', STORE = 'sbg-models-1';

/** The model file, from this device's own store when it has been here before; otherwise downloaded, reporting how far along it is. */
async function fetchModel(progress: (share: number) => void) {
  const store = 'caches' in self ? await caches.open(STORE).catch(() => null) : null;
  const kept = await store?.match(MODEL);
  if (kept) return new Uint8Array(await kept.arrayBuffer());
  const res = await fetch(MODEL);
  if (!res.ok || !res.body) throw new Error('model-download');
  const total = +(res.headers.get('content-length') ?? 0) || 35_600_000, parts: Uint8Array[] = [];
  let got = 0;
  for (const rd = res.body.getReader(); ;) {
    const { done, value } = await rd.read();
    if (done) break;
    parts.push(value); got += value.length;
    progress(Math.min(0.99, got / total));
  }
  const all = new Uint8Array(got);
  let at = 0;
  for (const p of parts) { all.set(p, at); at += p.length; }
  store?.put(MODEL, new Response(all.slice(), { headers: { 'content-type': 'application/octet-stream' } })).catch(() => {});
  return all;
}

let session: Promise<ort.InferenceSession> | null = null;
function load(progress: (share: number) => void) {
  session ??= fetchModel(progress).then((bytes) => ort.InferenceSession.create(bytes, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' }));
  session.catch(() => (session = null));
  return session;
}

/** Depth in metres and the photo itself, on a grid whose longer side is about 518 pixels. */
export async function depth(photo: HTMLCanvasElement, progress: (share: number) => void = () => {}): Promise<{ w: number; h: number; z: Float32Array; rgb: Uint8ClampedArray }> {
  const net = await load(progress);
  progress(1);
  const s = SIDE / Math.max(photo.width, photo.height);
  const w = Math.max(PATCH, Math.round((photo.width * s) / PATCH) * PATCH), h = Math.max(PATCH, Math.round((photo.height * s) / PATCH) * PATCH);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(photo, 0, 0, w, h);
  const px = g.getImageData(0, 0, w, h).data, n = w * h;
  const input = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) input[k * n + i] = (px[i * 4 + k] / 255 - MEAN[k]) / STD[k];
  const out = await net.run({ pixel_values: new ort.Tensor('float32', input, [1, 3, h, w]) });
  return { w, h, z: out.depth.data as Float32Array, rgb: px };
}
