import { Bot, Gamepad2, Mic2, Music2 } from 'lucide-react'

export const projects = [
  {
    id: 'avatar-motion',
    title: '语音驱动的 3D 虚拟角色面部动画',
    summary: '围绕文本、语音和三维角色表现，尝试让卡通风格虚拟角色产生更自然的口型、表情和头部动作。',
    highlight: '毕业设计方向，聚焦角色表现与语音同步。',
    keywords: ['Unity', 'Blender', 'C#', 'TTS'],
    icon: Mic2,
  },
  {
    id: 'expert-audio',
    title: '专家对话音频生成系统',
    summary: '将文章内容转化为多视角专家对话，再合成为更自然的多声部音频内容。',
    highlight: '把 LLM、TTS 和内容生成流程串成完整系统。',
    keywords: ['LLM', 'TTS', 'GPT-4o', 'ElevenLabs'],
    icon: Bot,
  },
  {
    id: 'game-jam',
    title: '独立游戏 Game Jam',
    summary: '参与完整游戏开发流程，负责玩法策划、事件系统、UI、音效和逻辑实现。',
    highlight: 'Innovation 类别前 9%，排名 136/1500。',
    keywords: ['Game Jam', 'Unity', 'UI', '音效'],
    icon: Gamepad2,
  },
  {
    id: 'source-separation',
    title: '深度学习音频源分离',
    summary: '围绕训练数据和模型流程进行优化，在公开数据集上完成音频源分离实验。',
    highlight: 'SURF 研究项目，成果展示获得优秀奖。',
    keywords: ['PyTorch', 'Asteroid', 'Librosa', 'Conv-TasNet'],
    icon: Music2,
  },
] as const
