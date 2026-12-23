# 夜曲第十轮 · 听你说

2026-12-20 · [中文主页](../../v6/nocturne.html) · [English](../../v6/nocturne.html?lang=en) · [开发手记](../../v6/history.html) · [检查摘要](checks.json)

## 谁在唱片另一边

上一轮的唱片内页讲了站主为何选这个画面、这个停顿、这首前奏。看完这三页，读者还不一定知道周恩泽平时喜欢什么。这轮保留纸张、活页切换与唱片纹路，把内容交还给站主。

- [日常里的我](../../v6/nocturne.html#bio/1) 从一个具体动作切入。做动漫目录时只输入一个「火」，检查只记得一点片名能否找回作品。用这件事来写好奇心和对细节的在意。关于性格、动机的第一人称叙述为试写，需本人确认。
- [求学](../../v6/nocturne.html#bio/2) 只在西交利物浦大学和杜克大学间切换。原来的建筑图保留，日期和插画共用同一个选择。两个日期均可点按，也可在画面上横滑。
- [AI 小作品](../../v6/nocturne.html#bio/3) 是一页原创的双人台本。借用虚拟人项目的三条技术事实，改写为提问和回答。台词为本页示例，未使用论文原文或合成语音。下一步可查看论文转对谈的项目。
- [个人收藏](../../v6/nocturne.html#collection) 的四款游戏与四类动画题材来自本人。手柄页连到 Persona Storm，黄昏列车页连到 PANELROAM，音乐页沿用同一个播放器。保留旧地址 [liner](../../v6/nocturne.html#liner)。没有增加听感测试。六首选曲的短评仍是可改的草稿。

![双校和双人台本](chapters.jpg)
![游戏和动画收藏](collection.jpg)

## 这次怎么选 A

Gemini Neon Medium 先提议让惠身体前倾，参与插图和内页的构思，随后看了候选立绘和中英页面。人物在本机 ComfyUI 用 Anima Base 1.0 绘制。第一批露齿笑偏尖，第二批重新处理笑容和红耳机。八幅原图、工作流和各次拆层试验均留在本地。

Gemini 看好挥手的 Forte，理由是手和轮廓容易分离，也指出它和 C 都朝同一侧。最后选择了 Sonnet。双臂支在桌沿、脸靠近手，剪影和肩线都与 B、C 不同。代价是需要处理手与脸颊之间的遮挡，试动时额外检查了闭眼外眼角、耳麦和衣领。点击 [A](../../v6/casting.html#a) 看托腮近景，点击 [B](../../v6/casting.html#b) 和 [C](../../v6/casting.html#c) 比较。没有指定版本时仍先显示 C。

![新旧 A](before-after.jpg)
![八幅原始候选](auditions.jpg)
![三幅入选立绘](portraits.jpg)

网页使用本地 WebGL 网格与纹理，无 WebGL 时显示透明立绘。独立 MOC3 读取检查与浏览器试动分别执行。本轮未做官方 Cubism Core 或面捕软件验证，没有可编辑的 Cubism 工程。口形和头部角度的范围适合这组短动作。

## 可核对的项目与简历

[中文简历](../../v6/nocturne.html#resume) 和 [English CV](../../v6/nocturne.html?lang=en#resume) 使用同一组项目索引。七个标题可以直接打开项目。打印样式移除导览和翻页控件，保留联系方式与个人贡献。八项作品各有三章，其中 GameTrace 只讲一组虚构的游戏日志，实际实现与个人贡献待核实，未列入简历。

本轮选入两个项目，分别呈现个人工具与团队课程开发。

| 项目 | 采用的证据与边界 |
| --- | --- |
| [Skylark](../../v6/nocturne.html#work/skylark/1) | DeepSeek Harness 主题插件的本地验收文档和设置画面。三种阅读样式在网页内重现，覆盖独立 Web 环境的离线安装与设置，不推断发布状态。 |
| [PANELROAM](../../v6/nocturne.html#work/panelroam/1) | 双人项目的课程交付记录、中文索引修订与别名测试。说明本人参与的命名、美术方向、中文搜索和翻页测试以及 Codex 辅助实现。搜「全」匹配《猎人》的演示使用固定测试数据，不访问线上目录。 |

研究经历不写无法复核的性能数字。项目列表的日期、角色与截图需在公开前由本人审阅。访客页面和试镜间支持中英文，制作手记与仓库记录为中文。切换语言时在同一个标签页中短暂保存曲目、音量、时间、校区和例句。禁用会话存储仍可切换语言，恢复可能不可用。新访问默认静音待播。

![双语首页](editions.jpg)
![窄屏](mobile.jpg)

## 验收与回看

复测环境为 Windows、Node.js、Playwright 与本机 Chrome，准备好 sharp、JSZip 和六首仅供本地使用的音轨。命令在仓库根目录运行，测试证据写入本地忽略目录。重新打包请使用未占用的标签。可以设置 SKYLARK_ROOT 指向解压后的根目录来复测。

```powershell
node tools/check10.cjs --tag=mainZh
node tools/check10.cjs --tag=mainEn --en
node tools/check-collection10.cjs collection
node tools/check-edition10.cjs switch
node tools/check-hui10.cjs cast
node tools/check-hui10.cjs castEn --en
node tools/test-music8.cjs
node tools/package10.cjs --dry-run
node tools/package10.cjs --tag=review
node tools/check-package10.cjs review
```

检查覆盖离线加载、键盘、模拟触屏、减少动态效果、跨语言恢复、打印与音频。页面复核后修正了窄屏播放键、英文首页字距、横屏双麦与序号、浅色纸上的悬停对比度。视口模拟无法代表所有真机。

旧图与开发过程可从历史标签 study-09 恢复。当前源码为 study-10。私用压缩包包含歌曲和联系方式，只供本地解压查看。不要把它作为公开站点部署。两份 PDF、分层模型原包、原图和中间过程留在仓库跟踪范围之外。
