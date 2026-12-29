# 版本记录

## [v34.0.0](https://github.com/znzky04/znzskylark-web/releases/tag/v34.0.0) · 2026-12-29

- [综合简历](https://znzskylark.150-109-198-209.sslip.io/#resume)更新教育、实习、六个项目和技术栈。中英文共用一个入口，打印时各占一页 A4。
- 更新「惠 · 唱片背面」的记忆与回访设计，标明个人、团队和 AI 各自完成的工作。同步惠的站内回答。
- 保留旧书签、作品跳转和打印功能。详见[第 34 轮开发记录](studio/docs/round34/34-development.md)。

## [v33.0.0](https://github.com/znzky04/znzskylark-web/releases/tag/v33.0.0) · 2026-12-27

站宠惠可以和访客聊起作者、作品、音乐和她自己的偏好。站内资料足以支持基础对话，正式站另提供可选的 DeepSeek 回复。中英文简历补齐实习和项目分工，并与惠的回答同步。

| 设计记录 | 主要变化 |
| --- | --- |
| [第 33 轮](studio/docs/round33/33-development.md) | 上线「问问惠」，核对中英文简历、作品、投递信息和访客权限 |
| [第 32 轮](studio/docs/round32/32-development.md) | 区分站主和访客，补齐个人介绍、闲聊、未知问题与隐私边界 |
| [第 31 轮](studio/docs/round31/31-development.md) | 给惠自己的偏好和反应，支持暂停推荐、对话回看和接续 |
| [第 30 轮](studio/docs/round30/30-development.md) | 接入可选模型，加入访客同意、额度计数、超时和回复检查 |
| [第 29 轮](studio/docs/round29/29-development.md) | 支持双语资料检索、作品比较和不自动换曲的音乐推荐 |
| [第 28 轮](studio/docs/round28/28-development.md) | 将对话折卡放进站宠菜单，保留原有试镜与拖动操作 |

公开仓库自带离线预览。运行和验证方法见 [README](README.md#在本地打开)。[上一正式版](https://github.com/znzky04/znzskylark-web/releases/tag/v27.0.0) 和之前的首页原型仍然保留。

## [v27.0.0](https://github.com/znzky04/znzskylark-web/releases/tag/v27.0.0) · 2026-12-23

首次为这个仓库的新版个人网站发布 GitHub Release。版本号沿用网站的设计轮次。`studio/v6` 是当前首页的源码目录，`src` 保留兼容页面。

| 里程碑 | 主要变化 |
| --- | --- |
| [第 27 轮](studio/docs/round27/27-development.md) | 正式站公开联系入口。访客只能发表和修订自己的留言。作者权限由同源服务检查。 |
| [第 26 轮](studio/docs/round26/26-development.md) | 整理旧链接、GameTrace、CelFrame 与双语简历。联系信息和留言规则以后续第 27 轮为准。 |
| [第 25 轮](studio/docs/round25/25-development.md) | EZ 开屏衔接首页唱片，支持键盘跳过、减少动态效果与直达链接。 |
| [第 21 轮](studio/docs/round21/21-development.md) 至 [第 24 轮](studio/docs/round24/24-development.md) | 整合记录空间与写作台，加入置顶、删除，移除三篇早期示例。 |
| [早期原型](studio/docs/01-origins.md) 至 [第 16 轮](studio/docs/round16/16-development.md) | 比较三种首页，确定唱片主题，迭代惠的形象与逐帧动作。 |

本次 GitHub 发布保留 [9 月旧版的提交历史](https://github.com/znzky04/znzskylark-web/tree/68abe9b028b705d51d521304316b60af079bc9e3)。设计轮次的历史文档保留当时的环境和测试结论。当前本地预览步骤见 [README](README.md)。

公开源码版在隔离环境通过服务端 10 项测试、Chrome 桌面与手机模拟 234 项检查、双站 16 组与旧版独立 13 组联测。正式站与源码预览使用不同的配乐和配置。
