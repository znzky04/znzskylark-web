# 第五轮 · 黑胶、日光盘和小雀惠

2026 年 12 月 19 日。站主选定《夜曲》作为主方向。本轮只推进这一版和一次浅色探索。[第五轮选稿](../v5/index.html)与[可切换的历程页](../v5/history.html)都可离线浏览。第四轮《换场》停在原稿，前三轮与第四轮的入口、素材和源码均原样保留。

## 名字与封套

[第四轮原稿](round4/nocturne.jpg)的背景字与姓名、唱片争夺视线。[本轮第一稿](round5/first.jpg)试了右上角的 Fraunces 斜体，缩小后又离唱片太远，手机上的黑胶也偏小。第二次实拍时，我们放宽背景字的覆盖范围，让一部分笔画被黑胶自然挡住，减淡描边，放大左下角的姓名。封套内缩小标题与人物，给耳机和鞋尖留出余量。

![夜曲](round5/nocturne.jpg)

点击唱片封套或上拖揭开自述，点击黑胶播放。首页写在读专业和喜欢的事，把本科、实习与研究生经历留在自述第二章。自述中的第一人称句子仍是文案提案。

[浅色方案](../v5/daylight.html)用亚克力 CD 盒取代信封和天空。两张封面都围绕同一个人的兴趣，使用同一套听歌、阅读和作品交互，方便直接比较。复审时《夜曲》的金红封套、唱片和分角构图仍更有辨识度，浅色稿留作对照。

![日光盘](round5/daylight.jpg)

## 惠的三种尺度

先核对原设立绘和神情，再从金发、蓝紫眼与怕雷的反差出发。Gemini Neon Medium 提出试音室、校园夹克和唱片店等轮廓，完成两份首页的构图、样式及光盘交互，并对实拍和候选复审。Codex 组织绘图、补长卷发方案、处理透明素材、接入封套、制作选角和作品交互、检查浏览器行为并归档。

| 候选 | 小尺寸先看 | 正面再看 |
| --- | --- | --- |
| A 试音室 | 侧马尾、莓粉内层、红耳麦 | 耳麦贴近配音兴趣，暂用作夜曲封面。 |
| B 课后社团 | 蓝色半扎发、棒球外套 | 蓝色保留旧设发尾的记忆。 |
| C 唱片店 | 外翘短狼尾、红格裙 | 短发和挑眉在小画幅也容易认出。 |
| D 放学以后 | 长卷发、奶油针织 | 浅笑和挂颈耳机为表情与口型留出空间。 |

![四款神情](round5/casting.jpg)

[全身立绘](round5/standing.jpg) · [Q 版](round5/chibi.jpg) · [逐款放大](../v5/casting.html)

13 次本机 ComfyUI 输出包括五张 Q 版、四张正常比例立绘、四张特写。使用 Anima 1.0 和原设配方，30 步，CFG 5，er_sde 与 beta57。先画 Q 版，再逐款用参考图引导立绘和特写。A 的第一稿因手指与头顶边距没有采用。透明图需在深浅底分别检查，曾修正 C 的牙齿被当成背景的问题。选稿页展示 12 张去除私有元数据的 WebP。原始 PNG、未采用稿、参数、日志与审查记录留在本机。

这些是设计候选。三种尺度之间，发夹形状、左右分缝、挑染位置和服装细节仍有差异。后续选定形象后再统一角色设定。目前没有 Live2D 拆件、绑定或动作。

## 作品与音乐

四件作品保留概览、过程和结果，另在每件作品图版下放入一张可比较的附图。放大原图的操作仍在。

| 入口 | 新增内容 | 证据和边界 |
| --- | --- | --- |
| [语音驱动虚拟人](../v5/nocturne.html#work/character/2) | [表情与语音](round5/character.jpg) | 毕业论文表 5.1 和 5.2 的组均值。三组异步条件分别与传统同步组比较，不能据此推断真人感受。 |
| [Persona Storm](../v5/nocturne.html#work/storm/2) | [四种回答](round5/storm.jpg) | 脱口秀事件的五项变化量沿用游戏配置。Barbara 起点 84 是为演示规则设定的假设。 |
| [Comfy Workbench](../v5/nocturne.html#work/workbench/2) | [参数传递](round5/workbench.jpg) | 根据 Anima 标准工作流展示一条相关路径。访客切换参数只会查看节点。 |
| [论文对谈](../v5/nocturne.html#work/dialogue/2) | [双人台本](round5/dialogue.jpg) | 用毕业设计结果新写的例子，展示摘意、追问和声部标记，没有生成新录音。 |

[自述](round5/bio.jpg)与[听歌](round5/sound.jpg)会同步封面选用的惠。切换惠时页面保留原曲与播放进度。整套主题切换会重新载入页面。个人选曲仅在站主电脑上使用，分享包只含三首网页合成配乐。

## 复现与边界

沿用[仓库说明](../README.md)的 Chrome、Playwright 和 fontTools 环境。公开稿可运行以下命令。重拍会刷新第五轮定稿截图，早期构图截图单独保存。

```sh
python tools/fonts.py --v5
node tools/check5.cjs release5 --full
node tools/exhibits5.cjs
node tools/chooser5.cjs
node tools/stills5.cjs
python tools/verify.py
```

本机曲库齐备时可再运行以下命令，刷新[验收摘要](round5/checks.json)。

```sh
node tools/check5.cjs local5 --music
node tools/chooser5.cjs --local
node tools/casting5.cjs
node tools/exhibits5.cjs > local/r5/exhibits-test.txt
python tools/report5.py
python tools/verify.py
```

两套独立首页分别跑过 11 种公开版尺寸和 3 种本机版尺寸，共 560 个页面状态。外框两种曲源共 36 组预览。宽屏用快捷头像，窄屏隐藏的快捷按钮以脚本检查消息传递。另做 8 组选角弹窗操作，包含窄屏可见按钮、放大、切换、返回及播放连续性。四件附图在两套主题各 4 个尺寸中验证。触控和视口来自桌面 Chrome 模拟，播放检验关注状态和时间进度，未做实体手机和人工听感验收。

Git 标签 `study-05` 对应本轮交付。未上传远程仓库，未改变素材许可。