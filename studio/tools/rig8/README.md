# 惠的半身试镜 · 第八至十轮

三幅立绘都以 1088 × 1344 的原始尺寸拆层。每套标注只接受对应底图解码后的完整 RGBA 数据。眼睑曲线、脸型、刘海、耳罩和嘴形各自标注。A 和 B 的虎牙均来自各自原画，A 前倾托腮，B 的手扶住耳罩，C 的麦克风位于下巴前方。三份模型分别导出，没有拼接 Q 版五官。

| 立绘 | `v6/assets/` 下的原画 | 此目录中的标注 | 站点模型目录 | WebGL 变量 | 层数 |
| --- | --- | --- | --- | --- | ---: |
| A · Sonnet | `hui-af.webp` | `sonnet-landmarks.cjs` | `hui/` | `HUI_D_MESH` | 21 |
| B · Fugue | `hui-bf.webp` | `fugue-landmarks.cjs` | `hui-b/` | `HUI_B_MESH` | 19 |
| C · Rondo | `hui-cf.webp` | `hui-c-landmarks.cjs` | `hui-c/` | `HUI_C_MESH` | 18 |

A 保留早期网页读取的变量名。三个目录中的 `model.model3.json`、`model.moc3`、`atlas.png` 应放在同一目录。网页只读取对应的 `mesh.local.js`，通过 `v6/hui-render.js` 绘制同一套网格和纹理，支持离线预览。运行环境需要 WebGL。每次切换立绘请加载对应的变量，完整画布需容纳眼睛与脸部三个遮罩。

## 第十轮 A · Sonnet

第十轮只更换 A。Sonnet 来自本机 ComfyUI，选用前倾托腮的半身构图。站内 `hui-af.webp` 是透明底稿。需要从白底原稿重做透明图时，先将 `$original` 设为 `Sonnet_00001_.png` 的路径，执行下列命令。脚本依据原图摘要、白底连通域、发丝间隙和桌面两侧的边线位置分离轮廓，随后核对所有全不透明像素与原画一致。

```powershell
node tools/rig8/matte-sonnet.cjs $original "local/r10/matte-$(Get-Date -Format 'yyyyMMdd-HHmmss')"
```

Sonnet 以下巴与袖口的接触点 (396, 705) 为转动中心。画面左侧的手与袖口一起分层，指节遮住脸颊，身侧的长发在耳机和麦克风后方。手指与刘海下方分别延展肤色，补足转头时短暂露出的区域。虹膜由眼白遮罩裁切，闭眼时眼角伸到发丝上的两处细线随下睑一同淡出。虎牙保留在嘴部原画内。安装脚本会检查中性、左倾、右倾三个姿态中覆盖脸部、托腮手和衣领的矩形，左上角 (260, 345)，大小 456 × 716。透明度最小值需达到 240，实测结果随模型包写入 `checks.json`。

历史 A · Prima（17 层）的标注仍在 `hui-landmarks.cjs`。使用第八轮 A 压缩包内的 `portrait.png` 及对应旧标注即可重建旧版。只需回看时，使用独立工作目录并略过安装，以保留现用 A。

## 第九轮 B · Fugue

第九轮只更新 B。A、C 沿用第八轮模型。历史 B · Duet（20 层）仍保留 `duet-landmarks.cjs`。如需复现 Duet，在下方拆层命令中换用第八轮 B 归档内的 `portrait.png` 与 `duet-landmarks.cjs`，在独立目录中验证，避免覆盖现用 B。

Fugue 的转动中心在下巴 (494, 502)，左右眼按角色自身方向标注。两只眼睛分别测量上睫毛、下眼睑和闭眼轮廓。眨眼时眼白随眼睑收拢，眼白遮罩约束虹膜，下睑线与褶皱淡出。金发与青色挑染随刘海移动，手背位于外套上方和耳罩下方。麦克风与脸颊移动幅度不同，在麦克风后的遮挡区补入邻近肤色。安装脚本检查中性、左倾、右倾三张预览中覆盖脸和麦克风的区域，透明度最小值需达到 240，结果写在压缩包的 `checks.json`。

站点的 `hui-bf.webp` 可直接拆层。如需从本机 ComfyUI 的原始白底图重新生成透明底稿，先将 `$original` 设为选中原图 `Fugue_00001_.png` 的路径，再执行以下命令。脚本检查原图摘要，去除与边缘连通的白底和已标注的发丝间隙，校验全不透明像素与原画一致，在新目录内保存无损 WebP、PNG、深浅背景预览和检查记录。

