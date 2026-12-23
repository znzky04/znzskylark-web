// Derive layers from the signed RGBA portrait. The registration describes
// the portrait in native pixels. No face plates, sprites or resized art enter here.
'use strict';
const { createHash } = require('node:crypto');
const { mkdir, writeFile } = require('node:fs/promises');
const { join, resolve } = require('node:path');
const assert = require('node:assert/strict');
const sharp = require('sharp');
const [source, specFile, out] = process.argv.slice(2);
if (!source || !specFile || !out) throw Error('Usage: node cut-layers.cjs <plate> <registration> <out>');
const spec = require(resolve(specFile));
const { width: w, height: h, sourceSha256, paths, eyes, crop, chin, faceWidth } = spec;
const raw = { width: w, height: h, channels: 4 };
const n = w * h;
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');

function box(image) {
  let left = w,
    right = 0,
    top = h,
    bottom = 0;
  for (let i = 0; i < n; i++)
    if (image[4 * i + 3]) {
      const x = i % w,
        y = Math.floor(i / w);
      left = Math.min(left, x - 2);
      top = Math.min(top, y - 2);
      right = Math.max(right, x + 3);
      bottom = Math.max(bottom, y + 3);
    }
  assert(right > left && bottom > top, 'Empty registered layer');
  left = Math.max(left, 0);
  top = Math.max(top, 0);
  return { left, top, width: Math.min(w, right) - left, height: Math.min(h, bottom) - top };
}

async function mask(path) {
  assert(/^[\d\s.,MLQCHVAZ-]+$/i.test(path), 'Invalid registration path');
  const bytes = Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      w +
      '" height="' +
      h +
      '"><path d="' +
      path +
      '" fill="white" fill-rule="evenodd"/></svg>',
  );
  return sharp(bytes).extractChannel(3).raw().toBuffer();
}
function union(...masks) {
  const data = Buffer.alloc(n);
  for (const m of masks) for (let i = 0; i < n; i++) data[i] = Math.max(m[i], data[i]);
  return data;
}
function expand(m, amount) {
  let result = Buffer.from(m);
  for (let p = 0; p < amount; p++) {
    const next = Buffer.from(result);
    for (let i = w; i < n - w; i++)
      if (result[i] || result[i + 1] || result[i - 1] || result[i + w] || result[i - w]) next[i] = 255;
    result = next;
  }
  return result;
}
function isolate(pixels, m) {
  const img = Buffer.alloc(4 * n);
  for (let i = 0; i < n; i++)
    if (m[i]) {
      const k = i * 4;
      img.writeUInt32LE(pixels.readUInt32LE(k), k);
      img[k + 3] = Math.round((img[k + 3] * m[i]) / 255);
    }
  return img;
}

// Extend only the hidden area, using neighbouring samples from this layer.
// Do not change exposed pixels. Indexed rows prevent wraparound at the edges.
async function overlap(image, hidden, depth, radius, samples, restoreAlpha = false) {
  const extended = Buffer.from(image),
    queue = new Int32Array(n);
  let front = 0,
    end = 0;
  for (let i = 0; i < n; i++) {
    if (hidden[i]) extended.writeUInt32LE(0, i * 4);
    else if (image[i * 4 + 3] === 255 && (!samples || samples[i])) queue[end++] = i;
  }
  assert(end > 0, 'No usable edge samples');
  const extend = (j, i) => {
    if (hidden[j] && !extended[j * 4 + 3]) {
      queue[end++] = j;
      extended.writeUInt32LE(extended.readUInt32LE(i * 4), j * 4);
    }
  };
  for (let step = 0; step < depth && front < end; step++) {
    const until = end;
    while (front < until) {
      const i = queue[front++];
      if (i % w) extend(i - 1, i);
      if (i % w < w - 1) extend(i + 1, i);
      if (i >= w) extend(i - w, i);
      if (i < n - w) extend(i + w, i);
    }
  }
  const blurred = await sharp(extended, { raw }).blur(radius).raw().toBuffer();
  for (let i = 0; i < n; i++)
    if (hidden[i]) {
      const k = 4 * i;
      if (hidden[i] < 255) extended.writeUInt32LE(image.readUInt32LE(k), k);
      else if (extended[k + 3]) for (let c = 0; c < 3; c++) extended[k + c] = blurred[k + c];
      if (restoreAlpha) extended[k + 3] = image[k + 3];
    }
  return extended;
}

