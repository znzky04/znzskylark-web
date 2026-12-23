# 惠实验图层契约（Rig 6）

这是给 `local/r6/rig` 最小可运行实验的输入契约。它服务于原创角色惠的第一轮绑定验证，不是最终美术切图规范。

## 画布与文件

- 每个文件都是同一宽高的 8-bit RGBA PNG，建议 2048×2048 或 1536×2048。透明背景使用 alpha 0。
- 所有图层保持同一画布坐标，禁止先裁切后改变画布位置。
- 文件名只使用 ASCII 字母、数字和下划线。 `order.json` 是从后到前的角色名数组，名称与 PNG 文件名相同。
- 图层不可为空，不能含半透明背景底板来代替角色透明区域。生成脚本会拒绝画布尺寸不一致和不符合语义的角色名。

## 第一轮最低集合

```json
["hair_back", "body", "face", "eye_L", "eye_R", "iris_L", "iris_R", "mouth", "hair_front"]
```

`face`、`eye_L`、`eye_R` 是自动绑定的必要角色。 `mouth` 与唇部集合二选一，本实验使用 `mouth`。 `hair_back`、`body`、`hair_front` 是惠立绘的推荐层，缺失时可先用最小六层几何测试。

角色自身左侧使用 `_L`。如果按观看者左右切图，运行前先交换眼睛和虹膜的 L/R 命名。

## 可选面部层

`nose`, `blush_L`, `blush_R`, `brow_L`, `brow_R`, `lash_L`, `lash_R`, `lash_lower_L`, `lash_lower_R`, `pupil_L`, `pupil_R`, `highlight_L`, `highlight_R`。

## 可选头发与动作层

`hair_side_L`, `hair_side_R`, `forearm_pose_L`, `forearm_pose_R`。使用手臂层时必须同时提供 `body`。使用侧发时必须提供 `hair_front`。

## 当前实验边界

自动绑定会根据语义层生成网格并采样少量参数帧，写出真实 MOC3 和 `model.model3.json`。它不会从单张合并插画中可靠地分离头发、眼睛遮挡或衣服褶皱，也不会凭空生成完整物理、动作和表情系统。ComfyUI 负责角色图像，分层和遮挡关系仍需人工检查。
