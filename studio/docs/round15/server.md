# 夜曲 · 公开部署

只把 `dist/nocturne-public/` **里面的文件**放到新站点的根目录。或将 `dist/Nocturne-15-Public.zip` 解压到新的空目录，顶层应直接有 `index.html`。保留现有网站和写作服务，暂不切换它们的域名。

## 生成和复查

沿用第十四轮的打包脚本，当前版本生成第十五轮的发布包。部署前建议再试一次站宠动作和记录空间。

在 `studio` 内运行，开发机使用 Node 24、JSZip、Playwright 和 Chrome。配乐取自仓库的 `v4/audio.js`。线上仅需静态文件服务，站内阅读另需下方的公开接口。

```powershell
node tools/package14.cjs --dry-run
node tools/package14.cjs
node tools/check-package14.cjs
Get-FileHash -Algorithm SHA256 dist/Nocturne-15-Public.zip
```

检查器核对 ZIP 的 CRC、文件清单与字节，再从回环地址打开压缩包内容，在桌面和手机尺寸下测试。记录空间使用虚构文章和模拟故障，不会访问原站。两个尺寸都通过后，核对输出的 SHA-256 与 `local/r15/package/verified.json`。旧包在 `local/r15/package/prior-*`，更改源码后需要重建并复验。

- **严禁整目录上传**。不要发布仓库、`dist/` 的其他内容、旧私用包、`v6/`、`notes-data/` 或 `local/`。公开包按清单复制，配乐使用浏览器合成的三首曲子，移除了个人邮箱链接，保留 GitHub 入口。
- 发布前确认中英文简历、本人及协作项目截图、作品海报、Megumi 插画和动作可公开。构建只复制 `v6/assets/megumi/` 中列明的六段 WebM、六张备用 WebP 图集、`touch.webp` 和 `drag.webp`。四种字体的许可随包保留在 `v1/assets/`。脚本扫描代码中的本机路径等常见问题，图片内容仍需人工确认。
- 记录空间从同源公开服务读取已发表内容。写作、编辑和私人草稿仍在原站处理。未配置读取服务或服务不可用时，页面会引导访问原站。旧站单独存放的 Markdown 不在该接口中。阅读前的确认页仅提醒访客，真正的可见性由原站控制。发布前把不愿公开的文章在原站转为私密。

## 独立域名与记录空间

示例使用独立的 Caddy 站点块。替换域名和目录，原站域名必须指向原有服务，避免循环代理。保留 HTTPS 校验。仅将以下两个 GET 路径原样转发，保留分页和分类查询参数，剥离登录信息。不要将整个 `/api` 交给新站。如果原域名还承载其他网站，不要覆盖其站点块。

```caddyfile
portfolio.example.org {
    root * /srv/nocturne/current
    encode zstd gzip
    header {
        X-Content-Type-Options nosniff
        Referrer-Policy no-referrer
        X-Frame-Options SAMEORIGIN
    }
    @journal {
        method GET
        path_regexp journal "^/api/private-notes/public/posts(/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})?$"
    }
    handle @journal {
        reverse_proxy https://notes.example.org {
            header_up Host notes.example.org
            header_up -Cookie
            header_up -Authorization
            header_down -Set-Cookie
            header_down Cache-Control "no-store"
        }
    }
    handle {
        header Cache-Control "no-cache"
        file_server
    }
}
```

纯静态托管可以去掉 `@journal` 和 `handle @journal` 两块。未命中的路径需返回 404。页面通过 `#` 路由定位，无需将缺少的脚本或接口重写为首页。文件名没有内容指纹，静态文件使用重新验证缓存，避免新版页面混用旧脚本。试镜间使用同源 iframe 和内嵌图片，页面含内联脚本及样式。如需 CSP，先用报告模式核对再启用。

## 切换与回滚

1. 解压到新版本目录，核对上传前后的 ZIP 哈希。先在预览域名验证配置，例如在服务端执行 `caddy validate --config /etc/caddy/Caddyfile`。示例未连接实际服务器。
2. 确认首页、`/?lang=en`、`/#work`、`/#resume`、`/#notes` 可访问。打开文章，确认写作链接仍去原站。网络面板检查 JS、CSS、WebP、WebM 和字体类型正确，视频分段请求返回 206；`/notes-data/public.js`、`/local/` 等路径应返回 404。
3. 记录原 `current` 链接目标。在同一文件系统内先建临时链接，再原子替换 `current`，不要直接覆盖运行中的目录。保留旧版本，发现异常就用相同步骤将链接指回原目录。代理规则有变更时同步还原并重新验证。
