// Recover a transparent cutout from a registered white ComfyUI plate.
'use strict';
const { readFile, mkdir, writeFile } = require('node:fs/promises');
const { createHash } = require('node:crypto');
const { join } = require('node:path');
const assert = require('node:assert/strict');
const sharp = require('sharp');
const hash = (b) => createHash('sha256').update(b).digest('hex');
module.exports = async function matte({ source, dest, name, expected, holes, outsideLine }) {
  const bytes = await readFile(source);
  const original = hash(bytes);
  assert.equal(original, expected);
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  assert.equal(w, 1088);
  assert.equal(h, 1344);
  const n = w * h,
    seen = Buffer.alloc(n),
    q = new Int32Array(n),
    cut = Buffer.alloc(n);
  const white = (i) => Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);

  let end;
  const add = (i) => {
    if (!seen[i] && white(i) > 222) {
      q[end++] = i;
      seen[i] = 1;
    }
  };
  let outside = 0,
    openings = 0;
  const components = [];
  for (let i = 0; i < n; i++) {
    if (seen[i] || white(i) <= 222) continue;
    end = 0;
    add(i);
    let xMin = w,
      xMax = 0,
      yMax = 0;
    for (let t = 0; t < end; t++) {
      const a = q[t],
        x = a % w,
        y = Math.floor(a / w);
      xMin = Math.min(xMin, x);
      xMax = Math.max(xMax, x);
      yMax = Math.max(yMax, y);
      if (x > 0) add(a - 1);
      if (x < w - 1) add(a + 1);
      if (y > 0) add(a - w);
      if (y < h - 1) add(a + w);
    }
    const edge = xMin === 0 || i < w || yMax === h - 1 || xMax === w - 1;
    if (end > 8) components.push([i, i % w, Math.floor(i / w), xMin, xMax, yMax, end, edge]);
    if (!edge && !holes.has(i)) continue;
    if (edge) outside += end;
    else openings += end;
    for (let t = 0; t < end; t++) cut[q[t]] = 1;
  }
  if (!dest) {
    console.log(components.map((x) => x.join(' ')).join('\n'));
    return;
  }
  // A desk edge can be a standalone stroke between two background regions.
  if (outsideLine)
    for (let i = 0; i < n; i++) {
      if (outsideLine(i % w, Math.floor(i / w))) cut[i] = 1;
    }
  const matte = Buffer.from(data);
  let feather = 0;
  for (let i = 0; i < n; i++) {
    const k = i * 4;
    if (cut[i]) {
      matte.writeUInt32LE(0, k);
      continue;
    }
    if (!cut[i - w] && !cut[i + w] && !cut[i - 1] && !cut[i + 1]) continue;
    // Unmix the white border while preserving the original stroke on white.
    const alpha = Math.max(0.05, Math.min(1, (255 - white(i)) / 188));
    for (let c = 0; c < 3; c++)
      matte[k + c] = Math.max(0, Math.min(255, Math.round(255 + (data[k + c] - 255) / alpha)));
    matte[k + 3] = Math.round(255 * alpha);
    if (alpha < 1) feather++;
  }
  const image = sharp(matte, { raw: { width: w, height: h, channels: 4 } });
  await mkdir(dest, { recursive: true });
  const save = (name, b) => writeFile(join(dest, name), b, { flag: 'wx' });
  const webp = await image.clone().webp({ lossless: true }).toBuffer();
  const rgba = await sharp(webp).raw().toBuffer();
  let alteredInterior = 0;
  for (let i = 0; i < n; i++) {
    const k = i * 4;
    if (rgba[k + 3] === 255 && data.readUInt32LE(k) !== rgba.readUInt32LE(k)) alteredInterior++;
  }
  assert.equal(alteredInterior, 0);
  await save(name + '.webp', webp);
  await save(name + '.png', await sharp(webp).png().toBuffer());
  for (const [name, background] of [
    ['dark', '#2a101b'],
    ['light', '#e9e1d4'],
  ]) {
    await save(
      name + '.jpg',
      await sharp(webp)
        .flatten({ background })
        .jpeg({ quality: 97, chromaSubsampling: '4:4:4' })
        .toBuffer(),
    );
  }
  const checks = {
    original,
    rgba: hash(rgba),
    webp: hash(webp),
    width: w,
    height: h,
    outside,
    openings,
    feather,
    alteredInterior,
  };
  await save('matte.json', JSON.stringify(checks, null, 2) + '\n');
  console.log(checks);
};
