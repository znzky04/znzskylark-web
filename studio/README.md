# ZNZSKYLARK · 设计档案

[返回当前正式版与本地运行说明](../README.md) · [第 34 轮上线记录](docs/round34/34-development.md)

以下记录保留各轮当时的决定、临时代号和开发环境说明。早期命令、标签和发布方式只供回顾。仓库保留原型和开发记录，不提供本地生产资料。


周恩泽的个人首页设计记录。进入一个人的网站，第一眼看见什么，才会想继续认识他？

## 第三十四轮 · 一页综合简历

[中文](https://znzskylark.150-109-198-209.sslip.io/#resume) · [English](https://znzskylark.150-109-198-209.sslip.io/?lang=en#resume) · [开发与验收记录](docs/round34/34-development.md)

从教育经历和实习读到六个项目，点带箭头的标题可以继续看作品或自述。中英文共用一个入口，都可以打印成一页 A4。惠也能介绍她在桌面上的另一种形态「惠 · 唱片背面」。

## 第三十三轮 · 惠和双语简历一起上线

[正式站与验收记录](docs/round33/33-development.md) · [问答服务](docs/round29/server-api.md) · [公开仓库运行方法](../README.md#在本地打开)

从站宠菜单中的一张对话卡开始，惠逐渐有了自己的偏好，也学会分辨站主写过什么、访客想知道什么，以及哪些信息只能留在记录空间。

- [第 32 轮](docs/round32/32-development.md)整理主人与制作者、站主经历、访客身份和私稿边界。
- [第 31 轮](docs/round31/31-development.md)让惠接住上一句话，记得听完最后两秒的约定。
- [第 30 轮](docs/round30/30-development.md)试用可选的 DeepSeek 接口，检查调用限制与回退。
- [第 29 轮](docs/round29/29-development.md)区分正在播放的歌和推荐的歌，把问答做成独立服务。
- [第 28 轮](docs/round28/28-development.md)把「问问惠」放进站宠菜单，试验问答、作品跳转和回看。

## 第二十七轮 · 公开联系和留言权限（已上线）

[开发、复验与回退](docs/round27/27-development.md) · [联合构建](tools/prepare26.cjs) · [访客与站主联测](tools/check-sync21.cjs)

新版自述和简历公开邮箱、电话和微信，旧版保留原联系方式。访客只可发表和修订自己的公开留言。配对设备保留站主写作和同步。第 26 轮的作品及路由整改一并上线。

## 第二十六轮 · 投递前检查（当时仅本地）

[改动、验证和回退](docs/round26/26-development.md) · [两站联合构建](tools/prepare26.cjs) · [浏览器验收](tools/check26.cjs)

本轮从新版和 V2 当前源码生成独立静态目录。当时正式域名仍是上一轮，旧资源含个人联系方式。不要把新版叠加到旧目录或直接发布两个工程根目录。

## 第二十五轮 · EZ 黑胶落针

唱针落下，金红色声波穿过 EZ，黑胶随幕布打开滑进首页封套。[查看开屏设计、播放规则和本地验证记录](docs/round25/25-development.md)

## 第二十四轮夜曲 · 移除预置文章

新旧站的[记录空间](https://znzskylark.150-109-198-209.sslip.io/#notes)已移除三篇预置文章，惠的介绍也缩短为一句。[查看调整记录](docs/round24/24-development.md)

## 第二十三轮夜曲 · 文章置顶

[记录空间](https://znzskylark.150-109-198-209.sslip.io/#notes)的每个板块都支持多篇置顶。最近置顶的先显示。「我眼中的我」保留单独的阅读入口。[查看本轮实现与验证记录](docs/round23/23-development.md)

## 第二十二轮夜曲 · 站主管理

站主在[写作台](https://znzskylark.150-109-198-209.sslip.io/#notes/author)完成设备配对后，可以从文章右上角删除公开记录。新旧站同步生效，保留图文私稿。[查看本轮权限设计与验证记录](docs/round22/22-development.md)

## 第二十一轮夜曲 · 记录空间与写作台

[正式首页](https://znzskylark.150-109-198-209.sslip.io/) · [记录空间](https://znzskylark.150-109-198-209.sslip.io/#notes) · [写作台](https://znzskylark.150-109-198-209.sslip.io/#notes/author) · [旧站](https://znzskylark.150-109-198-209.sslip.io/?legacy=1) · [设计、同步与验证记录](docs/round21/21-development.md)

从唱片封套翻到 B 面，能读到手记，也能拿起笔写一篇。新旧站使用同一个域名。用原来写稿的浏览器打开，就能接着写本机草稿。跨设备使用前，请先在写作台配对。

![夜曲写作页，示例文字](docs/round21/editor.jpg)

## 回看第十六轮夜曲

[中文主页](v6/nocturne.html) · [English](v6/nocturne.html?lang=en) · [四段动作原速对照](docs/round16/comparison.mp4) · [改文案和制作记录](docs/round16/16-development.md) · [部署演练](docs/round16/server.md)

点惠旁边的三个点，依次试试踩节拍、加油、小惊喜和打个盹。这一轮完成了切换演练，实际发布记录见第二十一轮。

## 回看第十五轮夜曲

[中文主页](v6/nocturne.html) · [English](v6/nocturne.html?lang=en) · [两版动作对照](docs/round15/comparison.mp4) · [逐格看动作](v6/playback.html) · [怎么改自述](docs/round15/15-development.md) · [部署说明](docs/round15/server.md)

惠的待机沿用了初代拉琪的呼吸和轻微跟随思路。点她身旁的三个点，试试打盹和踩节拍，再把她向一边拖动、突然反向。公开站点使用 `dist/Nocturne-15-Public.zip`，版本记录可从 `study-15` 回看。

![第十五轮首页](docs/round15/home.jpg)

## 回看第十四轮夜曲

[中文主页](v6/nocturne.html) · [English](v6/nocturne.html?lang=en) · [Megumi 动作对照](docs/round14/comparison.mp4) · [开发记录](docs/round14/14-development.md) · [检查结果](docs/round14/checks.json) · [部署说明](docs/round14/server.md)

点惠旁边的三个点可以看她打招呼、蹦跳或小睡。播放中可以直接拖走她，停手时她会慢慢收腿。封套边的双箭头切换立绘和 Q 版。公开站点从 `node tools/package14.cjs` 生成，只发布 `dist/nocturne-public/` 的内容。

![夜曲首页](docs/round14/home.jpg)

## 回看第十三轮夜曲

[中文主页](v6/nocturne.html) · [English](v6/nocturne.html?lang=en) · [动作对照](v6/playback.html) · [制作与复测](docs/round13/13-development.md) · [检查记录](docs/round13/checks.json)

封面旁的双箭头小圆钮可在立绘和 Q 版之间切换。试着把惠往左拖，再突然换向或停住。点她旁边的三个点，可以看她挥手和蹦跳。试映页保留了上一轮的动作，支持同时起拍和半速回看。

![两轮动作对照](docs/round13/comparison.gif)

## 回看第十二轮夜曲

[制作说明](docs/round12/12-development.md) · [复测记录](docs/round12/checks.json) · [原画](docs/round12/frames.jpg)

第十二轮把站宠从分层动作换成逐帧原画，并接回记录空间。公开仓库不含本机的文章副本和音频。可通过标签 `study-12` 查看当时的源码。

## 回看第十一轮夜曲

[中文主页](v6/nocturne.html) · [English](v6/nocturne.html?lang=en) · [试镜 B](v6/casting.html#b) · [PANELROAM](v6/nocturne.html#work/panelroam/2) · [开发手记](v6/history.html) · [制作与复测](docs/round11/11-development.md) · [检查记录](docs/round11/checks.json)

唱片上的第七幅候选 Lyric 留在封套里，Q 版惠在旁边听歌。点惠进入半身试镜，点脚边的三个点选动作。鼠标或手指可以拖动她，键盘聚焦后用方向键移动。换语言会记住她的位置和收起状态。

![夜曲与惠](docs/round11/home.jpg)

[六种动作](docs/round11/actions.jpg) · [角色对照](docs/round11/hui.jpg) · [手机画面](docs/round11/mobile.jpg) · [动画和漫画的两张书签](docs/round11/panelroam.jpg) · [Q 版拆层说明](tools/rig11/README.md)

## 回看第十轮夜曲

源码和前一版唱片可从标签 `study-10` 恢复。

[中文主页](v6/nocturne.html) · [English](v6/nocturne.html?lang=en) · [个人收藏](v6/nocturne.html#collection) · [简历](v6/nocturne.html#resume) · [惠的新动作](v6/casting.html#a) · [开发手记](v6/history.html) · [制作与复测](docs/round10/10-development.md) · [检查记录](docs/round10/checks.json)

第一章介绍平时的爱好，第二章在西浦和杜克之间切换，第三章把三句话分别改成两个人的对白。个人收藏的游戏、动画和音乐三页，可以直接走到 Game Jam、PANELROAM 和六首选曲。访客主站和试镜间提供中英文，开发记录保留中文。

![中英首页](docs/round10/editions.jpg)

[惠的三幅试镜](docs/round10/portraits.jpg) · [自述](docs/round10/chapters.jpg) · [个人收藏](docs/round10/collection.jpg) · [手机画面](docs/round10/mobile.jpg)

私用包中有六首个人选曲和联系方式，完整解压后打开根目录的 `Nocturne.html`，请勿公开上传。仓库不含私用曲目，文件名见 `v6/audio.js`。模型和校验方式见[制作说明](tools/rig8/README.md)。

## 回看第九轮夜曲

源码及旧 A 可从标签 `study-09` 恢复。第九轮保留回眸 C，重画了 B 的眼形与及眉斜刘海，尝试了建站过程主题的唱片内页。

[过程记录](docs/round9/09-development.md) · [检查摘要](docs/round9/checks.json) · [新旧 B 对照](docs/round9/before-after.jpg) · [两章自述](docs/round9/chapters.jpg) · [手机唱片内页](docs/round9/liner-mobile.jpg)

## 回看第八轮夜曲

源码及旧版 B 可从标签 `study-08` 恢复。

[过程记录](docs/round8/08-development.md) · [检查摘要](docs/round8/checks.json)

第八轮沿用 `v6/` 入口。唱片封套保留 Q 版，试镜间的三张半身立绘各自重新绘制。点头像或按左右键切换，点画像看近景。网页使用 WebGL 播放同源分层动画。MOC3 的独立读回与使用限制见[模型说明](tools/rig8/README.md)。

![惠的三张新立绘](docs/round8/portraits.jpg)

[面部对照](docs/round8/faces.jpg) · [手机试镜](docs/round8/mobile.jpg) · [AI 小作品](docs/round8/bio.jpg) · [作品 03 和 04](docs/round8/covers.jpg) · [六首选曲](docs/round8/music.jpg)

私用版完整解压后打开根目录的 `Nocturne.html`。私用包包含个人选曲与联系方式，请勿上传或转发。Git 不收录曲目和本机听歌跳转页。曲目按 `v6/audio.js` 的文件名保存在 `v4/collection/`，一句话短评可在每首的 `review` 里编辑。打包与离线检查命令见第八轮过程记录。

## 回看第七轮

Git 标签 `study-07` 保留第七轮页面、上一版模型和开发工具。关于同一张脸在两种画幅里的尝试，见[第七轮记录](docs/round7/07-development.md)、[封套与半身对照](docs/round7/portraits.jpg)、[手机试镜](docs/round7/mobile.jpg)和[检查摘要](docs/round7/checks.json)。

## 回看第六轮

金红黑胶、中央揭幕和六件作品在这轮定下。上轮四组候选与 D 稿的试镜保留在 Git 标签 `study-06-r1`，可以用 `git worktree add --detach ../studio-06 study-06-r1` 另开目录回看。

[第六轮过程记录](docs/round6/06-development.md) · [八张人物稿](docs/round6/portraits.jpg) · [动态试镜](docs/round6/hui.jpg) · [作品目录](docs/round6/works.jpg) · [检查摘要](docs/round6/checks.json)

## 体验第五轮

解压后打开 [v5/index.html](v5/index.html)，默认进入《夜曲》。点击封套读自述，点露出的唱片播放。上方「惠的选角」可对比四种造型，再将喜欢的一款放回当前页面，音乐会接着播放。手机上点同一入口即可换图。

![夜曲第五轮修订稿](docs/round5/nocturne.jpg)

[单独打开夜曲](v5/nocturne.html) · [日光盘](v5/daylight.html) · [小雀惠选角](v5/casting.html) · [三次构图对照](v5/history.html) · [过程及素材说明](docs/05-development.md) · [检查摘要](docs/round5/checks.json)

《夜曲》是当前主稿。《日光盘》留作浅色对照。四个项目除原有图版外，都加入了一张可以切换内容的附图。公开包沿用三首网页合成配乐。保留完整目录结构，根目录的历史入口仍指向第二轮。

## 回看第四轮

![第四轮夜曲、晴笺、换场与听歌页](docs/round4/overview.jpg)

下载并解压完整目录，双击 [v4/index.html](v4/index.html) 切换三个版本。想比较深浅主题，可以先打开[明暗对照与开发历程](v4/history.html)，选中同一页再拖动红线。首次点播放才会出声。三个版本共享三章自述和四篇作品详解。

| 封面 | 先试这里 |
| --- | --- |
| [夜曲](v4/nocturne.html) | 点惠的封套揭开自述，点击露出的黑胶播放或暂停。 |
| [换场](v4/theatre.html) | 选一幕换景，再按拉开大幕读到对应章节。 |
| [晴笺](v4/letter.html) | 拆开信看求学和实习。进入作品页后点击图版放大。 |

可从首页上拖、向下滚动或按 ↓ 打开自述。内页用方向键切换章节、作品焦点或曲目，Esc 逐层返回。单独打开页面可用地址片段直达[毕设时序](v4/nocturne.html#work/character/3)、[游戏事件](v4/letter.html#work/storm/2)、[绘图工具](v4/letter.html#work/workbench/2)和[音频研究](v4/theatre.html#work/dialogue/2)。

仓库只包含三首由浏览器合成的配乐。个人电脑的额外选曲与启动页不随项目分发。见[第四轮过程及来源](docs/04-development.md)和[验证摘要](docs/round4/checks.json)。

## 回看第三轮

![三版新封面与午后录音室](docs/round3/overview.jpg)

下载并解压完整目录，双击 [v3/index.html](v3/index.html)。顶部切换三版，右侧可单独打开或回到旧稿。页面、字体、插画与音乐都能离线使用。直接在仓库网页上点 HTML 文件时，看到的是源码。

| 封面 | 入口 | 可以试试 |
| --- | --- | --- |
| [作品匣](v3/reel.html) | 红金色的游戏封套 | 换一张封套，点它看项目。单击露出的黑胶唱片控制音乐。 |
| [午夜剧场](v3/scene.html) | 动漫角色与毕业设计 | 悬停左侧目录，看取景框和周围的光线切换。 |
| [展册](v3/folio.html) | 三张项目海报 | 点选两边的作品，将它移到最前面。 |

三版都可上滑或向下滚动揭开自述，左右滑动翻看作品。在录音室里任选一段手记试听，再翻开相应台本。试听由网页合成，角色图是本机 ComfyUI 早前生成的概念插画，绘图台封面使用原版面板和示例输入。详见[第三轮图文历程](v3/history.html)、[开发记录](docs/03-development.md)与[测试摘要](docs/round3/checks.json)。

## 回看第二轮

双击 [index.html](index.html) 使用原选稿器。

| 封面 | 起点 | 可以试试 |
| --- | --- | --- |
| [金羽来信](v2/dawn.html) | 网名里的云雀 | 上拖到半途，看云雀从天空越过纸边。轻拖就松手会回弹。 |
| [声场](v2/air.html) | 声音与角色表演 | 播放配乐，移动指针看金属反光。点作品目录读虚拟人项目的来由。 |
| [个人志](v2/mark.html) | 网名开头的三个字母 | 直接从目录打开作品。进入录音室，转动卷盘，翻开对话台本。 |

三版都可以上滑、向下滚动或按 ↓ 打开自述。作品页支持 ← 和 →。Esc 合上台本，再按一次回首页。配乐默认关闭。系统开启减少动态时，页面省略连续动效。浏览器不能创建 WebGL 2 上下文时，显示同一模型预先渲染的静帧。

![手机上的三版首页](docs/images/phones.jpg)

## 看设计如何变化

- [图文历程](history.html)可以离线阅读，保留了早期建模和转场失误的画面。
- [第一轮记录](docs/01-origins.md)从初稿讲到反馈。[原选稿器](v1/index.html)里的云雀来信、午后磁带、折光仍可独立操作。
- [第二轮记录](docs/02-development.md)说明三件主角的含义、每次审稿改了什么和[浏览器检查结果](docs/checks.json)。
- Git 标签 `study-01` 保留第一轮归档，`study-02` 对应第二轮交付，`study-03` 对应第三轮，`study-04` 对应第四轮，`study-05` 对应第五轮，`study-06` 对应只推进夜曲的第六轮。第一轮基于已有文件整理，提交日期为归档日期。

站主提供经历、兴趣、审美反馈与参考原型。Gemini Neon Medium 负责封面构图、视觉、前端排版和看图复审。Codex 负责建模、海报、内容整理、动画和配乐接入、联调、质量检查与归档。页面中的第一人称介绍是文案提案，作品配图包含概念海报和有标注的工程截图。第三轮录音室和第四轮音频研究中的台本均为改写示例。

## 目录和复现

| 目录 | 内容 |
| --- | --- |
| `v1/` | 保留原始字节的第一轮源码、素材、过程实拍与测试记录。清单见 [SHA256SUMS](v1/SHA256SUMS)。 |
| `v2/` | 三份封面、共用页面逻辑、三维主体、海报和离线资源。保留与 `v1/` 的相对位置，配乐、录音机、天空和拉丁字体从第一轮复用。 |
| `v3/` | 第三轮选稿器、三份新封面、声音手记和历程，复用前两轮的字体、矢量海报、配乐与录音机。 |
| `v4/` | 第四轮三种开场、分章自述、逐件作品详解、背景音乐和主题对照。需与前三轮目录放在一起。 |
| `v5/` | 夜曲修订稿、日光盘、站宠选角与作品互动图版。沿用前四轮的部分素材。 |
| `v6/` | 夜曲当前入口，保留六项作品，新增同一角色双形态和第七轮手记。 |
| `docs/` | 取舍记录、截图和检查摘要。 |
| `tools/` | 可选的重建、测试和归档工具。浏览网页无需安装它们。 |
| `local/` | 本地测试输出和过程材料，默认排除在版本库与发布包之外。 |

第三轮重建与检查命令见[复现与验证](docs/03-development.md#复现与验证)。在仓库根目录执行下面的命令可重跑第二轮检查。记录这版时使用 Node.js 24.11.1、Playwright 1.62.1、Chrome 159 和 sharp 0.35.5。脚本优先使用 Chrome，也可设置 `CHROME_PATH` 指定浏览器。最后一条命令会从新测试结果刷新文档里的交付截图，原始草稿图保持不变。

```sh
npm install --no-save --package-lock=false playwright@1.62.1 sharp@0.35.5
node tools/check.cjs final
node tools/interaction.cjs
node tools/chooser.cjs final-frames --full
node tools/evidence.cjs
```

快速检查可运行 `node tools/check.cjs quick --quick`。要更新作品图、静态后备图或中文字集时，按需使用下列工具。

- `node tools/posters.cjs` 用固定随机种子绘制三张 SVG。修改脚本会改变海报。
- `node tools/stills.cjs` 使用 Chrome、Playwright、sharp 和 WebGL 2，直接渲染透明 WebP。
- `python tools/fonts.py` 用 fontTools 4.60.1 按页面字集生成两份中文字体子集。源字体为 `NotoSansSC-VF.ttf` 和 `NotoSerifSC-VF.ttf`，通过 `SKYLARK_FONT_ROOT` 指向字体目录。Windows 下默认查找系统字体目录。
- `python tools/verify.py` 复核原稿校验和、本地链接与交付报告。附加 ZIP 文件名可将压缩包内容与当前 Git 提交逐文件比对。

## 素材与许可

第二轮三件主体均由程序建模。天空和录音机是第一轮生成的无人物插画，音乐由 Web Audio 合成。第三方组件与字体分别遵循以下随附许可。

- [Three.js 0.187.0 · MIT](v2/Three-LICENSE.txt)，以本地浏览器脚本方式使用。
- [Noto Sans SC](v1/assets/NotoSansSC-LICENSE.txt)、[Noto Serif SC](v1/assets/NotoSerifSC-LICENSE.txt)、[Fraunces](v1/assets/Fraunces-LICENSE.txt) 和 [Space Grotesk](v1/assets/SpaceGrotesk-LICENSE.txt)。

本项目尚未为站主的其他源文件、个人内容和图像指定统一的开放许可。
