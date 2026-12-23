# 第七轮 · 夜曲与小雀惠

2026 年 12 月 20 日。保留 [夜曲首页](../../v6/nocturne.html)、[工作台](../../v6/index.html) 和 [试镜间](../../v6/casting.html) 的原有路径。开发手记也可以[在网页里读](../../v6/history.html)。本轮标签为 `study-07`，上一轮为 `study-06-r1`。前五轮保留原样。

## 从八幅候选到同一个人

站主喜欢 A 向前跑的动作、露出的小虎牙和头身比，希望恢复旧黑金开衫，配白袜。保留了此前的 [八幅候选](../round6/portraits.jpg) 作为对照，当前界面只展示[同一个惠的两种比例](portraits.jpg)。旧 B、C、D 的原始网页资源可从上一轮标签取回。

Gemini Neon Medium 看图后标出了分缝、鬓边辫子和麦杆的左右差异，建议用左下角的黑胶徽章切换封套与半身。Codex 负责本地出图、修边、分层、动作和集成。第二次看图复审覆盖两张对照图、首页与内页拼图、桌面及横竖屏试镜。根据复审补回手机简介，调整播放器便签、缩放原点和小屏留白，并把作品 03 的参数图版改为真实封面示例。

- 用站主留存的黑金制服 A 稿确定脸、刘海、姿势和白袜。画面左额露出，蓝色挑染从发缝斜落至银雀夹。厚金发向画面右眉扫去，黑金蝴蝶结、侧马尾与麦杆都在画面右边。
- 在本地 ComfyUI 中使用 Anima Base 1.0，肩颈重绘试用了 Masterpiece v51、Context Detailer 和 Highres Aesthetic Boost。Nova、Echo、Cadence 重抽整个人物时发生了发型和配件漂移，改为以 A 的头部为底稿，分轮遮罩重绘肩颈、外套和内衬。最后用 Solo 与 Sora 组合成 Coda。两种比例下，衣领宽度、金色滚边和发尾线条仍略有差异。
- 动画和静态预览使用同一张 1152 × 1280 的透明稿。16 层，12 个参数。眼神领先，头部跟随，后发延迟。暂停时双眼回到睁开状态，手动眨眼仍可用。无 WebGL 时显示静态稿，减少动态模式默认暂停。可[看桌面](hui.jpg)或[看手机](mobile.jpg)。
- 实作参考了 Live2D/CubismWebSamples 中的 `Samples/TypeScript/Demo/src/lappmodel.ts`（文件对象 366e939b9e0597750321d628716aa3fd78d09fb3），分别控制呼吸与眨眼。DenchiSoft/VTubeStudio 的 README（文件对象 4e186a91501ce20d666a5e3703bff28a3871a42e）提供了追踪参数与权重设计参考。本站直接用指针和触摸驱动，不申请相机权限。
- 网页内播放同源网格采样。单独的 MOC3 用独立读取器校验了 25 个中性与单轴姿态、50 个组合姿态。检查到 0 个翻折三角形。模型只做嘴形微调和小幅转头，极限姿态发梢与领口可见细缝。未验证官方 Cubism Core 或直播软件，也未提供可编辑的 CMO3、物理模拟和完整口型。源码中的 `tools/rig7/README.md` 记录重建方法。

本轮 19 张 ComfyUI 输出、蒙版、工作流、未采用的构图和各阶段修边稿保存在本机，未放入私用站点包或 Git。黑金制服 A 为留存稿复用，未重复生成。

## 让自述与选曲回到本人

[第三章](../../v6/nocturne.html#bio/3) 从漫画网站课程作业写到《鸣潮》的三次创作，最后落在惠的虎牙和发色上。旅行手记、频率调谐、屋檐下按住雨滴分别对应《漂泊手记》《溯声纪》《溯洄雨》。两张照片取自先前的《溯洄雨》原型。去掉无依据的表演经历，没有补写游戏时长、段位或追番名单。[章节截图](bio.jpg)

[听歌](../../v6/nocturne.html#sound) 恢复站主原选曲顺序。旧版普通入口默认播放三首程序合成曲，带特定查询参数才打开个人曲库，解码失败也会切回合成曲。本轮所有入口共用一个本地播放器，缺歌时提示重试或换歌。首两首的书签保留在 1:10 与 0:42。黑胶标签随曲名变化。[播放器截图](music.jpg)

曲目按顺序为 Cosmetic、若能触及群星、Lulala! Lululala!、当飞鸟划过天空、故风吟游之地、原色。音频和旧兼容跳转页不进 Git。仅私用离线包包含这六个音频文件，请勿公开上传。

## 两张封面

[并排对照](covers.jpg) · [03 参数图版](workbench.jpg)

[03 Comfy Workbench](../../v6/nocturne.html#work/workbench/1) 用悬浮的玻璃分层呈现山海。打开「追踪封面参数」，可对照本轮 Cells 工作流的两个提示词片段、1088 × 1088 画幅和种子 613988。采样器为 er_sde，28 步，CFG 为 5。第三节仍保留专为比较构图设计的 A/B 示例，两者用途各异。

[04 论文变成一场对谈](../../v6/nocturne.html#work/dialogue/1) 试过两只话筒，最终选择书页上红白纸雀对答的 Etude，让访客先看到文字和两个说话者的关系。两张图都复用在目录、详情与放大视图。

## 复核与回看

[浏览器及模型检查](checks.json) 记录了 Chrome 离线桌面和模拟触屏结果，覆盖十种尺寸、三章自述、六个项目共十八节、图版、书签、六首原曲、动画与静态回退。另做了缺曲、快切和播放结束自动续播检查。浏览器解码和进度验证不代表逐首人工试听。

在源码根目录，准备 Node.js、Chrome、Playwright 和 JSZip。本机私用音频需按 `v6/audio.js` 文件名放入 `v4/collection/`。打包还会收录本机保留的 `v6/listen.html`。将环境变量 `SKYLARK_ROOT` 指向已解压的私用目录即可复跑网页与音乐测试。

```sh
node tools/check6.cjs --tag=site-review
node tools/check-hui7.cjs portrait-review
node tools/test-music7.cjs
node tools/package7.cjs --dry-run
node tools/package7.cjs --tag=private-copy
```

使用新的打包目录名避免覆盖旧包。上一轮可以用 `git worktree add --detach ../studio-06 study-06-r1` 在新目录回看。根目录早期入口保持原用途。
