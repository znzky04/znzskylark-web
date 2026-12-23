# 14 · Megumi 的新动作

[本机首页](../../v6/nocturne.html) · [20 秒动作对照](comparison.mp4) · [逐格看原画](../../v6/playback.html#wave) · [测试记录](checks.json) · [部署说明](server.md)

## 哪些地方适合视频

挥手有准备、挥动和收手，可以事先定好节奏。拖拽有停手、反向和中途松手，只有访客知道下一刻要往哪里走。两种动作分开处理，站宠始终只有一位。

- 六个菜单动作使用 336 × 384 的 30 fps 静音透明 VP9 WebM。逐帧原画决定肢体姿态，抛物线控制腾空，停顿保留表情。另画了跟随动作的小光点、音符和睡眠符号。每秒 30 个视频帧会复用原画，眨眼、预备和定格各有时长。
- 本地 ComfyUI 的 Anima 与前一轮同一张 Q 版参考补画了 [14 幅](frames.jpg)，包括七幅手势、三幅屈膝和四幅摆腿。每次显示一幅完整角色。挥手从 12 幅不同的画增加到 19 幅，蹦跳从 7 幅增加到 10 幅。坐姿和走步主要改了节奏，仍保留日式逐格动画中可见的定格。
- 拖动有九个完整姿势。鼠标和触摸事件按经过的时间计算速度，停手时摆幅逐渐收小，落地后恢复到站姿。点击角色打开试镜间，点旁边的三点按钮选动作。键盘仍可用方向键调整位置。
- 浏览器先解码一个 16 × 16 的透明测试片。Chrome 的 loadeddata 事件可能早于真正出画，改为定位后读取透明和实色两种像素。菜单展开时准备六段视频，合计约 2 MB。网络慢、节流模式、透明检测失败或播放受阻时，按同一份时间表在画布上播放原画。系统选择减少动态时只展示代表姿势。
- [并排预览](comparison.mp4)左侧取 study-13 的时间表，右侧取解码后的成片。拖拽段按固定轨迹示意两套姿势，真实阻尼和换向要在首页试。对照页展示的是两版原画，支持逐格、暂停和半速。

## 这一轮取舍

Gemini Neon Medium 先提议把固定动作做成透明短片，同时让拖拽继续跟手。出图后再次看了首页和原画。复核时有一张手机截图截在菜单出现的第一瞬间。等待动效结束再检查，[菜单](menu.jpg)正常打开。390 像素宽时人物点击区已约 97 像素，向左移开三点按钮，留出鞋子与播放器的间距。小屏保留揭幕按钮，短屏省去重复的滚动提示。

[桌面](home.jpg) · [手机](mobile.jpg) · [英文 Q 版](english.jpg) · [站内配乐](music.jpg)

- 访客界面统一显示 Megumi，中文仍叫惠。旧素材路径和已保存的偏好键沿用原值，旧研究稿保留原样。
- 自述、作品与听歌页的图片延后加载。个人收藏记住页签和打开位置，浏览器前进后退与关闭按钮保持一致，手机换章从上方读起。
- 本机保留六首个人选曲和文章副本。公开包仅含三首原型期的站内配乐，按需在浏览器合成，支持拖动进度。只保留 GitHub 联系入口。发布构建仅复制指定素材，逐项核对 ZIP 内容和实际目录。
- 公开版记录空间通过旧站的匿名已发表文章接口读取。写作、编辑、配对和草稿留在原站。没有接通接口时显示原站入口与重试。[离线画面](journal-offline.jpg)。旧站独立保存的静态 Markdown 和本机私稿不会自动从该接口同步出来。

## 复现

站点本身无需安装工具。开发期使用 Node 24、Chrome、Playwright、Sharp、@napi-rs/canvas、JSZip 和 FFmpeg。执行脚本前确保 Node 能解析这些依赖。在仓库根目录运行以下指令，浏览器测试需要完整的本机试听和记录存档。

```powershell
$env:SKYLARK_QA='local/r14/qa'
node tools/check-video14.cjs
node tools/check-sleeve12.cjs
node tools/check-pet12.cjs fullpet
node tools/check-notes12.cjs
node tools/test-notes-render12.cjs
node tools/check-journey14.cjs
node tools/package14.cjs
node tools/check-package14.cjs
node tools/check-playback14.cjs
node tools/check-journey14.cjs --public
```

已有两个图集即可用 `node tools/film14.cjs` 重新编码短片。用 `node tools/preview14.cjs` 重建并排预览需保留本地标签 study-13。要重新排版新原图，先按第十三轮生成定位表，再执行 `node tools/register14.cjs local/r14/raw/Megumi local/r13/proof/audit.json`。ComfyUI 参考、引导图和原图只保留在本机，仓库提供已经通过检查的透明图集。

桌面 Chrome 首次挥手的两次抽测分别记录到 3 帧和 1 帧丢帧。连续重播两次均未丢帧。模拟拒播和播放停滞时，画布接续动作，两次都正常回到站姿。不同设备和负载下仍可能有变化。

自动验收覆盖 Chrome 设备模拟、画面边界和交互。没有在 iPhone、Safari 或真实服务器上验收。公开接口用本机模拟数据测试，浏览器配乐的时长与音频信号经程序核对，听感和动作风格仍由作者判断。
