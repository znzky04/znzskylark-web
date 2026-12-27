// Web edition of the bilingual CV. Keep project deep links separate from the print layout.
window.renderResume=function renderResume(projects) {
  const {t}=window.edition;
  const arrow='<span aria-hidden="true"> ↗</span>';
  const work=(slug,label)=>`<button data-resume-work="${slug}">${label||projects.find(p=>p.slug===slug).title}${arrow}</button>`;
  const experience=[
    t('苏州百智通信息技术有限公司','Suzhou Baizhitong Information Technology Co., Ltd.'),
    '2025.06 – 08',t('LLM 应用助理工程师 · 实习','LLM Applications Engineering Intern'),
    '用 Dify 将课程字幕整理成带时间戳的章节笔记。与前端工程师联调笔记跳转，让学生能回看对应讲解。参与把笔记与知识点匹配等工作流接入 MCP。',
    'Built Dify workflows to turn lecture subtitles into timestamped notes. Worked with front-end engineers to link each chapter back to the video. Helped expose workflows as MCP tools.'
  ];
  const entries=[
    [work('character','MyTalkingAvatar'),'2025.09 – 2026.05',t('Unity 虚拟人语音交互 · 本科毕设','Voice interaction in Unity · Senior thesis'),
      '用 C# 串联语音识别、对话和合成，按情绪标签控制表情，用 OVRLipSync 驱动口型。167 条异步日志中，表情设置平均早于播放调用 2.35 秒。',
      'Integrated speech recognition, dialogue and synthesis in C#. Used emotion tags for expressions and OVRLipSync for lip movement. Across 167 asynchronous logs, expression updates preceded playback calls by 2.35 seconds on average.'],
    [work('dialogue',t('英语听力材料生成工具','Listening Exercise Generator')),'2025.06 – 11',t('SURF 2025 · 团队研究','SURF 2025 · Team research'),
      '参与 Python 和 Streamlit 工具迭代及云服务器、数据库配置。教师可以逐句修改文章生成的双人台本，再用 ElevenLabs 分角色合成听力材料。',
      'Helped develop a Streamlit app and configure its server and database. Teachers edit two-speaker scripts generated from articles, then produce listening exercises with ElevenLabs.'],
    [work('storm'),'2024.09',t('Brackeys Game Jam 2024.2 · 四人团队','Brackeys Game Jam 2024.2 · Team of four'),
      '负责 Unity 事件逻辑与界面。用 ScriptableObject 配置选项、花费和剧情走向，按余额禁用超支选项，复用按钮前清除旧监听。',
      'Implemented events and UI in Unity. Configured choices and costs with ScriptableObjects, disabled unaffordable options and cleared click listeners before reusing buttons.'],
    [`<button data-chapter="2">${t('Skylark · 个人网站','Skylark · Personal website')}${arrow}</button>`,'2026.12',t('双语网站 · 写作台与留言','Bilingual portfolio · Editor and guestbook'),
      '设计写作台、留言交互与编辑权限，与 AI 协作上线。访客可在原浏览器修改自己的留言，站主可在已配对设备间同步私稿。',
      'Designed the editor, guestbook and permissions for this site, built with AI. Visitors can edit their own messages in the original browser. Paired devices sync the owner’s drafts.'],
    [work('workbench'),'2026.10 – 12',t('ComfyUI 角色试稿 · 需求设计','ComfyUI character studies · Requirements and review'),
      '纠正角色参考图，提出交叉比较细节提示词和 LoRA 的方案。AI 开发的工作台在每组内固定随机种子，保留 4 组共 16 张对照图和参数。',
      'Corrected the character reference and designed a four-way comparison of prompt detail and LoRA settings. The AI-built tool saved 16 images and settings in four fixed-seed sets.'],
    [t('小汐 FM','VoiceLetters'),'2026.12',t('VoiceLetters · 本地语音原型 · 声线选型','小汐 FM · Local voice prototype · Voice selection'),
      '为比较角色音色，提出用同一句台词切换声线试听。AI 开发的原型用 VoxCPM2 合成 6 条声线，每条朗读相同的 5 组台词，得到 30 段盲听样本。',
      'Proposed comparing voices on identical lines. The AI-built prototype used VoxCPM2 to render six voices reading the same five scripts, yielding 30 clips for blind listening.']
  ];
  const row=([name,date,role,zh,eng])=>`<section class="cv-case"><div><h4>${name}</h4><time>${date}</time></div>
    <small>${role}</small><p>${t(zh,eng)}</p></section>`;
  return `<div class="cv-wrap">
    <div class="cv-rail"><span>${t('一页简历','One-page résumé')}</span>
      <button data-print-resume>${t('打印 / 存为 PDF','Print / Save PDF')} ↗</button></div>
    <article class="cv-sheet">
      <header class="cv-heading">
        <div><h2>${t('周恩泽','Enze Zhou')} <i>${t('Enze Zhou','周恩泽')}</i></h2>
        <p>${t('机器学习与人工智能 · 语音交互 · 创作工具','Machine learning & AI · Voice interaction · Creative tools')}</p></div>
        <address>${window.skylarkContact}<a href="https://github.com/znzky04" target="_blank" rel="noopener">github.com/znzky04</a></address>
      </header>
      <div class="cv-columns">
        <div class="cv-side">
          <h3>${t('教育经历','Education')}</h3>
          <section><time>2026.08 – 2028.05 ${t('预计','expected')}</time>
            <h4>${t('杜克大学','Duke University')}</h4><p>${t('电子与计算机工程<br>硕士（MEng）<br>机器学习与人工智能方向','MEng in Electrical and Computer Engineering<br>Machine Learning &amp; AI')}</p></section>
          <section><time>2022.09 – 2026.06</time>
            <h4>${t('西交利物浦大学','Xi’an Jiaotong-Liverpool University')}</h4><p>${t('信息与计算科学学士','BSc in Information and Computing Science')}</p></section>
          <h3>${t('技术与工具','Skills & tools')}</h3>
          <h4>${t('开发','Development')}</h4><p>Python · C# · Unity<br>pytest · Streamlit</p>
          <h4>${t('工作流','Workflows')}</h4><p>Dify · MCP</p>
          <h4>${t('语音与交互','Speech & interaction')}</h4><p>ASR · TTS · OVRLipSync<br>ElevenLabs</p>
          <nav class="cv-more" aria-label="${t('更多作品','More work')}">
            <h3>${t('更多作品','More work')}</h3>
            ${['surf','panelroam','skylark'].map(slug=>work(slug)).join('')}
          </nav>
        </div>
        <div class="cv-main">
          <h3>${t('实习经历','Experience')}</h3>${row(experience)}
          <h3>${t('项目与研究','Selected projects')}</h3>${entries.map(row).join('')}
        </div>
      </div>
      <div class="cv-footer"><a href="https://znzskylark.150-109-198-209.sslip.io/">znzskylark.150-109-198-209.sslip.io</a></div>
    </article>
  </div>`;
};
