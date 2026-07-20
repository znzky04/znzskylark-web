# ZNZSKYLARK

一个以幻想感视觉、个人项目与公开记录空间为核心的个人网站。

网站包含个人首页、项目展示、可公开阅读的记录空间，以及仅供作者使用的云端写作与图片上传能力。

## 功能

- 首页：个人简介、关注方向、项目索引和精选记录。
- 记录空间：日记随笔、学习笔记、游戏笔记、追番感受四个分类。
- 富文本写作：支持标题、正文和插入图片。
- 云端同步：使用 Supabase 保存文章和图片，可在不同设备继续查看与编辑。
- 作者登录：仅作者可写作、修改或删除；保存后的文章默认公开。
- 本地备份：支持记录导出和导入。
- 体验设计：开机动画、背景音乐、光标交互与幻想风视觉效果。

## 技术栈

- React 19 + TypeScript
- Vite
- Tailwind CSS
- React Router
- GSAP / Motion
- TipTap 富文本编辑器
- Supabase Auth、Postgres、Storage
- Dexie（本地记录与离线缓存）

## 本地运行

```bash
npm install
npm run dev
```

默认访问地址为 `http://127.0.0.1:5173`。

生产构建：

```bash
npm run build
```

## Supabase 配置

在项目根目录创建 `.env.local`：

```dotenv
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

随后在 Supabase SQL Editor 执行 [supabase/schema.sql](supabase/schema.sql)。该脚本会创建文章、图片资源、存储桶和 RLS 权限策略。

`VITE_SUPABASE_PUBLISHABLE_KEY` 是浏览器端公开密钥；不要将数据库密码、`service_role` 或 `sb_secret` 密钥写入本仓库或前端环境变量。

## 内容与资源

- 首页与站点基础信息：`src/content/`
- 背景图和图标：`public/images/`、`public/brand/`
- 背景音乐：`public/audio/site-theme.mp3`
- 数据库结构与部署说明：`supabase/`

## 作者使用流程

1. 打开“记录空间”，使用作者账号登录。
2. 在对应分类中点击“写一篇”。
3. 输入标题和正文，需要时插入图片。
4. 点击保存，文章会同步到 Supabase 并默认公开。

发布到生产环境后，请在 Supabase 的 `Authentication -> URL Configuration` 中将正式网站地址设置为 `Site URL`，并加入 `Redirect URLs`，以确保作者登录能正确回到网站。

## 许可

本项目为个人网站源码。站内文字、图片、音乐与个人内容的使用权归对应权利人所有。
