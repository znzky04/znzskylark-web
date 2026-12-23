// Install one independently verified mesh under v6/assets/hui[-b|-c].
// Only the browser namespace and provenance comment change after verification.
// Each private ZIP holds the model, source layers and checks, not the web player.
'use strict';
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFile, writeFile, mkdir } = require('node:fs/promises');
const { join } = require('node:path');
const JSZip = require('jszip');
const sharp = require('sharp');
const [id, plate, work, dest] = process.argv.slice(2);
if (!['A', 'B', 'C'].includes(id) || !plate || !work || !dest)
  throw Error('Expected A, B or C, source image, build directory and new ZIP path');
const site = 'v6/assets/hui' + (id === 'A' ? '' : '-' + id.toLowerCase());
const namespace = 'globalThis.HUI_' + (id === 'A' ? 'D' : id) + '_MESH=';
const hash = (b) => createHash('sha256').update(b).digest('hex');

async function main() {
  const archive = new JSZip();
  const add = (name, data) => archive.file(name, data, { createFolders: false });
  const model = (name) => readFile(join(work, 'hui', name));
  const layers = (name) => readFile(join(work, 'layers', name));
  const order = JSON.parse(await layers('order.json'));
  const reg = JSON.parse(await layers('registration.json'));
  const checks = JSON.parse(await model('checks.json'));
  assert.equal(checks.ok, true);
  assert.equal(checks.source, reg.sourceSha256);
  assert.equal(order.length, checks.artMeshes);
  const pixels = await sharp(plate).raw().toBuffer();
  assert.equal(hash(pixels), reg.sourceSha256);
  const fugue = id === 'B' && reg.sourceSha256 === require('./fugue-landmarks.cjs').sourceSha256;
  const sonnet = id === 'A' && reg.sourceSha256 === require('./sonnet-landmarks.cjs').sourceSha256;
  const label = { A: sonnet ? 'Sonnet' : 'Prima', B: fugue ? 'Fugue' : 'Duet', C: 'Rondo' }[id];
  const round = sonnet ? 10 : fugue ? 9 : 8;
  const portrait = await sharp(plate).png().toBuffer();
  assert.equal(hash(await sharp(portrait).raw().toBuffer()), reg.sourceSha256);
  add('portrait.png', portrait);
  const preview = await model('preview-neutral.png');
  const pose = await sharp(preview).raw().toBuffer();
  assert.equal(pose.length, pixels.length);
  let holes = 0,
    spill = 0;
  for (let i = 3; i < pose.length; i += 4) {
    if (pixels[i] > 240 && pose[i] < 215) holes++;
    if (pixels[i] < 20 && pose[i] > 45) spill++;
  }
  assert.equal(holes, 0, 'Neutral alpha gaps');
  assert.equal(spill, 0, 'Paint outside the neutral silhouette');
  checks.neutralAlpha = { sourceAbove240BecameBelow215: holes, sourceBelow20BecameAbove45: spill };
  if (fugue || sonnet) {
    // The microphone and skin move at different rates. A thin seam can
    // escape the neutral silhouette check when the portrait tilts left.
    const inner = sonnet
      ? { left: 260, top: 345, width: 456, height: 716 }
      : { left: 375, top: 200, width: 311, height: 326 };
    const minima = {};
    for (const pose of ['neutral', 'left', 'right']) {
      const alpha = await sharp(await model('preview-' + pose + '.png'))
        .extract(inner)
        .extractChannel(3)
        .raw()
        .toBuffer();
      minima[pose] = alpha.reduce((a, b) => Math.min(a, b), 255);
      assert(minima[pose] >= 240, 'Unpainted face or headset seam in ' + pose);
    }
    checks.innerAlpha = { region: inner, minima };
  }
  assert.equal(checks.singleAxisAndNeutral, 25);
  assert.equal(checks.multiAxis, 50);
  assert.equal(checks.foldedTriangles, 0);
  const mesh = (await model('mesh.local.js')).toString('utf8');
  const payload = mesh
    .slice(mesh.indexOf('globalThis.HUI_D_MESH=') + 'globalThis.HUI_D_MESH='.length)
    .trim()
    .replace(/;$/, '');
  const data = JSON.parse(payload);
  assert.equal(data.source.plate, checks.source);
  assert.deepEqual(
    data.parts.map((p) => p.id),
    order,
  );
  assert.deepEqual(data.canvas, checks.canvas);
  assert.equal(data.parameters.length, checks.parameters);
  assert.equal(data.poseSamples.length, checks.singleAxisAndNeutral);
  const browser = Buffer.from(
    '// Hui ' +
      label +
      ' (round ' +
      round +
      '). Build and verification: tools/rig8/README.md\n' +
      namespace +
      payload +
      ';\n',
  );
  assert.deepEqual(JSON.parse(browser.toString().split(namespace)[1].trim().replace(/;$/, '')), data);
  const installed = new Map([['mesh.local.js', browser]]);
  for (const name of ['model.model3.json', 'model.moc3', 'atlas.png']) {
    const data = await model(name);
    installed.set(name, data);
    add('Hui/' + name, data);
  }
  assert.equal(installed.get('model.moc3').length, checks.mocBytes);
  for (const id of order) {
    const png = await layers(id + '.png');
    assert.equal(hash(png), reg.parts[id].sha256);
    add('layers/' + id + '.png', png);
  }
  for (const name of ['registration.json', 'order.json']) add('layers/' + name, await layers(name));
  add('preview.png', preview);
  add('checks.json', JSON.stringify(checks, null, 2) + '\n');
  add(
    'README.txt',
    [
      '惠 · ' + label + ' · 夜曲半身模型',
      'Hui 文件夹中请将 model.model3.json、model.moc3 与 atlas.png 保持同级。',
      'portrait.png 为透明底稿，preview.png 为模型中性姿态。两者均按半身构图注册。',
      'layers 包含 ' +
        order.length +
        ' 张同画布 RGBA 分层。order.json 由后向前列出叠放顺序，registration.json 记录图层坐标与眼睑曲线。',
      '虹膜只在相应眼白区域显示，鼻与嘴只在面部区域显示。普通图像查看器直接叠放图层时不应用这些遮罩。',
      '网页使用同一套网格和纹理的独立预览。可在夜曲首页点击「惠」体验。',
      'MOC3 经独立读取器验证，未用官方 Cubism Core 测试。没有 CMO3 工程、摄像头追踪、物理模拟、录制动作或语音口型库。',
      '不包含第三方运行库。原画源于站主本机 ComfyUI。此文件用于本机留档和继续制作。',
    ].join('\r\n') + '\r\n',
  );
  const bytes = await archive.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
  const verify = await JSZip.loadAsync(bytes, { checkCRC32: true });
  assert.deepEqual(Object.keys(archive.files), Object.keys(verify.files));
  for (const [name, entry] of Object.entries(archive.files)) {
    const original = await entry.async('nodebuffer');
    assert(original.equals(await verify.file(name).async('nodebuffer')));
  }
  await writeFile(dest, bytes, { flag: 'wx' });
  assert(bytes.equals(await readFile(dest)));
  await mkdir(site, { recursive: true });
  for (const [name, bytes] of installed) {
    const path = join(site, name);
    await writeFile(path, bytes);
    assert(bytes.equals(await readFile(path)));
  }
  console.log(
    JSON.stringify({
      label,
      round,
      files: Object.keys(archive.files).length,
      bytes: bytes.length,
      sha256: hash(bytes),
    }),
  );
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
