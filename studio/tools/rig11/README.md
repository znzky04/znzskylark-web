# 惠的 Q 版网页动画

`v6/sprite.js` 用 Canvas 2D 按姿态组合 16 个部件。所有颜色和轮廓都取自同一张 Q 版 A 原图 `v6/assets/hui-a.webp`（923 × 1120），在头发、衣领、裙摆下补足动作时露出的区域。保留单侧虎牙、红色耳机和麦克风的位置。手臂跟随上衣，前发、后发、侧马尾、裙摆、内衬和双腿分开运动。

## 构建与检查

从 `Skylark/studio` 执行。构建需要 Node.js 和 `sharp`，检查另外需要 `playwright` 和本机 Chrome。网页运行只依赖本地脚本及素材。

```sh
node tools/rig11/parts.cjs v6/assets/hui-parts.webp local/r11/rig/parts
node tools/rig11/review.cjs local/r11/rig/review
```

构建前校验原图 SHA-256，检查每个部件非空且图集内无重叠。第二个可选参数用来另存各个透明部件。每个部件的六个数按图集左上角、原图左上角、宽高排列，单位为像素。修改 `parts.cjs` 的 `locations` 时同步更新 `sprite.js` 的 `parts`，检查脚本会对照二者。

检查脚本用 `file://` 加载自测页，渲染九种姿态，并在 Chrome 截图上检查是否可见、有无超出画布边缘、默认姿态与原图的平均 RGB 偏差。最后连续调用 120 次绘制函数，检查运行时异常。输出的 `scale.png` 和 `scale-light.png` 用于检查 168 像素显示宽度下深浅底的边缘，`poses.png` 用于放大复查，`results.json` 记录数值。这些检查不测帧率或交互。

## 调用

```js
const hui = await window.createHuiSprite(canvas)
hui.draw({ head: 6, blinkL: 1, smile: 0.9, lookX: -0.4 })
```

画布尺寸为 420 × 480，默认身高 400，脚底在 y = 450。每次调用重绘当前姿态，未指定的参数默认为零，只有 `tail` 缺省时跟随 `hair`。左右以屏幕为准。

| 参数 | 范围 | 动作 |
| --- | --- | --- |
| `blinkL`, `blinkR` | 0 到 1 | 两眼分别闭合 |
| `lookX`, `lookY` | −1 到 1 | 向右、向下为正 |
| `mouth` | −1 到 1 | 闭嘴、原图笑脸、收圆 |
| `smile` | 0 到 1 | 闭眼时眼角上扬 |
| `head` | −12 到 12 度 | 顺时针为正 |
| `hair`, `tail`, `lift` | −1 到 1 | 发束横摆、侧马尾横摆、发梢抬起 |
| `legL`, `legR`, `skirt` | −1 到 1 | 向右摆为正 |
| `breath`, `crouch` | −1 到 1，0 到 1 | 呼吸、屈膝 |

`performance.js` 和 `companion.js` 负责动作时间、落地和交互。此工具仅处理网页小人，没有 Cubism 导出或摄像头追踪功能。
