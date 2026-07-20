# MyWeb V2

Second version of the personal website. This is an independent React + Vite implementation and does not replace the old Next.js version in the repository root.

## Run Locally

```bash
npm install
npm run dev
```

Default Vite URL:

```text
http://localhost:5173/
```

## Build

```bash
npm run build
```

## Content

### Add a note

Create a Markdown file in one of these folders:

```text
src/content/notes/life/
src/content/notes/study/
src/content/notes/games/
src/content/notes/anime/
```

Use this format:

```md
---
title: 文章标题
date: 2026-07-02
summary:
cover:
---

正文内容
```

`summary` and `cover` are optional.

### Replace backgrounds and music

Edit paths in:

```text
src/content/site.ts
```

Default replacement locations:

```text
public/images/backgrounds/home-bg.png
public/images/backgrounds/notes-bg.png
public/audio/site-theme.mp3
```

The music file is currently a placeholder. Add your own `site-theme.mp3` or change the path in `src/content/site.ts`.
