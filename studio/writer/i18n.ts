export const en = new URLSearchParams(location.search).get('lang') === 'en'
export const t = (zh: string, english: string) => en ? english : zh
document.documentElement.lang = t('zh-CN', 'en')
export const reading = (route = '/notes') => './index.html' + (en ? '?lang=en' : '') + '#' + route.slice(1)
