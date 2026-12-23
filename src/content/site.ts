// Demo contacts for the public source distribution.
export const contactEmails = ['hello@example.invalid', 'studio@example.invalid', 'notes@example.invalid'] as const
export const contactPhone = '00000000000'
export const contactWechat = 'demo_only'

export const siteConfig = {
  name: '周恩泽',
  title: '周恩泽的个人空间',
  seo: {
    title: 'ZNZSKYLARK | 个人网站与记录空间',
    description: 'ZNZSKYLARK 的个人网站与记录空间，记录游戏开发、音频、人工智能、个人项目与日常灵感。',
    socialPreview: '/brand/znzskylark-social-preview.png',
  },
  homeBackground: '/images/backgrounds/home-anime-sakura-v1.png',
  notesBackground: '/images/backgrounds/notes-school-sunset.png',
  backgroundMusic: [
    { src: '/audio/site-theme.mp3', label: 'Cosmetic (Instrumental)', duration: 257, bookmark: { at: 70, note: '来，戴这边耳机。从这一句开始听。' } },
    { src: '/audio/unwritten-in-the-stars-instrumental.mp3', label: '若能触及群星 (伴奏)', duration: 186, bookmark: { at: 42, note: '给你留了这一小段。听完这句，再把耳机还我。' } },
    { src: '/audio/lulala-instrumental.ogg', label: 'Lulala! Lululala! (伴奏)', duration: 214, bookmark: { at: 0, note: '' } },
    { src: '/audio/birds-cross-the-sky.ogg', label: '当飞鸟划过天空', duration: 128, bookmark: { at: 0, note: '' } },
    { src: '/audio/land-of-wandering-winds.ogg', label: '故风吟游之地', duration: 118, bookmark: { at: 0, note: '' } },
    { src: '/audio/primary-colors-instrumental.ogg', label: '原色 (伴奏)', duration: 224, bookmark: { at: 0, note: '' } },
  ],
  backgroundMusicPlaceholder: true,
  links: {
    email: `mailto:${contactEmails[0]}`,
    github: 'https://github.com/znzky04',
  },
} as const

export const noteCategories = [
  {
    id: 'life',
    label: '日记随笔',
    description: '日常碎片、想法和阶段性记录。',
    accent: '#f4c66a',
  },
  {
    id: 'study',
    label: '学习笔记',
    description: '课程、技术、工具和项目复盘。',
    accent: '#8ee8c7',
  },
  {
    id: 'games',
    label: '游戏笔记',
    description: '游戏体验、开发灵感和机制观察。',
    accent: '#70b7ff',
  },
  {
    id: 'anime',
    label: '追番感受',
    description: '动画、故事、角色和观看后的感受。',
    accent: '#ff9b82',
  },
  {
    id: 'messages',
    label: '对我的留言',
    description: '有什么想对我说的，就写在这里。',
    accent: '#e4f681',
  },
] as const

export const reflectionCategory = {
  id: 'reflections',
  label: '我眼中的我',
  description: '一些写给自己的话。',
  accent: '#ad829a',
} as const

export const allNoteCategories = [...noteCategories, reflectionCategory] as const
export type NoteCategoryId = (typeof allNoteCategories)[number]['id']
