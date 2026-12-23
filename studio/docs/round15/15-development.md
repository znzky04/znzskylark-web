# 15 · 让惠的动作连起来

[中文主页](../../v6/nocturne.html) · [16 秒对照](comparison.mp4) · [逐格检查](../../v6/playback.html) · [检查结果](checks.json) · [服务器部署](server.md)

## 自己改文字

| 位置 | 在哪个文件里找 | 搜索 |
| --- | --- | --- |
| 首页左下的专业、学校与格言 | [nocturne.html](../../v6/nocturne.html) | `noc-edu-sub` 和 `好奇的事，动手试试。` |
| 英文首页 | [edition.js](../../v6/edition.js) | `Information and Computing Science` 和 `Stay curious. Give it a try.` |
| 揭开自述后的三章，中英文都在这里 | [site.js](../../v6/site.js) | `const chapters`，依次找「日常里的我」「求学经历」「AI 小作品」 |

保留标签和引号，只替换正文。首页第二句话先留作可替换的格言。修改后刷新本机首页，发布前按部署说明重新生成并检查 ZIP。直接修改 dist 中的文件会在下次构建时丢失。

## 初代 Larkie 的做法

只读查看旧站 `ab2cded` 中的 `src/components/pet/WebPet.tsx`。她在两层图片间切换，待机和听音乐都是透明动态 WebP，分别为 16 格 2.21 秒和 16 格 1.5 秒。外层另有小幅缓动，待机时用 3.2 秒走完半个呼吸周期。姿势变化小，眨眼、视线和呼吸可以独立发生。旧站、人物和素材均留在原处。

第十四轮的六段 WebM 已经是 30 fps。打盹时揉眼后马上坐下，听音乐时也会从一张画跳到另一张画。这一轮按 Gemini Neon Medium 提出的动作节奏重新选取相邻姿态，并在本机 ComfyUI 中用 RIFE 生成完整原画间的过渡。肢体没有拆分。每个动作都从标准站姿出发，回到同一姿势。重排了蹲下、落地与起身的时间，音符、光点和跳跃轨迹在补间完成后加入。

- 六段透明短片共 419 个输出帧，含原画、模型补间与有意停留的画面。主站按需取片，第一次播放先用同一段的帧图覆盖约 0.2 秒解码准备时间。浏览器拒播、解码停滞或不支持透明视频时，按时间从 WebP 图集中取帧。网络很慢、图集也没到时仍能显示原始关键姿态。
- 拖动按指针速度采样 25 个摆腿位置。另有拎起、眨眼回应与放下共 23 格。呼吸和音乐重拍叠加在整个画面上，脚下的阴影及点击区域保持稳定。减少动态效果时停用连续运动。
- Gemini 查阅了手机截图和动作抽帧。复核时补看了打盹最后 34 帧，起身和揉眼过渡完整。补间仍可能让交叉的腿和衣领在个别帧显得偏软。
- [并排短片](comparison.mp4)左右两边均解码自实际 WebM，短的一侧播完停在末帧。实时拖动、指针跟随和听歌时的轻晃请在首页试。逐格页左侧按旧版原画计时，右侧使用新图集。

## 如何复测

[动作统计](motion.json)按透明视频的可见区域比较相邻帧。两个前景并集内，预乘 RGBA 任意通道变化超过 30 的像素少于 1%，就记为一对近静止画面。六段合计由 121 对降至 29 对。这个指标包含光效和整体位移，不能衡量人物画得好不好，也不能代替浏览器实测。

浏览器验收使用 Chrome 桌面与触摸模拟，未测实体手机和 Safari。首段视频在画布显示期间仍可能记录解码丢帧，另用页面采样检查可见画面和交接时刻。记录空间接口使用本地测试数据，未发布到服务器。

```powershell
$env:SKYLARK_QA='local/r15/qa'
node tools/package14.cjs
node tools/check-package14.cjs
node tools/check-motion15.cjs
node tools/check-playback14.cjs
node tools/check-video14.cjs
node tools/check-pet12.cjs finalpet
node tools/check-journey14.cjs
node tools/check-journey14.cjs --public
node tools/preview15.cjs
```

已有视频即可部署，无需运行模型。要复现补间，使用含 FrameInterpolationModelLoader 的本地 ComfyUI Python 环境，将 ComfyUI 根目录加入 PYTHONPATH。另需 OpenCV、Node、Sharp、@napi-rs/canvas 和 FFmpeg。将 Comfy-Org 的 `frame_interpolation/rife_v4.26.safetensors` 放在 `local/r15`，本次文件的 SHA-256 为 `151874592c877740e5db11522f4514df569eeafb0a0fcb2696f16e9e8d317c94`。在仓库根目录运行 `python tools/motion15.py`，检查 `local/r15` 的六组 WebM、WebP 和 `touch.webp`，通过后复制这 13 个文件到 `v6/assets/megumi`。模型和测试缓存留在本机。对照脚本依赖本地 `study-14` 标签。
