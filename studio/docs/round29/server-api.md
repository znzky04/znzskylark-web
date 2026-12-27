# 问问惠 · 问答服务接入说明

**2026-12-27 更新至第 33 轮**。[独立问答服务已上线](../round33/33-development.md)。第 29 至 32 轮的本机试验记录保留在对应目录中。普通预览和未配置的服务默认关闭云端调用，正式站已允许访客自行选择。下文使用示例域名，实际配置以个人站的 HTTPS 源为准。

## 站点、问答与模型

浏览器只访问本站的 `GET /api/hui/health` 和 `POST /api/hui/chat`。反向代理只将这两个路径交给独立的惠服务。站点静态文件、写作台、留言和配对继续走各自原有的处理程序。

问答程序自身带有公开资料、双语回答、兴趣推荐和角色对话。默认在 CPU 上检索，访客无需账户或自己的 API 密钥。电脑上的 BGE、Qwen、llama.cpp 和个人电脑是否开机都不影响独立服务。可选的云端模型由服务器统一调用。只有站主配置开启，并且访客在折卡里主动勾选后，符合条件的提问才可能调用模型。取消勾选影响之后的提问。清空、刷新、换语言会结束本次对话。

## 准备独立服务包

在 studio 目录运行以下命令。使用 Python 3.10 或以上版本。第 33 轮的[构建脚本](../../tools/package-hui.py)收录 14 个 Python 模块和一个启动入口。`performance.py` 负责角色表演，新增的 `smalltalk.py` 处理闲聊，`boundaries.py` 处理访客边界。输出到本机的 `local/r33/server/`，旧包按轮次单独保留。文件名含 SHA-256 前 12 位，使用前核对[本轮完整摘要](../round33/33-development.md#可复核版本)。请把包和服务文档保存在网站静态根目录之外。

~~~sh
python -B -m unittest discover -s hui -p 'test_*.py'
python -B tools/package-hui.py
~~~

运行时使用独立 Python 环境，安装 Uvicorn 即可。本次本地实际验证的是 Python 3.10.20 和 Uvicorn 0.50.1。将验过摘要的包放到目标环境后，可以命名为 `hui.pyz`。生产环境应使用独立的低权限用户，只允许读取这个包并写入自己的计数目录。该用户不需要访问记录、配对、备份、旧站工程或其他项目。

~~~sh
python3 -m venv .venv
.venv/bin/python -m pip install 'uvicorn==0.50.1'
export HUI_ORIGIN=https://guide.example
export HUI_PROVIDER=off
.venv/bin/python -I -B hui.pyz --port 5280
~~~

打包入口固定单进程，只绑定 127.0.0.1，关闭代理头重写、WebSocket 和访问日志。端口需与实际可用端口和本机反向代理配置一致。源码调试也可在 `hui/` 目录运行下面这条等价命令，沿用前面的环境变量。二者选一种。

~~~sh
python -m uvicorn service:create_app --factory --host 127.0.0.1 --port 5280 --workers 1 --no-proxy-headers --no-access-log --no-server-header --ws none --log-level warning
~~~

公开仓库的 `npm run dev` 使用[本机预览服务](../../tools/preview.py)，内置站内问答和临时空记录库。开发实验用的 `hui/serve.py` 支持另外提供本地模型，两个预览进程都只在回环地址运行。

## 同源代理

下面是适用于同机 Caddy 的片段。放在个人站自己的站点块里，排在通用 API 和静态文件兜底之前。保留原有路由。假设浏览器直接访问这一层 HTTPS 代理，且它与问答程序在同一个网络命名空间中。

~~~caddyfile
@hui path /api/hui/health /api/hui/chat
handle @hui {
    request_body {
        max_size 4096
    }
    reverse_proxy 127.0.0.1:5280 {
        header_up X-Hui-Client {http.request.remote.host}
        header_up -Cookie
        header_up -Authorization
        header_up -Referer
    }
}
~~~

保留原始 Host 和浏览器发送的 Origin。不要把浏览器自报的客户端地址转交服务，代理需覆盖 X-Hui-Client。服务只信任来自回环地址的代理。若前面还有 CDN 或容器隔离，先确认真实客户端地址、网络边界和访问限制。直接照搬这份片段可能让所有人共用一个限额。不得直接开放 5280，或给公网添加任意来源跨域许可。上线前对完整配置运行 `caddy validate`，在隔离预览验证健康、静态资源、留言权限和同机其他站点。第 33 轮只更新了个人站代理。示例针对本机反代，生产环境另有隔离的容器转发。

## API 与数据范围

关闭云端时健康接口返回 `{"service":"hui","cloud":false}`，启用后为 `{"service":"hui","cloud":true}`。cloud 仅表示已配置模型，不承诺供应商当前可用或额度尚有剩余。下面是站点发送的一个示例。省略 cloud 时按关闭处理。

~~~json
{
  "message": "他喜欢听哪些歌？",
  "lang": "zh",
  "page": "home",
  "context": {"player": "p1"},
  "cloud": false
}
~~~

服务只接受 JSON。单次最多 4096 字节，问题最多 240 个字符。浏览器只带本轮问题、语言、有限的页码与上下文编号、曲目编号和播放状态。p1 到 p3 为便携版，a1 到 a6 为正式版，首字母大写表示正在播。聊天内容只保留在当前页面内存，可翻看最近 12 轮。访客打开哪条记录、文章正文、账号 Cookie、播放器音频和完整聊天记录都不传给模型。

第 31 轮的 `context` 用 `aside` 表示眼前的一问，`last_social` 保留最近可接续的闲聊话题，`outro=deal` 表示约好听完最后两秒，`preference=chat` 表示暂停主动推荐。服务只接受已定义的值，不把访客原话存进这些字段。站内跳转可以接回话题，清空、刷新、换语言后不保留。页面上的历史可前后翻看，从旧回答续聊会改走新的分支。

第 32 轮增加 `detour` 和 `boundary`。前者区分笑话、假设、故事等短话题，后者用于接住上一轮的拒绝或求助。两者只接受服务内置的编号。闲聊期间仍可回到之前选择的项目或曲目。新一轮先检查完整问题，再判定人物和站内入口。惠把周恩泽称为主人与制作者，这层关系仅用于对白。自报姓名、对话内容和客户端传回的字段都不能授予站主权限。问答服务没有写作台或记录数据库接口。

主人身份和背景介绍使用固定公开资料。符合条件的轻松假设或选择题可以生成一句临场回答，这条路径只带角色说明和当前问题。生成内容经过格式、角色和行为检查，未通过则使用本地文案。模型不控制页面链接、动作、权限或记忆。规则无法判断所有自然语言表达，服务隔离和站主认证仍然独立生效。

返回值含纯文本 text、入口 links、追问 questions、站宠动作 cue、后续 context、处理方式 mode 和主题 topic。curated 为审核文案或按资料组合，semantic 为检索选文，generated 为经检查后采用的模型文本。链接和动作由站点的固定清单决定。选歌不自动切曲。未知、无权读取和联系方式问题有专门答复。具体联系方式请从简历原页查看。

状态码 400 表示请求格式或字段无效，403 表示来源或代理身份不符，408 表示请求体超时，413 表示过大，415 表示格式不符，429 表示繁忙或限流，503 表示应用暂不可用。供应商异常通常仍返回 200 和本地回答。

## 按需启用云模型

基础版可以单独使用。决定接入时先确定供应商、模型、日请求上限和金额预算。将环境变量通过服务器服务管理器的私有配置注入。密钥只放在服务器的凭据管理位置，严禁写到网页、源码、Git、聊天、命令行参数和日志。

| 环境变量 | 含义 |
| --- | --- |
| HUI_ORIGIN | 精确的 HTTPS 源，含必要的端口，末尾不加斜杠 |
| HUI_PROVIDER | 默认为 off。DeepSeek 设为 deepseek，通用兼容接口设为 remote |
| HUI_REMOTE_ENABLED | 启用时再明确设为 1 |
| HUI_API_URL | remote 需要完整 HTTPS chat-completions 端点。deepseek 模式留空不设置，由服务固定端点 |
| HUI_API_MODEL | remote 需要有效模型名。deepseek 模式不设置，使用 deepseek-flash |
| HUI_API_KEY | 未使用服务管理器凭据目录时的后端配置。正式站通过 systemd 加密凭据读取，不能同时传入此项 |
| HUI_DAILY_CALLS | 每 UTC 日允许的尝试次数，1 至 10000 的十进制整数，不设隐含付费额度 |
| HUI_QUOTA_DB | 独立持久化 SQLite 文件的绝对路径。父目录需预先存在并限服务用户写入 |

正式站使用 systemd 的 `LoadCredentialEncrypted`。服务在 `CREDENTIALS_DIRECTORY` 内只读取名为 `deepseek` 的凭据。调用计数独立于服务的临时目录，程序重启后仍需沿用。

模型协议使用非流式 POST、messages、model、temperature 和 max_tokens。只接受一个完成的 assistant 文本选项。第 30 轮加入[专用 DeepSeek 配置和限次测试](../round30/30-development.md)。其他供应商如果要求额外字段、鉴权、特殊推理模式或响应格式，必须先做小额联调。外部服务可能接收当前问题及候选公开资料或角色底稿。程序会先筛掉明确的隐私与敏感输入，仍要在上线前核对供应商的数据处理、留存条款与对访客的说明。不要把密钥或隐私写进问题。

- 单进程内每个访客地址每分钟 12 次，全局每分钟 90 次、滚动 24 小时 10000 次，最多同时处理 4 个问答请求。重启后这些内存限制重新计数。
- 每个问题至多尝试一次模型请求，最多 2 个并发。单次套接字等待上限在通用模式下为 4 秒，DeepSeek 模式为 6 秒。总等待上限均为 7 秒。请求最大 16 KiB，响应最大 32 KiB，最多允许申请 256 个输出 token。无自动重试，不跟随重定向。
- 发送前在独立 SQLite 里登记当天次数，失败也计入。只写 UTC 日期和次数，重启沿用。计数异常、余额耗尽、模型超时、格式不符、文本检查失败都会保留站内回答或诚实说明未知。次数上限无法保证具体花费，供应商侧也应设置金额上限。Origin 校验和勾选状态不等于身份认证。
- 恢复无模型版时将 HUI_PROVIDER 设回 off 并重启惠服务。保留额度文件。若要回退网站，先恢复之前的静态版本，再移除问答的两条代理路径并停用本服务。记录服务和数据库无需更改。

## 上线前验收

1. 先用无模型版通过 HTTPS 同源代理试读，确认普通访客没有云端选项。直接访问记录深链接，确认问答只接收 notes。
2. 仅在获准使用真实 API 后再打开 deepseek 或 remote，检查默认不勾选、同意后提问、清空后关闭、断线降级与计数变化。确认浏览器请求和客户端资源中没有模型凭据。
3. 按照目标主机的网络、进程管理和反向代理方式配置只读服务。复核访客留言、站主操作和同机其他应用，单独保存前一版服务包和静态入口。不要把本地文件夹整体同步到服务器。
4. 在仓库根目录启动 `npm run dev`，另开终端运行 `npm run test:hui`。本机预览不启用云模型。[服务测试](../../hui/test_service.py)使用回环模拟接口。站宠性格与限次联测见[第 31 轮记录](../round31/31-development.md)。主人介绍、访客边界和中英文实测见[第 32 轮记录](../round32/32-development.md)。

相关参考见 [Uvicorn 运行参数](https://www.uvicorn.org/settings/)、[Caddy 代理请求头](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy) 和 [Caddy 请求体限制](https://caddyserver.com/docs/caddyfile/directives/request_body)。
