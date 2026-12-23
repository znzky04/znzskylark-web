import { t } from '../i18n'

export const reflectionCategory = { id: 'reflections', label: t('我眼中的我', 'Through my eyes') } as const
export const allNoteCategories = [
  { id: 'life', label: t('日记随笔', 'Life') },
  { id: 'study', label: t('学习笔记', 'Study') },
  { id: 'games', label: t('游戏笔记', 'Games') },
  { id: 'anime', label: t('追番感受', 'Anime') },
  { id: 'messages', label: t('对我的留言', 'Messages') },
  reflectionCategory,
] as const
export type NoteCategoryId = (typeof allNoteCategories)[number]['id']
