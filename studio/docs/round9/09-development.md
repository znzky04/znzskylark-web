# 第九轮 · 惠回头时，首页多了一张内页

本轮沿用 `v6/`。可直接进入[首页](../../v6/nocturne.html)、[惠的试镜间](../../v6/casting.html)、[新版 B](../../v6/casting.html#b)、[学习与实习](../../v6/nocturne.html#bio/2)、[AI 小作品](../../v6/nocturne.html#bio/3)和[三处偏心](../../v6/nocturne.html#liner)。完整保留第八轮源码和旧 B 的标签为 `study-08`。早期的视觉尝试和历史截图仍可独立回看。

## 选稿与角色

站主最喜欢 C 的回眸，其次是 A 的侧身笑。试镜仍保留 A、B、C 的编号，第一次打开时选 C。A 和 C 的底图、分层模型、画布尺寸和参数都保持原样。链接带 `#a`、`#b`、`#c` 时可直接查看对应版本。唱片上的 Q 版也未变。可查看离线浏览器里[首次打开的 C](hui.jpg)和[切换到新 B 的画面](fugue.jpg)。

上一轮 B 的绘图提示明确要求左侧露额，同时排除了盖住额头的刘海。第九轮改成及眉斜刘海，让亮蓝挑染从发束内侧走过，保留银翼发夹和耳罩。视线、瞳色、眼尾的线条以 C 为准。把 C 当作画风参考时，几个版本在手里多生成了一个耳罩，另一些的指节或耳机线不自然。最终选用调整描述后独立生成的 Fugue，手掌贴住耳罩、耳麦从侧面伸向嘴角。金边制服的衣领和发饰细节与 A、C 略有不同。

本机 ComfyUI 共输出 11 张，含局部修订，工作流、遮罩、未选稿和原图另存。Fugue 的底图为 1088 × 1344，使用 Anima Base 1.0、Masterpiece v51、Context Detailer、Highres Aesthetic Boost，种子 971551，er_sde，beta57，28 步，CFG 5。对照[旧 B 和新 B](before-after.jpg)、[三张脸](faces.jpg)、[三幅半身](portraits.jpg)。

这张 B 重新拆为 19 个图层，标注眼睑、瞳孔、下颌、衣领和发束。网页用 WebGL 预览同源网格。另附的 MOC3 以独立读取器对照中性姿态、24 组单轴端点和 50 组组合姿态。嘴部只有轻微形变，极端转动下发缝、眼角仍可能有细微接缝。官方 Cubism Core、VTube Studio 和真人面捕未经验证。本轮没有加入站宠陪伴功能或记录空间。

## 自述里的两张图

| 篇章 | 画面依据 | 访问方式 |
| --- | --- | --- |
| [学习与实习](journey.jpg) | 西浦中心楼和杜克教堂组成一幅金红版画，下面写 XJTLU → Duke。中间一站以[示意画面](internship.jpg)说明百智通实习中课程字幕、笔记及视频片段的关系。 | 点建筑、日期、经历或下方三个位置。可横滑画面，也可用方向键。 |
| [AI 小作品](press.jpg) | 从第一轮《云雀来信》、第二轮《声场》和第四轮《夜曲》的归档截图回看首页主角的改变。 | 单击翻页、横拖[对照两张图](comparison.jpg)，可用键盘或下方滑杆。 |

手机上可[查看同样的四个状态](mobile.jpg)。对于旧版本的插画和琴弦动画，历史标签保留完整实现。新素材均在本地加载。

## 新增试读 · 三处偏心

Gemini Neon Medium 看过第八轮画面，提出从实习过程、历代首页和几个细小的决定入手。Codex 负责本地作画、插画、页面实现和测试。第二次看图复审后调整了滑杆文字对应的左右方向、角标明暗、断句及手机翻页时的高度。首页入口在「揭开自述」旁，自述每章末尾也留了入口。

- [回眸](liner.jpg)在画稿 C 与 A 之间切换。新 B 仍放在试镜间里供站主审核。
- [停顿](timing.jpg)以 4.44 秒为一圈。2.09 秒是设置表情的调用点，4.44 秒是发出播放指令的调用点。差值 2.35 秒来自毕设的平均程序计时，未测到访客看到或听到的时刻。
- [前奏](music.jpg)使用原曲《Cosmetic》，将本地音频解码为 8 kHz 单声道，分为 216 个等长区段，计算均方根振幅并相对最高值归一化。金线从十二点方向顺时针排列。按钮沿用原播放器，打开内页不会抢播，换歌需主动点击。页面无书签和定点试听。

[手机试读](liner-mobile.jpg)。三个片段和六首选曲的第一人称文案均供站主进一步修改。

## 本地检查与留档

依赖与前一版相同。Chrome 通过 Playwright 离线模拟不同窗口、触摸和减少动态效果，详见[本轮检查记录](checks.json)。可在源码根目录复测，测试会在本地保留截图。以下私用包命令需要本机的六首选曲、听歌入口及尚未使用的输出目录名。

```powershell
python tools/fonts.py --v6
node tools/check9.cjs --tag=review9
node tools/check-liner9.cjs liner9
node tools/check-hui9.cjs hui9
node tools/test-music8.cjs
node tools/package9.cjs --dry-run
node tools/package9.cjs --tag=review
node tools/check-package9.cjs review
$env:SKYLARK_ROOT=(Resolve-Path 'local/r9/packages/review/extracted').Path
node tools/check9.cjs --tag=review9offline
node tools/check-liner9.cjs liner9offline
node tools/check-hui9.cjs hui9offline
node tools/test-music8.cjs
Remove-Item Env:SKYLARK_ROOT
```

私用包中含音乐和联系方式，请勿公开上传、部署或转发。生成任务原图、测试临时目录、私用音频、压缩包与本地版本备份均未加入 Git。
