import { motion } from 'motion/react'
import { CircularGallery, type CircularGalleryItem } from '../../ui/CircularGallery'
import { FaultText } from '../../ui/FaultText'

const projectCards = [
  {
    no: '01',
    title: '语音驱动的 3D 虚拟角色面部动画',
    summary: '围绕文本、语音和三维角色表现，尝试让卡通风格虚拟角色产生更自然的口型、表情和头部动作。',
    highlight: '毕业设计方向，聚焦角色表现与语音同步。',
    tags: ['Unity', 'Blender', 'C#', 'TTS'],
    palette: ['#fff4d8', '#ffc857', '#7ab8ff'],
  },
  {
    no: '02',
    title: '专家对话音频生成系统',
    summary: '将文章内容转化为多视角专家对话，再合成为更自然的多声部音频内容。',
    highlight: '把 LLM、TTS 和内容生成流程串成完整系统。',
    tags: ['LLM', 'TTS', 'GPT-4o', 'Audio'],
    palette: ['#f4fbff', '#8ff3d0', '#b49cff'],
  },
  {
    no: '03',
    title: '独立游戏 Game Jam',
    summary: '参与完整游戏开发流程，负责玩法策划、事件系统、UI、音效和逻辑实现。',
    highlight: 'Innovation 类别前 9%，排名 136/1500。',
    tags: ['Game Jam', 'Unity', 'UI', 'Sound'],
    palette: ['#fff0f5', '#ff8fb8', '#ffd36f'],
  },
  {
    no: '04',
    title: '深度学习音频源分离',
    summary: '围绕训练数据和模型流程进行优化，在公开数据集上完成音频源分离实验。',
    highlight: 'SURF 研究项目，成果展示获得优秀奖。',
    tags: ['PyTorch', 'Asteroid', 'Librosa', 'DL'],
    palette: ['#eef7ff', '#7ab8ff', '#ffad6f'],
  },
  {
    no: '05',
    title: '待补充项目',
    summary: '这里预留给后续个人网站、游戏原型、音频实验或 AI 应用。',
    highlight: '后续新增项目时，只需要扩展项目数据。',
    tags: ['Next', 'Prototype', 'Archive'],
    palette: ['#fff7e8', '#b49cff', '#8ff3d0'],
  },
  {
    no: '06',
    title: '待补充项目',
    summary: '用于让画廊循环更完整，也方便之后逐步替换成真实项目。',
    highlight: '先保留位置，不强行填充无意义内容。',
    tags: ['Future', 'Game', 'Audio'],
    palette: ['#f9f0ff', '#ffbad9', '#ffd36f'],
  },
]

const galleryItems: CircularGalleryItem[] = projectCards.map((project) => ({
  text: project.title,
  image: createProjectCard(project),
}))

export function ProjectDeck() {
  return (
    <section id="projects" className="relative overflow-hidden px-5 py-20">
      <div className="mx-auto max-w-7xl">
        <div className="mb-4">
          <motion.h2
            className="balanced flex flex-wrap items-baseline gap-x-6 text-5xl font-black leading-[0.88] tracking-[-0.055em] sm:text-7xl lg:text-8xl"
            initial={{ opacity: 0, y: 34, filter: 'blur(10px)' }}
            whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            viewport={{ once: true, margin: '-120px' }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            <FaultText>Project</FaultText>
            <span className="text-[var(--gold)]">
              <FaultText>Loop</FaultText>
            </span>
          </motion.h2>
        </div>

        <motion.div
          className="project-gallery-stage relative h-[620px] overflow-hidden"
          initial={{ opacity: 0, y: 40, scale: 0.98 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, margin: '-120px' }}
          transition={{ duration: 0.76, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="system-noise opacity-25" />
          <div className="project-gallery-orb project-gallery-orb-a" />
          <div className="project-gallery-orb project-gallery-orb-b" />
          <CircularGallery items={galleryItems} bend={2.8} borderRadius={0.075} scrollSpeed={2.2} scrollEase={0.04} />
        </motion.div>
      </div>
    </section>
  )
}

function createProjectCard(project: (typeof projectCards)[number]) {
  const [paper, accent, accentTwo] = project.palette
  const tags = project.tags.map((tag, index) => {
    const x = 72 + index * 132
    return `
      <rect x="${x}" y="540" width="${Math.max(82, tag.length * 14)}" height="42" rx="21" fill="rgba(7,10,20,0.05)" stroke="rgba(7,10,20,0.13)" />
      <text x="${x + 22}" y="567" fill="#263040" font-size="20" font-weight="700">${escapeSvg(tag)}</text>
    `
  })

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="920" height="620" viewBox="0 0 920 620">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="${paper}" />
          <stop offset="0.58" stop-color="#fff7e8" />
          <stop offset="1" stop-color="${accent}" stop-opacity="0.62" />
        </linearGradient>
        <radialGradient id="orb" cx="78%" cy="18%" r="52%">
          <stop offset="0" stop-color="${accentTwo}" stop-opacity="0.9" />
          <stop offset="0.42" stop-color="${accent}" stop-opacity="0.34" />
          <stop offset="1" stop-color="${accent}" stop-opacity="0" />
        </radialGradient>
        <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="24" stdDeviation="22" flood-color="#05070f" flood-opacity="0.22"/>
        </filter>
      </defs>
      <rect width="920" height="620" rx="54" fill="url(#bg)" filter="url(#shadow)" />
      <circle cx="730" cy="110" r="220" fill="url(#orb)" />
      <path d="M672 70 C782 164 815 294 876 388" fill="none" stroke="rgba(29,35,48,0.13)" stroke-width="2"/>
      <path d="M704 44 C596 168 588 306 520 432" fill="none" stroke="rgba(29,35,48,0.11)" stroke-width="2"/>
      <text x="66" y="86" fill="#9c6908" font-size="21" font-weight="800" letter-spacing="10">${project.no} / PROJECT</text>
      <text x="66" y="196" fill="#1d2330" font-size="58" font-weight="950" letter-spacing="-2">${escapeSvg(project.title.slice(0, 14))}</text>
      <text x="66" y="266" fill="#1d2330" font-size="58" font-weight="950" letter-spacing="-2">${escapeSvg(project.title.slice(14))}</text>
      <foreignObject x="68" y="312" width="700" height="112">
        <div xmlns="http://www.w3.org/1999/xhtml" style="font-family: 'Microsoft YaHei', sans-serif; font-size: 26px; line-height: 1.7; color: #536070; font-weight: 650;">
          ${escapeSvg(project.summary)}
        </div>
      </foreignObject>
      <rect x="70" y="462" width="4" height="50" fill="#d98a2a" />
      <text x="96" y="496" fill="#2d3544" font-size="25" font-weight="850">${escapeSvg(project.highlight)}</text>
      ${tags.join('')}
    </svg>
  `

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`
}

function escapeSvg(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}
