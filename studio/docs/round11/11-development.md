# 第十一轮夜曲 · 惠从唱片上走下来

[首页](../../v6/nocturne.html) · [英文版](../../v6/nocturne.html?lang=en) · [制作手记](../../v6/history.html) · [试镜 B](../../v6/casting.html#b) · [检查记录](checks.json)

![夜曲首页](home.jpg)

## 三次出场

进站时，唱片封套换成第七张试稿 Lyric。点唱片封套仍揭开恩泽的自述，点黑胶仍能播放。右侧的 Q 版惠可以拖动，点她进入半身试镜 B。顶部的「惠」仍可打开原有的 C。收起站宠后，Q 版重新回到封面，点「惠」圆章能召回。

![三张比例参照](hui.jpg)

| 画面 | 使用的原画 | 之后如何核对 |
| --- | --- | --- |
| Q 版迎风 | `v6/assets/hui-a.webp` | 保留原来的头身比、白袜、格裙、轻抬的脚和虎牙。对照静止、眨眼、侧头和落地四帧。 |
| 封面 Lyric | `v6/assets/hui-lyric.webp` | 以第七幅候选的托腮姿态、眼神和笑容为准。顶部和下方有原画裁切，按封面出血处理。 |
| 试镜 B · Fugue | `v6/assets/hui-bf.webp` | 正常比例的半身表演。核对斜刘海与眉毛的距离、蓝紫瞳、耳机和扶耳罩的手。A、C 也保留。 |

三套造型来自已有的本机 ComfyUI 稿件。这一轮没有重新抽脸。Lyric 使用登记的原始 PNG 和单独标注的白底空隙，原画内部不透明像素改动数为零。Q 版在同一张图下补足被头发和裙摆遮住的部分。原始草稿仍保留在工作站。

后续做动画或视频，优先沿用相同景别的原画。先比正面与转头的金发外层、青蓝内层和斜刘海，再比银色发饰、黑金蝴蝶结、红耳机与麦杆的相对位置，最后核对深色制服和领口。发饰造型、制服细节与线条粗细在现有画稿间仍有差异，不能把 Q 版五官直接套到正常比例。一个连续镜头固定一套底稿和配件方向，暂不把 A、B、C 当作同一动作的连续帧。

## 旧站的经验

旧站有召唤、拖放、动作轮盘和收起。复看时，390 × 844 的触屏模拟里，惠会截走兴趣标签上的点击。此前的挥手也有肩肘分开转动的机械感。这次固定手臂和衣袖关系，靠重心、眼神和发尾的先后变化做表演。

查阅了 [VS Code Pets 的动作状态](https://github.com/tonybaloney/vscode-pets/blob/main/src/panel/states.ts)、[动作衔接](https://github.com/tonybaloney/vscode-pets/blob/main/src/panel/sequences.ts) 和 [Live2D Widget 的拖动](https://github.com/stevenjoezhang/live2d-widget/blob/master/src/drag.ts)。参考的是落地后回待机、追逐和保留抓取点的处理。实现、画稿、动作参数均在本项目内完成。

Gemini Neon Medium 参与最初的美术提案和第一轮四张截图评审。按评审建议，桌面站宠移到自述目录上沿，补了暖色落脚光，菜单优先往上开。手机菜单从底部展开，文章里在导航旁留位。沿用点本人进试镜的操作，给动作单独留了一个按钮。Codex 负责分层、动作、页面集成和浏览器验收。

![动作菜单](menu.jpg)

## 动作与操作

- Q 版采用 Canvas 2D 绘制十六个部件。眼睑和瞳孔分别控制，头发、马尾与裙摆的反应稍晚。手臂跟着上衣，保留原画的动作轮廓。
- 蹦跳先屈膝再起跳，落地有一次小回弹。追星时先移动视线，滑翔会摆腿，探头会眨一只眼，打盹会闭眼。动作菜单可随时换动作。
- 待机时会呼吸、眨眼和看向附近的指针。随机动作在空闲 16 至 32 秒后触发，菜单里可关掉。启用系统「减少动态效果」时暂停自动动作，手动点播显示对应姿态。
- 六首选曲用 FFmpeg 分析重音。网页读的是每 20 毫秒一格的时间位置，随播放器的实际进度驱动点头和耳罩亮光。重音是信号估计值，个别位置未必正好是鼓拍。音频由原播放器播放，曲评仍为试写稿。
- 拖动保留按下时的位置差，指针移动达到 6 像素才进入拖动。靠近按钮时自动找安全位置，换语言后沿用比例位置。方向键小步移动，Shift 加方向键大步移动，Esc 关闭动作菜单。浏览器禁用存储时，偏好只在当前页面生效。
- 试镜间使用独立 WebGL 半身网格，支持视线、呼吸、近景、眨眼和切换 A、B、C。关闭后焦点回到来源按钮，音乐不重启。浏览器不支持 WebGL 时显示静态立绘。没有增加摄像头追踪、口型同步、可编辑 Cubism 工程或新的 Lyric 半身模型。

![六种动作，来自浏览器录制](actions.jpg)

[半身试镜](studio.jpg) · [触屏页面](mobile.jpg) · [英文首页](english.jpg)

## PANELROAM

[从两张书签开始](../../v6/nocturne.html#work/panelroam/2)。课程演示中的《葬送的芙莉莲》动画与漫画分别保留收藏备注。图上的两条备注为示例。最后一章使用课程演示第 42 秒的第 13 至 18 名，可以对这六个位置按关注人数或评分重排，保留原始名次。个人介绍回到恩泽与惠、六首歌的关系，简历写实际的命名、版式与翻页测试工作。

![PANELROAM 两张书签](panelroam.jpg)

## 保存与复测

从仓库根目录执行。Node 需要能找到 Playwright、Sharp 和 JSZip，使用本机 Chrome。分析音频或录屏另需 FFmpeg。图集重建与检查见 `tools/rig11/README.md`。重新做字体子集使用 `python tools/fonts.py --v6`。六首私用曲目仅保存在本机及私用包内，公开仓库不含录音。

```sh
node tools/rig11/review.cjs local/r11/rig/recheck
node tools/check-pet11.cjs recheck
node tools/check10.cjs --tag=r11-recheck
node tools/check10.cjs --tag=r11-en-recheck --en
node tools/check-hui10.cjs r11-portrait-recheck
node tools/check-hui10.cjs r11-portrait-en-recheck --en
node tools/check-edition10.cjs r11-editions-recheck
node tools/check-collection10.cjs r11-collection-recheck
node tools/test-music8.cjs
node tools/package11.cjs --dry-run
node tools/package11.cjs --tag=recheck
node tools/check-package11.cjs recheck
```

`SKYLARK_ROOT` 可指向解包得到的根目录复测。录屏可另运行 `node tools/film11.cjs new-take`，该命令会保存一组原始截图及无声演示，占用约 0.5 GB，请使用新目录名。主站和试镜沿用第十轮脚本，输出目录由标签区分。旧站、前三套探索与历次试稿保留，上一轮本地 Git 标签为 `study-10`。
