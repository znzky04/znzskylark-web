// Compare the actual painted portrait with the neutral output in native pixels.
// Save the six expression crops, plus extreme left and right poses, for visual review.
'use strict';
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFile, writeFile } = require('node:fs/promises');
const { join } = require('node:path');
const sharp = require('sharp');
const [source, build] = process.argv.slice(2);
if (!source || !build) throw Error('Usage: node review-portrait.cjs <plate> <build>');
const read = (name) => readFile(join(build, name));
const write = (name, bytes) => writeFile(join(build, name), bytes, { flag: 'wx' });
const background = '#29121d';

function measure(a, b, w, h, { x = 0, y = 0, width = w, height = h } = {}) {
  let holes = 0,
    spill = 0,
    total = 0,
    opaque = 0,
    high = 0;
  for (let row = y; row < y + height; row++)
    for (let col = x; col < x + width; col++) {
      const k = 4 * (row * w + col);
      if (a[k + 3] > 240 && b[k + 3] < 215) holes++;
      if (a[k + 3] < 20 && b[k + 3] > 45) spill++;
      if (!a[k + 3] && !b[k + 3]) continue;
      opaque++;
      let max = Math.abs(a[k + 3] - b[k + 3]);
      for (let i = 0; i < 3; i++)
        max = Math.max(max, Math.abs(a[k + i] * a[k + 3] - b[k + i] * b[k + 3]) / 255);
      total += max;
      if (max > 25) high++;
    }
  assert(opaque > 0);
  return {
    width,
    height,
    visiblePixels: opaque,
    holes,
    spill,
    meanPeakError: total / opaque,
    over25: high,
  };
}

async function sheet(images, cols, width, height) {
  const items = [];
  for (const [i, src] of images.entries()) {
    const input = await sharp(src)
      .flatten({ background })
      .resize(width, height, { fit: 'contain', background })
      .png()
      .toBuffer();
    items.push({ input, left: (i % cols) * width, top: Math.floor(i / cols) * height });
  }
  return sharp({
    create: {
      width: width * cols,
      height: height * Math.ceil(items.length / cols),
      channels: 3,
      background,
    },
  }).composite(items);
}
async function main() {
  const reg = JSON.parse(await read('layers/registration.json'));
  const { width: w, height: h, crop } = reg;
  const raw = async (src) => {
    const result = await sharp(src).raw().toBuffer({ resolveWithObject: true });
    assert.equal(result.info.width, w);
    assert.equal(result.info.height, h);
    assert.equal(result.info.channels, 4);
    return result.data;
  };
  const a = await raw(source),
    b = await raw(await read('hui/preview-neutral.png'));
  assert.equal(createHash('sha256').update(a).digest('hex'), reg.sourceSha256);
  const info = { source: reg.sourceSha256, canvas: measure(a, b, w, h), face: measure(a, b, w, h, crop) };
  const original = await sharp(source)
    .extract({ left: crop.x, top: crop.y, width: crop.width, height: crop.height })
    .png()
    .toBuffer();
  const expressions = await Promise.all(
    ['neutral', 'closed', 'blink', 'wink', 'left', 'right'].map((name) =>
      read('hui/face-' + name + '.png'),
    ),
  );
  const bodies = await Promise.all(
    ['left', 'neutral', 'right'].map((name) => read('hui/preview-' + name + '.png')),
  );
  const side = Math.min(576, Math.max(400, crop.width));
  const faceHeight = Math.round((crop.height / crop.width) * side);
  const faces = await sheet(expressions, 3, side, faceHeight);
  const poses = await sheet(bodies, 3, 480, Math.round((480 * h) / w));
  const pair = await sheet([original, expressions[0]], 2, crop.width, crop.height);
  await write('expressions.png', await faces.png().toBuffer());
  await write('poses.jpg', await poses.jpeg({ quality: 96, chromaSubsampling: '4:4:4' }).toBuffer());
  await write('original-and-neutral.png', await pair.png().toBuffer());
  await write('portrait-check.json', JSON.stringify(info, null, 2) + '\n');
  console.log(JSON.stringify(info));
  assert.equal(info.canvas.holes, 0, 'Lost coverage at an opaque source pixel');
  assert.equal(info.canvas.spill, 0, 'Unexpected paint outside silhouette');
}
main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
