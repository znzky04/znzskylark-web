# Rig 6 许可说明

## 本地封装脚本

tools/rig6 下的导出、验证和契约文件是本项目的辅助脚本。它们调用同目录相对路径下的 SDK，不包含 Live2D Cubism Core。

## SDK

本实验固定使用 maoxinxin-xd/live2d-model-sdk commit 9de354befe60978c00efcc7ce178b270197b789a，版本 0.2.0，MIT License。完整文本保留在 local/r6/rig/LICENSE。

## 第三方组件

SDK 的 THIRD_PARTY_NOTICES.md、docs/IKI-LICENSE 和 vendor/stretchy/LICENSE 必须与 SDK 一起保留。依赖包括 Iki（MIT）、Stretchy Studio 的 MOC3 writer（MIT）、fast-png（MIT）、pako（MIT/Zlib）和 @doki-land/live2d-renderer（CC0）。以本地锁文件和随附声明为准。

## 角色素材与运行时边界

惠的分层 PNG 仍归其创作者所有，不能因为脚本或 MIT SDK 而获得再分发许可。Live2D、Cubism 和 Cubism Core 属于各自权利人。这个实验生成的 .moc3 是由开源写入器写出的真实文件，但完整播放器仍需要用户合法取得并遵守目标运行时条款。未经授权的角色素材、Core 文件或外部模型不会被复制进本目录。
