export const siteConfig = {
  name: '周恩泽',
  title: '周恩泽的个人空间',
  homeBackground: '/images/backgrounds/home-anime-sakura-v1.png',
  notesBackground: '/images/backgrounds/notes-bg.png',
  backgroundMusic: '/audio/site-theme.mp3',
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