```powershell
node tools/rig8/matte-fugue.cjs $original "local/r9/matte-$(Get-Date -Format 'yyyyMMdd-HHmmss')"
```

## 建模与验证

在 `Skylark/studio` 下运行。已测试 Node.js 24.11.1、`sharp@0.35.5`、`jszip@3.10.1`。后两个依赖需能通过 Node 的 CommonJS 模块查找路径解析。在 `local/r6/rig` 保持 `maoxinxin-xd/live2d-model-sdk` 版本 `9de354befe60978c00efcc7ce178b270197b789a`，按锁文件安装依赖，包括 `tsx` 与 `@doki-land/live2d-renderer@0.1.0`。许可说明见 [本地工具声明](../rig6/LICENSE-NOTICES.md)。第八至十轮复用第七轮的通用网格导出和独立读取脚本，使用当前立绘的分层与眼睑标注。

下面的示例默认重建 A。修改首行即可重建 B 或 C。每次使用新的临时目录，保留旧分层与预览。

```powershell
$id = 'A'
$key = $id.ToLowerInvariant()
$src = "v6/assets/hui-${key}f.webp"
$landmarks = @{A='sonnet-landmarks'; B='fugue-landmarks'; C='hui-c-landmarks'}[$id]
$rev = @{A='10'; B='09'; C='08'}[$id]
$dest = "local/r$([int]$rev)/rebuild-$id-$(Get-Date -Format 'yyyyMMdd-HHmmss')"
$loader = './local/r6/rig/node_modules/tsx/dist/loader.mjs'
node tools/rig8/cut-layers.cjs $src "tools/rig8/$landmarks.cjs" "$dest/layers"
if ($LASTEXITCODE) { throw '拆层失败' }
node --import $loader tools/rig7/export-bust.mjs "$dest/layers" "$dest/hui"
if ($LASTEXITCODE) { throw '导出失败' }
node tools/rig8/review-portrait.cjs $src $dest
if ($LASTEXITCODE) { throw '原画或透明边检查失败' }
node --import $loader tools/rig7/verify-bust.mjs "$dest/hui"
if ($LASTEXITCODE) { throw '模型读回失败' }
```

仅调试画稿时，可给导出命令增加 `--preview` 并略过最后的模型读回及安装。预览模式不会生成模型。完整导出后检查以下文件。

- `original-and-neutral.png` 左边是原始立绘，右边是模型中性姿态，两侧都按原生像素裁切。
- `expressions.png` 展示睁眼、闭眼、半闭眼、单眼眨眼、左转和右转。`poses.jpg` 展示半身三姿态。
- `portrait-check.json` 记录可见区域内的预乘颜色和透明度差异。原画透明度大于 240 而中性图小于 215 计为孔洞，原画小于 20 而中性图大于 45 计为溢色。
- `hui/checks.json` 记录读取器对 MOC3 的核查。测试中性、24 个单轴端点和 50 个多轴姿态，逐一比较顶点、透明度、遮罩、图层顺序与三角形方向。中性姿态额外比对纹理像素、UV 和索引。

## 安装与留档

确认上述预览符合预期后，单独运行安装命令。它会先写入新的独立 ZIP，解包对照每份文件并校验 CRC，再覆盖表中选中模型目录的四个文件。其他立绘目录保持不变。安装时只为网页采样文件改写注释和变量名，并再次比对数据。

```powershell
node tools/rig8/install-bust.cjs $id $src $dest "$dest/Hui-$id-$rev.zip"
```

独立 ZIP 内包含模型三件、透明原画、同画幅 PNG 分层、图层叠放顺序、眼睑曲线、预览与检查报告。图像软件直接叠放分层时，请将虹膜限制在相应的眼白内，嘴和鼻限制在脸部内。包中的 `portrait.png` 可替代原画用于重新拆层。

## 使用范围

12 个参数控制三个方向的小幅头部运动、两眼开合、视线、嘴部微调、前后发摆动和呼吸。头部转动范围为 X ±6°、Y ±4°、Z ±3°。B 的手随耳罩轻微移动，手腕靠近袖口处逐渐减少位移。转头到极限时，A 的蝴蝶结尖可能贴近画布上缘，眼尾、耳罩、衣领和发际线可能出现细边。嘴部基于各自的单张表情，只适合微笑变化。未制作可编辑的 Cubism 工程、完整口腔、摄像头追踪、录制动作或物理模拟。独立读取器验证不能确认官方 Cubism Core 或主播软件兼容性。
