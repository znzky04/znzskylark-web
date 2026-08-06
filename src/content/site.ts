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
    { src: '/audio/site-theme.mp3', label: 'Cosmetic (Instrumental)' },
    { src: '/audio/unwritten-in-the-stars-instrumental.mp3', label: '若能触及群星 (伴奏)' },
  ],
  backgroundMusicPlaceholder: false,
  links: {
    github: 'https://github.com/znzky04',
    email: 'mailto:19962171153@163.com',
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
] as const

export type NoteCategoryId = (typeof noteCategories)[number]['id']
