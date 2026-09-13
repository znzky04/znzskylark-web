# Content And Function Contract

## Career Content

The redesign must render the following current source data without deletion or rewriting:

- Name: 周恩泽
- School: 西交利物浦大学
- Major: 信息与计算科学
- Graduation: 预计 2026 年 6 月毕业
- Language: IELTS 7.0
- Focus: 游戏开发 / 音频相关 / 人工智能
- Introduction: 我想把项目经历、技术探索和日常记录放进同一个可持续维护的个人系统里。它不只是简历，也不是单纯博客，而是一个会慢慢长出内容的私人入口。

The four project titles, summaries, highlights, and every keyword remain sourced from `src/content/projects.ts`. UI components must not duplicate or rewrite project data.

## Record Space

The following behaviors are frozen: public reading, categories, search, note detail, author login and logout, rich-text creation, image upload, large-image display, save as immediately public, edit, delete, Supabase sync, cross-device reading, IndexedDB cache, local migration, import and export, and no automatic body excerpt when summary is empty.

Routes, Supabase tables, storage bucket, RLS policies, and public/author permissions must remain compatible.

## Persistent Audio

Both current tracks, play, pause, automatic next track, manual next track, and uninterrupted playback across client-side routes must remain available.
