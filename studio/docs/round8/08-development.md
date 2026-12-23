# 第八轮 · 惠的三次试镜

2026 年 12 月 20 日。当前工作树沿用 `v6/`。可直接打开[夜曲](../../v6/nocturne.html)、[试镜间](../../v6/casting.html)、[工作台](../../v6/index.html)或[开发手记](../../v6/history.html)。上一轮单独保留在 `study-07`。

## 重画五官

上一轮从唱片贴纸沿用了整张脸。头大、下颌短、眼睛宽，接上拉长的肩颈后依旧像 Q 版。正式立绘重新确定面部比例、下颌、眼形和肩线。角色名为惠。金发蓝挑染、红耳机、深色制服和鸟形发饰提供共同的辨识点。

Gemini Neon Medium 对照过往人设稿和网页，提出三种姿态、头像切换与近景对照。Codex 用本机 ComfyUI 作画与修图，制作分层模型、交互和项目封面。Gemini 再看三张半身图、面部、封面与桌面和手机截图，倾向 B 的镜头感。A 的侧身笑和小虎牙也值得保留，C 的回眸更像抓拍。三个入口都保留，等站主挑选。近景切换后维持放大，修正了静态降级时仍提示放大的矛盾，复测宽屏与短屏的头像位置。键盘焦点提示和 GameTrace AI 的待复核状态继续保留，后者仍是虚构日志示例。

[半身对照](portraits.jpg) · [面部对照](faces.jpg) · [桌面试镜](hui.jpg) · [手机试镜](mobile.jpg)

| 稿件 | 作画记录 | 选稿时看的细节 |
| --- | --- | --- |
| A · 听见你了 | Sonata 2910052 → Lilt 372218 → Segno 112144 → Prima | 侧身，微露虎牙。局部调整额前分缝，在同一张新立绘上找回完整的银雀夹。 |
| B · 靠近一点 | Jazz 925019 → Duet 32551 | 以本轮 Rondo 作角色参考，抬手扶住耳机，直视镜头。鸟形饰物落在蝴蝶结上，保留亮色衣领。 |
| C · 回头见 | Rondo 7912502 | 侧背身，手指绕住发尾。数次强行换分缝会影响眉眼，保留更完整的原始版本，斜刘海方向与 A 不同。 |

使用 Anima Base 1.0，配合 Masterpiece v51、Context Detailer 和 Highres Aesthetic Boost，B 的基础图还使用 Anima InContext。三张基础图都是 1088 × 1344，28 步，CFG 5。局部修订以遮罩约束重绘范围，最后以深色背景检查衣领、耳机线和发梢的透明边。所有 30 张 ComfyUI 输出含中间稿与合成修订，工作流、原图、未选稿和本地对照表均按轮保留在私用目录。

## 从画稿到网页

每张透明图分别标注眼睑、瞳孔、脸缘、发束与服装。A、B、C 各为 17、20、18 层，每张 12 个参数。可[对照睁眼与闭眼](blink.jpg)。眼睛先转，头部随后，发束再慢一点。试镜间在首次选择时加载对应网格，快速切换不会让迟到的资源抢走当前画面。左右方向键、手机横滑和头像都可换稿，封套另见顶部按钮。可暂停、手动眨眼。减少动态时默认暂停，WebGL 不可用则展示对应的静态原画。无需相机。

网页以 WebGL 播放同源分层网格。另附的 MOC3 经独立读取器做中性、单轴和组合姿态校验。没有在官方 Cubism Core、VTube Studio 或真人面捕下验证。嘴部只有小幅形变，极端姿态可能看见眼角、发丝或衣领细缝。模型构建步骤见源码中的 `tools/rig8/README.md`。

## 自述和选曲

- [第三章](bio.jpg)讲与 AI 一起打磨网页小动效和人设图的过程。黑胶上十四根琴弦根据拨动位置和速度振动，邻弦稍后回应，约 1.6 秒后停止。只在可见且有运动时重绘。移动端可竖向滚动，琴弦不发声。
- [选曲页](music.jpg)保留六首原曲及顺序，播放时换一张便笺。站主同意[六句先拟稿](notes.jpg)，尚未确认个人措辞。每首在 `v6/audio.js` 里有一个 `review`，修改后重新生成字体子集。选曲从头播放，保留正常进度条。
- [作品封面](covers.jpg)用本地绘制脚本生成。03 取上一轮 Cells 样图的采样记录，种子 613988、28 步、CFG 5，追踪图版对应同一张图。04 从虚拟人毕业论文摘意举例，把计时起点、设置表情与发出播放指令拆成问答。封面下方是示意声轨，台本为展示改写方法而写。2.09 秒与 4.44 秒均为程序调用时间，不能理解为首帧或实际出声时间。
- 其余项目及六件作品共十八节内容保留。新版未引入直播软件、麦克风录入或新的网络服务。

## 本地复核

在源码根目录使用已装好依赖的 Node 和 Python 运行。测试依赖 Playwright 与本机 Chrome，打包依赖 JSZip，图像检查使用 sharp。重建字体需 FontTools 与相应的 Noto SC 字体。工作站私用录音、跳转页及生成记录不入 Git。

```powershell
python tools/fonts.py --v6
node tools/check8.cjs
node tools/check-hui8.cjs
node tools/test-music8.cjs
node tools/package8.cjs --dry-run
node tools/package8.cjs --tag=review
node tools/check-package8.cjs review
$env:SKYLARK_ROOT=(Resolve-Path 'local/r8/packages/review/extracted').Path
node tools/check8.cjs
node tools/check-hui8.cjs
node tools/test-music8.cjs
Remove-Item Env:SKYLARK_ROOT
```

打包命令需要尚未使用的目录名。源码和私用包分开保存，含选曲与联系方式的 ZIP 请勿公开分发。查看[检查摘要](checks.json)。
