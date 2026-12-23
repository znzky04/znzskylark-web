'use strict';
const sharp = require('sharp');
const assert = require('node:assert/strict');
const { locations } = require('./parts.cjs');
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const { resolve, join } = require('node:path');
const fs = require('node:fs/promises');
const poses = {
  neutral: {},
  left: {
    head: -12,
    hair: -1,
    tail: -1,
    lift: 1,
    skirt: 1,
    legL: -1,
    legR: 1,
    breath: 1,
    lookX: -1,
    lookY: -0.3,
    mouth: 0.65,
  },
  right: {
    head: 12,
    hair: 1,
    tail: 1,
    lift: -1,
    skirt: -1,
    legL: 1,
    legR: -1,
    breath: -1,
    lookX: 1,
    lookY: 0.8,
    mouth: -1,
  },
  blink: { blinkR: 1, blinkL: 1, mouth: -1, head: 5 },
  rest: { blinkR: 1, blinkL: 1, mouth: -1, head: -8, smile: 0.8, breath: -1, crouch: 1 },
  land: { legL: 0.8, legR: -0.5, crouch: 1, lift: -1, skirt: 0.72, head: -7, blinkR: 0.44, blinkL: 0.44 },
  wink: { head: 8, mouth: 0.05, blinkR: 1, smile: 1, lookX: -0.3, hair: 0.7 },
  hop: {
    head: -4,
    lookY: -0.6,
    legL: -1,
    legR: -1,
    skirt: -0.85,
    lift: 0.9,
    tail: 0.85,
    blinkL: 1,
    smile: 1,
  },
  music: {
    head: 5,
    lookX: 0.8,
    lookY: -0.3,
    mouth: 1,
    hair: -0.6,
    legR: 0.8,
    legL: 0.2,
    lift: 0.45,
    breath: 0.8,
  },
};
(async () => {
  const dest = process.argv[2] || 'local/r11/rig/review';
  await fs.mkdir(dest, { recursive: true });
  const source = await fs.readFile('v6/sprite.js', 'utf8');
  const coords = source.match(/const parts\s*=\s*({[\s\S]+?})/)[1];
  const manifest = JSON.parse(coords.replace(/(\w+):/g, '"$1":').replace(/,\s*}/g, '}'));
  assert.deepEqual(manifest, locations, 'Sprite atlas positions differ from runtime');
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1260, height: 1440 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(pathToFileURL(resolve('tools/rig11/preview.html')).href);
    await page.evaluate(async (poses) => {
      for (const [id, p] of Object.entries(poses)) {
        const canvas = document.createElement('canvas');
        canvas.width = 420;
        canvas.height = 480;
        canvas.id = id;
        document.body.appendChild(canvas);
        const obj = await createHuiSprite(canvas);
        obj.draw(p);
      }
    }, poses);
    await page.screenshot({ path: join(dest, 'poses.png') });
    // Reading screenshots in Node keeps file:// usable without pixel access to a tainted canvas.
    await page.evaluate(() => (document.body.style.background = 'transparent'));
    const proof = await page.screenshot({ omitBackground: true });
    const stats = { browser: browser.version(), poses: {} };
    for (const [index, key] of Object.keys(poses).entries()) {
      const left = (index % 3) * 420,
        top = Math.floor(index / 3) * 480;
      const alpha = await sharp(proof)
        .extract({ left, top, width: 420, height: 480 })
        .extractChannel(3)
        .raw()
        .toBuffer();
      let x1 = 420,
        y1 = 480,
        x2 = 0,
        y2 = 0,
        count = 0;
      for (let i = 0; i < alpha.length; i++)
        if (alpha[i] > 64) {
          const x = i % 420,
            y = Math.floor(i / 420);
          x1 = Math.min(x, x1);
          x2 = Math.max(x, x2);
          y1 = Math.min(y, y1);
          y2 = Math.max(y, y2);
          count++;
        }
      assert(count > 30000 && x1 > 0 && y1 > 0 && x2 < 419 && y2 < 479, key + ' is blank or cut off');
      stats.poses[key] = { bounds: [x1, y1, x2, y2], pixels: count };
    }
    await page.evaluate(() => (document.body.style.background = '#2a1521'));
    await page.evaluate(() => {
      document.body.style.gridTemplateColumns = 'repeat(3,168px)';
      document.querySelectorAll('canvas').forEach((c) => (c.style.width = '168px'));
    });
    await page.screenshot({ path: join(dest, 'scale.png'), clip: { x: 0, y: 0, width: 504, height: 576 } });
    await page.evaluate(() => {
      document.body.style.background = '#e7dfce';
    });
    await page.screenshot({
      path: join(dest, 'scale-light.png'),
      clip: { x: 0, y: 0, width: 504, height: 576 },
    });
    await page.evaluate(() => {
      document.body.style.background = '#28121c';
      document.querySelectorAll('canvas').forEach((c) => (c.style.width = '420px'));
      document.body.style.gridTemplateColumns = 'repeat(3,420px)';
    });
    await page.locator('#neutral').screenshot({ path: join(dest, 'neutral.png') });
    await page.evaluate(() => {
      const img = document.createElement('img');
      img.src = '../../v6/assets/hui-a.webp';
      img.style = 'position:fixed;left:45.17857px;top:50px;height:400px';
      document.querySelector('#neutral').style.visibility = 'hidden';
      document.body.appendChild(img);
      return img.decode();
    });
    await page.screenshot({
      path: join(dest, 'source.png'),
      clip: { x: 0, y: 0, width: 420, height: 480 },
    });
    const pixels = (key) =>
      sharp(join(dest, key + '.png'))
        .removeAlpha()
        .raw()
        .toBuffer();
    const [original, neutral] = await Promise.all(['source', 'neutral'].map(pixels));
    assert.equal(original.length, neutral.length);
    let sum = 0;
    for (let i = 0; i < original.length; i++) sum += Math.abs(original[i] - neutral[i]);
    stats.meanChannelError = sum / original.length;
    assert(stats.meanChannelError < 3, 'Neutral pose differs from the original');
    await page.evaluate(async () => {
      const sprite = await createHuiSprite(document.getElementById('neutral'));
      for (let i = 0; i < 120; i++) {
        const f = Math.sin((i * Math.PI) / 20);
        sprite.draw({
          head: f * 12,
          hair: f,
          tail: -f,
          legR: -f,
          legL: f,
          skirt: f,
          mouth: -f,
          blinkR: f,
          blinkL: f,
          lookX: f,
          lookY: -f,
        });
      }
    });
    stats.sweepFrames = 120;
    assert.deepEqual(errors, []);
    await fs.writeFile(join(dest, 'results.json'), JSON.stringify(stats, null, 2) + '\n');
    console.log(stats);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
