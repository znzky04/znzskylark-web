// Hui's original chibi plate. Paths and attachment points use native pixels.
'use strict';
const sharp = require('sharp');
const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const w = 923,
  h = 1120,
  raw = { width: w, height: h, channels: 4 },
  n = w * h;
const src = 'v6/assets/hui-a.webp';
const target = process.argv[2] || 'v6/assets/hui-parts.webp';
const dir = process.argv[3];
const hash = (x) => crypto.createHash('sha256').update(x).digest('hex');
const masks = {
  head: 'M230 68 L330 0 L690 0 L695 62 L717 109 L782 131 Q752 161 700 168 L716 221 L714 255 L703 269 L703 328 L710 358 L698 368 L690 362 Q670 388 652 393 L646 417 L635 429 Q628 444 603 435 Q590 419 615 415 L612 399 Q595 402 576 392 Q559 411 513 415 Q486 418 463 415 Q417 395 394 361 L365 327 Q308 392 238 276 Z',
  tail: 'M664 101 L704 40 L794 175 L890 196 L897 368 L752 360 L736 316 L704 312 L678 280 Z',
  frontL:
    'M364 309 C355 365 403 426 398 467 Q395 492 374 504 Q351 501 356 487 Q339 497 368 508 L355 507 Q369 520 388 512 Q391 528 412 522 Q400 518 420 505 Q452 489 395 360 L384 318 Z',
  frontR:
    'M606 337 L642 350 L641 429 Q644 472 675 498 Q680 513 642 530 L590 532 Q619 517 619 473 L616 430 Z',
  body: 'M416 299 L524 346 L530 437 L506 496 L525 531 L506 538 L528 600 L548 625 L559 643 L503 680 L460 650 L438 696 L364 700 L340 711 Q315 714 269 684 L235 700 L200 715 L157 680 L166 615 L204 611 L208 585 L235 578 L247 569 L283 535 L287 518 Q298 502 315 445 Q275 440 258 412 L289 416 Q301 410 321 414 L330 413 L390 375 Z',
  skirt:
    'M260 630 L499 609 L628 658 L613 678 L553 678 Q493 707 459 736 L437 747 L328 779 L259 773 L224 743 L239 699 Z',
  lining: 'M327 744 L408 693 L559 646 L628 662 Q613 735 559 749 L466 769 L411 777 Z',
  legL: 'M327 778 L438 748 L484 871 L480 897 L597 1120 L398 1120 L326 945 L306 795 Z',
  legR: 'M459 735 L553 680 L575 821 L577 853 L555 906 L496 896 L487 837 L493 828 L469 781 Z',
  irisL: 'M399 274 Q402 257 421 255 Q441 255 451 277 Q457 296 439 308 Q415 318 402 298 Q396 287 399 274 Z',
  irisR: 'M533 319 Q538 300 562 298 Q585 302 582 319 Q580 340 558 345 Q526 347 533 319 Z',
  lip: 'M446 349 Q471 359 508 374 L506 392 Q486 416 451 399 Q425 368 446 349 Z',
  lidL: 'M393 263 L396 245 L401 235 L416 242 L425 237 Q456 253 467 298 Q440 246 393 263 Z',
  lidR: 'M524 318 L541 297 L552 290 L574 290 L602 297 L611 326 L592 342 Q614 306 566 301 Q536 304 524 318 Z',
};
const locations = {
  backL: [0, 0, 0, 225, 444, 423],
  backR: [444, 0, 445, 251, 478, 411],
  tail: [923, 0, 654, 43, 250, 330],
  head: [0, 425, 224, 0, 557, 450],
  frontL: [558, 425, 336, 308, 112, 223],
  frontR: [672, 425, 580, 330, 109, 214],
  body: [924, 374, 142, 287, 428, 437],
  skirt: [0, 878, 223, 590, 409, 206],
  legL: [410, 878, 279, 673, 332, 447],
  legR: [744, 878, 418, 608, 179, 312],
  lining: [926, 878, 321, 636, 309, 156],
  irisL: [790, 425, 394, 250, 64, 67],
  irisR: [790, 495, 525, 291, 66, 61],
  lip: [790, 559, 428, 343, 84, 71],
  lidL: [790, 634, 387, 227, 86, 79],
  lidR: [790, 715, 518, 286, 99, 62],
};
async function mask(d) {
  const xml =
    '<svg width="' +
    w +
    '" height="' +
    h +
    '" xmlns="http://www.w3.org/2000/svg"><path fill="white" d="' +
    d +
    '"/></svg>';
  return sharp(Buffer.from(xml)).extractChannel(3).raw().toBuffer();
}
const select = (a, m) => {
  const r = Buffer.alloc(4 * n);
  for (let i = 0; i < n; i++) if (m[i]) r.writeUInt32LE(a.readUInt32LE(4 * i), 4 * i);
  return r;
};
const combine = (...images) => {
  const m = Buffer.alloc(n);
  for (const a of images) for (let i = 0; i < n; i++) if (a[i]) m[i] = 255;
  return m;
};
// Propagate adjacent material only into hidden areas. Keep the visible contours intact.
async function spread(a, m, depth, limit) {
  const r = Buffer.from(a),
    queue = new Uint32Array(n);
  let k = 0,
    end = 0;
  for (let i = 0; i < n; i++) {
    if (m[i]) r.writeUInt32LE(0, 4 * i);
    else if (r[4 * i + 3] === 255) queue[end++] = i;
  }
  function visit(i, j) {
    if (m[j] && !r[4 * j + 3] && (!limit || limit[j])) {
      r.writeUInt32LE(r.readUInt32LE(4 * i), 4 * j);
      queue[end++] = j;
    }
  }
  for (let step = 0; k < end && step < depth; step++) {
    const stop = end;
    while (k < stop) {
      const i = queue[k++];
      if (i % w) visit(i, i - 1);
      if (i % w < w - 1) visit(i, i + 1);
      if (i >= w) visit(i, i - w);
      if (i < n - w) visit(i, i + w);
    }
  }
  const blur = await sharp(r, { raw }).blur(4).raw().toBuffer();
  for (let i = 0; i < n; i++)
    if (m[i] && r[4 * i + 3]) for (let j = 0; j < 3; j++) r[4 * i + j] = blur[4 * i + j];
  return r;
}
async function main() {
  const bytes = await fs.readFile(src);
  assert.equal(hash(bytes), '6d9adecb9c14b5d65082b96e9c4156db049d3c48c931bfe86b2e6f87310e58d2');
  const a = await sharp(bytes).raw().toBuffer();
  const s = {};
  for (const [id, d] of Object.entries(masks)) s[id] = await mask(d);
  const layers = {};
  const locks = combine(s.frontL, s.frontR);
  const upper = combine(s.head, locks);
  const front = combine(upper, s.body, s.skirt, s.legL, s.legR, s.tail, s.lining);
  const backSupport = await mask(
    'M218 307 L287 306 L347 279 L370 353 Q340 525 242 574 Q293 530 249 472 L206 432 Z M498 317 L669 313 L710 347 L697 456 Q593 525 534 545 Q571 496 495 467 Z',
  );
  const back = await spread(a, front, 84, backSupport);
  // The blue underside continues behind the earcups and collar. Only the sections
  // exposed by the outer locks need an extension beyond the original pixels.
  for (let i = 0; i < n; i++) {
    const x = i % w;
    if (x > 370 && x < 496) back[4 * i + 3] = 0;
    else if (front[i] && x > 236 && x < 673 && back[4 * i + 3] === 255)
      back.writeUInt32LE(0xffe6bf80, 4 * i);
  }
  const left = Buffer.alloc(n),
    right = Buffer.alloc(n);
  for (let i = 0; i < n; i++) (i % w < 445 ? left : right)[i] = 255;
  layers.backL = select(back, left);
  layers.backR = select(back, right);
  layers.head = select(a, s.head);
  // Continue the individual gold and blue bands at their angle under the earcup.
  // Extending rows horizontally leaves a visible rectangular edge during a hop.
  layers.tail = select(a, s.tail);
  for (let i = 0; i < n; i++) {
    if (!s.tail[i] || !s.head[i]) continue;
    const x = i % w;
    const y = Math.floor(i / w);
    const bandY = y + Math.round((720 - x) * 0.96);
    const rgba = bandY < 168 ? 0xff91b9e8 : bandY < 269 ? a.readUInt32LE((bandY * w + 720) * 4) : 0;
    layers.tail.writeUInt32LE(rgba, 4 * i);
  }
  layers.body = await spread(select(a, s.body), upper, 83, s.body);
  layers.skirt = await spread(select(a, s.skirt), s.body, 49, s.skirt);
  layers.lining = select(a, s.lining);
  for (let i = 0; i < n; i++)
    if (s.lining[i] && (s.legL[i] || s.legR[i] || s.skirt[i])) {
      layers.lining.writeUInt32LE(0xff493e3d, 4 * i);
    }
  for (const key of ['frontL', 'frontR', 'irisL', 'irisR', 'lip', 'lidL', 'lidR'])
    layers[key] = select(a, s[key]);
  for (let i = 0; i < n; i++) {
    // Keep the earcup and its boom attached to the head when the forelocks sway.
    if (s.head[i]) for (const id of ['frontL', 'frontR']) layers[id][4 * i + 3] = 0;
    if (!a[4 * i + 3])
      for (const id of ['backL', 'backR', 'tail', 'body', 'skirt', 'lining']) layers[id][4 * i + 3] = 0;
  }
  for (const k of ['legL', 'legR']) {
    const leg = select(a, s[k]);
    const outline = await mask(
      k === 'legL' ? 'M291 693 L420 678 L442 752 L336 791 Z' : 'M429 669 L548 622 L555 688 L467 743 Z',
    );
    for (let i = 0; i < n; i++)
      if (outline[i] && !s[k][i]) {
        const x = i % w,
          y = Math.floor(i / w);
        const edge =
          k === 'legL'
            ? Math.min(x - 327 - (y - 777) * 0.52, 438 + (y - 748) * 0.3 - x)
            : Math.min(x - 459 - (y - 735) * 0.32, 553 + (y - 680) * 0.11 - x);
        if (edge >= 0) leg.writeUInt32LE(edge < 2 ? 0xff1f1217 : 0xffd6c8c8, 4 * i);
      }
    layers[k] = leg;
  }
  const items = [];
  if (dir) await fs.mkdir(dir, { recursive: true });
  for (const [key, [left, top, x, y, width, height]] of Object.entries(locations)) {
    for (const other of items)
      assert(
        left + width <= other.left ||
          other.left + other.width <= left ||
          top + height <= other.top ||
          other.top + other.height <= top,
        'overlapping sprite ' + key,
      );
    assert(left + width <= 1360 && top + height <= 1330, key + ' clipped by atlas');
    const cropped = sharp(layers[key], { raw }).extract({ left: x, top: y, width, height });
    const input = await cropped.png().toBuffer();
    const alpha = await sharp(input).extractChannel(3).raw().toBuffer();
    assert(alpha.includes(255), key + ' is empty');
    if (dir) await fs.writeFile(dir + '/' + key + '.png', input);
    items.push({ input, left, top, width, height });
  }
  const png = await sharp({ create: { width: 1360, height: 1330, channels: 4, background: '#00000000' } })
    .composite(items.map(({ input, left, top }) => ({ input, left, top })))
    .png()
    .toBuffer();
  const atlas = await sharp(png).webp({ lossless: true, effort: 4 }).toBuffer();
  await fs.writeFile(target, atlas);
  console.log(hash(atlas), atlas.length);
}
module.exports = { locations };
if (require.main === module)
  main().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