async function main() {
  const { data, info } = await sharp(source).raw().toBuffer({ resolveWithObject: true });
  assert(
    info.width === w && info.height === h && info.channels === 4,
    'Expected registered portrait in RGBA',
  );
  assert.equal(sha(data), sourceSha256, 'Different source pixels. Recheck all landmarks.');
  assert(crop.x >= 0 && crop.y >= 0 && crop.x + crop.width <= w && crop.y + crop.height <= h);
  for (const side of ['L', 'R'])
    for (const key of ['upper', 'lower', 'closed']) {
      const points = eyes[side][key];
      assert(
        points.length > 1 &&
          points.every(([x, y], i) => x >= 0 && x < w && y >= 0 && y < h && (!i || x > points[i - 1][0])),
      );
    }
  const masks = {},
    samples = {};
  for (const [id, path] of Object.entries(paths)) {
    assert(/^[A-Za-z_][A-Za-z0-9_]*$/.test(id));
    masks[id] = await mask(path);
  }
  for (const [id, path] of Object.entries(spec.samples ?? {})) samples[id] = await mask(path);
  const { face, body, crown, ...features } = masks;
  assert(face && body && crown && features.mouth, 'Missing registered contours');
  const locks = Object.keys(features).filter((id) => id.startsWith('lock_'));
  for (const id of locks) delete features[id];
  const front = union(crown, face, ...locks.map((id) => masks[id]));
  const padding = Math.round(faceWidth * 0.13);
  const layers = {};
  layers.hair_back = await overlap(data, union(body, front), padding, 3.5, samples.hair_back);
  const bodyHidden = spec.guardCrown ? expand(front, 2) : front;
  const garment = isolate(data, body);
  layers.body = await overlap(garment, bodyHidden, padding, 3.5, samples.body);
  if (spec.guardCrown) {
    for (let i = 0; i < n; i++)
      if (front[i] < 255 && bodyHidden[i]) layers.body.writeUInt32LE(garment.readUInt32LE(4 * i), 4 * i);
  }
  for (let i = 0; i < n; i++) {
    const k = i * 4 + 3;
    if (!body[i]) layers.body[k] = 0;
    layers.body[k] = Math.min(layers.body[k], data[k]);
    layers.hair_back[k] = Math.min(layers.hair_back[k], data[k]);
  }
  const occlusion = expand(union(...Object.values(features)), spec.margin ?? 2);
  // The moving lashes include fine dark ink with highlights. Keep the
  // surrounding pale skin on the face, especially at the outer corners.
  const ink = (k) => {
    if (spec.roseLiner && data[k + 2] > data[k + 1] + 28) return data[k + 1];
    return Math.max(data[k + 1], data[k] - 0.14 * data[k + 2]);
  };
  for (const id of ['lash_L', 'lash_R', 'lower_R', 'lower_L']) {
    const m = features[id];
    for (let i = 0; i < n; i++)
      if (m[i]) {
        const coverage = Math.max(0, Math.min(1, (221 - ink(i * 4)) / 35));
        m[i] = Math.round(m[i] * coverage);
      }
  }
  const samplesSkin = samples.face.map((v, i) =>
    data[i * 4] > 234 && data[i * 4 + 1] > 194 && data[i * 4 + 2] > 178 ? v : 0,
  );
  if (spec.roseLiner)
    for (let i = 0; i < n; i++) if (data[4 * i + 1] < 215 || data[4 * i + 2] < 194) samplesSkin[i] = 0;
  const skin = await overlap(isolate(data, face), occlusion, w + h, 8, samplesSkin, true);
  // Under a clear forehead, fill the narrow advancing edge of the exposed
  // temple using nearby skin. Restrict it to the registered crown.
  // For a cheek resting directly on a hand, support both the fringe
  // and the moving fingers. Leave exterior pixels to the silhouette pass.
  const support = spec.coverSkin ? union(crown, ...spec.coverSkin.map((id) => masks[id])) : crown;
  let hidden = support.map((v, i) => (face[i] ? 0 : v));
  if (spec.extendTemples) {
    const ring = expand(hidden, 6);
    hidden = hidden.map((v, i) => (samples.temples[i] ? ring[i] : v));
  }
  const edge = spec.extendTemples
    ? face.map((v, i) =>
        v && skin[4 * i] > 220 && skin[4 * i + 1] > 170 && skin[4 * i + 2] > 160 ? 255 : 0,
      )
    : samplesSkin;
  layers.face = await overlap(skin, hidden, padding * 2, 4, edge);
  if (spec.extendTemples)
    for (let i = 0; i < n; i++) {
      if (face[i] && samples.temples[i]) layers.face.writeUInt32LE(skin.readUInt32LE(i * 4), i * 4);
    }
  for (let i = 0; i < n; i++)
    if (face[i] && support[i] && face[i] < 255) layers.face.writeUInt32LE(data.readUInt32LE(i * 4), i * 4);
  for (const [id, m] of Object.entries(features)) {
    const [kind, side] = id.split('_');
    const img = isolate(data, m);
    if (kind === 'eye') {
      layers[id] = await overlap(img, expand(masks['iris_' + side], 2), w + h, 3, samples[id], true);
    } else if (kind === 'iris') {
      const b = box(img);
      for (let x = b.left; x < b.left + b.width; x++)
        for (let y = b.top; y < b.top + b.height; y++) {
          const i = x + w * y;
          if (img[4 * i + 3] < 255) continue;
          for (let j = 1; j <= Math.min(y, Math.ceil(0.18 * b.height)); j++)
            img.writeUInt32LE(img.readUInt32LE(4 * i), 4 * (i - j * w));
          break;
        }
      layers[id] = img;
    } else layers[id] = img;
  }
  // The raised fingertips in Fugue sit behind the earcup and its cable.
  // Keep the cuff in the foreground of the jacket, with a little overlap
  // inside the headset so the contact holds while the head tilts.
  for (const id of spec.beneathCrown ?? []) {
    assert(locks.includes(id));
    layers[id] = isolate(data, masks[id]);
  }
  layers.hair_front = isolate(
    data,
    crown.map((v, i) => Math.round((v * (255 - face[i])) / 255)),
  );
  // The tips of Sonnet's eyeliner extend over the hair. Restore the
  // underlying hair and blend these short details out with the lower lid.
  for (const id of spec.guardCrown ?? []) {
    assert(id.startsWith('lower_') && features[id]);
    const hiddenTip = expand(features[id], 2);
    const hair = layers.hair_front;
    layers.hair_front = await overlap(hair, hiddenTip, 18, 2, undefined, true);
    for (let i = 0; i < n; i++)
      if (hiddenTip[i] && features[id][i] < 255)
        layers.hair_front.writeUInt32LE(hair.readUInt32LE(4 * i), 4 * i);
    const tip = layers[id];
    delete layers[id];
    layers[id] = tip;
  }
  for (const id of locks) if (!layers[id]) layers[id] = isolate(data, masks[id]);

  // Assign each translucent outline pixel to exactly one visible surface.
  // Compositing duplicate antialias pixels would leave a light fringe on dark pages.
  const parts = Object.values(layers);
  for (let i = 0; i < n; i++)
    if (data[4 * i + 3] < 255) {
      const k = i * 4;
      let owner = layers.hair_back,
        alpha = 0;
      for (const img of parts) {
        if (img[k + 3] && img[k + 3] >= alpha) {
          owner = img;
          alpha = img[k + 3];
        }
        img.writeUInt32LE(0, k);
      }
      if (data[k + 3]) owner.writeUInt32LE(data.readUInt32LE(k), k);
    }
  const reg = { width: w, height: h, sourceSha256, eyes, chin, faceWidth, crop, parts: {} };
  await mkdir(out, { recursive: true });
  for (const [id, pixels] of Object.entries(layers)) {
    const png = await sharp(pixels, { raw }).png().toBuffer();
    reg.parts[id] = { ...box(pixels), sha256: sha(png) };
    await writeFile(join(out, id + '.png'), png, { flag: 'wx' });
  }
  await writeFile(join(out, 'order.json'), JSON.stringify(Object.keys(layers), null, 2) + '\n', {
    flag: 'wx',
  });
  await writeFile(join(out, 'registration.json'), JSON.stringify(reg, null, 2) + '\n', { flag: 'wx' });
  console.log(Object.keys(layers).length + ' registered layers');
}
main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
