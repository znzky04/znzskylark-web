# Rig 6 export tools

These scripts wrap the pinned `maoxinxin-xd/live2d-model-sdk` checkout in `local/r6/rig`.

- `export-layered-character.mjs` reads a same-canvas RGBA8 PNG layer set, writes a MOC3/model3 bundle, a neutral CPU preview, and a browser-friendly neutral mesh manifest.
- `verify-moc3.mjs` independently parses the generated MOC3 with `@doki-land/live2d-renderer` and checks drawables, IDs, UVs, indices, texture channels, and model references.
- `layer-contract.md` is the input contract for the Hui experiment.

Run from `Skylark/studio` with Node 22 and the SDK checkout dependencies installed.

```powershell
node --import tsx tools/rig6/export-layered-character.mjs --layers local/r6/layers --output local/r6/exports/hui-iki
node --import tsx tools/rig6/verify-moc3.mjs local/r6/exports/hui-iki
```

The mesh manifest is an integration aid for a custom WebGL/Canvas renderer. It carries the neutral mesh, UVs, per-part cropped PNGs, and parameter metadata. It is not a substitute for the official Cubism Core runtime and does not claim full physics, motions, expressions, or arbitrary MOC3 playback.

The local checkout is pinned by Git commit `9de354befe60978c00efcc7ce178b270197b789a` (SDK 0.2.0). It is MIT licensed. Third-party notices remain in the checkout and must travel with any redistribution.

## 小雀惠 D · 第六轮修订

网站实际载入的是同一套图层的采样数据。浏览器预览和 MOC3 实验模型共用 19 个绘制网格。预览由浏览器 WebGL 实现，模型导出工具和第三方运行库都无需随页面运行。下载整个 站点模型目录 v6/assets/hui 时保留三个配套文件的相对位置。试镜还需要 mesh.local.js。

构建时将上述固定版本的工具和对应依赖置于 local/r6/rig。使用 Node 22 或 24，并在 Python 环境提供 Pillow、NumPy 和 SciPy。使用独立目录，保留已有分层。精确复现本次绑定时，优先使用本机单独保存的 15 层 PNG 和 order.json。下例从最终无损 WebP 重新拆分，额头修复区与手工保留的原脸层可能有细微不同。

```powershell
$dest = 'local/r6/rebuild'
python tools/rig6/split-hui-d.py v6/assets/hui-af.webp "$dest/layers"
node --import ./local/r6/rig/node_modules/tsx/dist/loader.mjs tools/rig6/export-hui-d.mjs "$dest/layers" "$dest/hui"
node --import ./local/r6/rig/node_modules/tsx/dist/loader.mjs tools/rig6/verify-moc3.mjs "$dest/hui"
node --import ./local/r6/rig/node_modules/tsx/dist/loader.mjs tools/rig6/verify-hui-d.mjs "$dest/hui"
```

本次已对照中性及 22 个单轴端点。多轴插值为网页近似，尚未在官方 Cubism Core 中验证。没有 .cmo3 工程、录制动作、物理模拟、完整口腔和语音驱动。发型和五官轮廓只适用于本次登记的 835 × 1487 画稿。
