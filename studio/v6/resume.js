// Shared bilingual web and print résumé. Keep external sources separate from in-site navigation.
window.renderResume=function renderResume(projects) {
  const {t}=window.edition;
  const arrow='<span aria-hidden="true"> ↗</span>';
  const work=(slug,label)=>`<button data-resume-work="${slug}">${label||projects.find(p=>p.slug===slug).title}${arrow}</button>`;
  const external=(url,label)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  const repo=(name,label='GitHub')=>external('https://github.com/znzky04/'+name,label);
  const url='https://znzskylark.150-109-198-209.sslip.io/';
  const skills=[
    [t('编程与后端','Languages & backend'),'Python, C#, Java, FastAPI, SQLAlchemy, SQLite, Pydantic, pytest, Streamlit'],
    [t('AI 与语音','AI & speech'),t('PyTorch, LLM 应用, Dify, MCP, Prompt Engineering, ASR, TTS（ElevenLabs）, librosa',
      'PyTorch, LLM applications, Dify, MCP, prompt engineering, ASR, ElevenLabs TTS, librosa')],
    [t('三维与工具','3D & tools'),'Unity, Blender, OVRLipSync, ComfyUI, Git']
  ];

  const internship={
    title:t('苏州百智通信息技术有限公司','Suzhou Baizhitong Information Technology Co., Ltd.'),
    time:'2025.06 – 2025.08',role:t('LLM 应用助理工程师（实习）','LLM Applications Engineering Intern'),
    intro:t('在中小学教学平台上，学生点击笔记中的知识点，就能回看对应的课堂片段。',
      'Students can click a topic in their notes to replay the moment a teacher explains it.'),
    body:t('我用 Dify 设计视频打点与笔记工作流，按学段和学科调整提示词。与前端工程师联调 JSON 章节数据和 Markdown 笔记，校准字幕起止时间，参与将知识点匹配等工作流封装为 MCP 工具。',
      'I built Dify workflows to turn lesson transcripts into chapters and notes by grade and subject. I worked with front-end engineers to align JSON timestamps with Markdown notes and helped expose the workflows as MCP tools.')
  };
  const avatar={
    title:work('character','MyTalkingAvatar'),time:'2025.09 – 2026.05',
    role:t('本科毕设 · 三维虚拟人语音交互与面部动画','Senior thesis · Voice and facial animation in Unity'),
    intro:t('虚拟人能听懂语音或文字输入。在合成语音的几秒里，角色先用表情回应，开口时再同步口型。',
      'A Unity avatar reacts with its face while its spoken reply is still being synthesized.'),
    body:t('我用 Unity 和 C# 协程串联 ASR、LLM 和 TTS，将 5 类情绪映射到 PAD 空间，逐帧调整 BlendShape 权重，用 OVRLipSync 驱动 5 个元音口型。',
      'I linked ASR, LLM dialogue and TTS in C#, mapped five emotions to PAD coordinates, interpolated blend shapes and used OVRLipSync for five vowel shapes.'),
    result:t('167 条异步日志中，表情设置平均早于播放调用 2.35 秒。13 条同步记录中，两次调用平均相隔 0.16 毫秒。',
      'The expression call preceded the playback request by 2.35 s on average in 167 async logs. The mean gap was 0.16 ms in 13 synchronous logs.'),
    links:[repo('MyTalkingAvatar-AECE'),repo('MyTalkingAvatar-AECE/releases/tag/v2.0.0',t('演示与数据','Demo & data'))]
  };
  const dialogue={
    title:work('dialogue',t('双人对话与听力练习生成系统','Dialogue and Audio Generator')),time:'2025.06 – 2025.11',
    role:t('SURF 2025 · 团队科研','SURF 2025 · Team research'),
    intro:t('教师把文章改编成双人听力脚本，逐句改稿，再用 ElevenLabs 为两位说话人配音。',
      'Teachers turn an article into a two-person script, revise individual lines and assign ElevenLabs voices.'),
    body:t('我参与 Python 和 Streamlit 应用迭代，协助配置云服务器与数据库。系统能区分台词重排和增删，出题时优先使用教师最新的修订稿。',
      'I helped develop the Python and Streamlit app and configure its server and database. The app distinguishes reordered lines from edits and generates quizzes from the latest revision.'),
    links:[external(url+'#work/dialogue/1',t('作品页','Project page')),repo('znzskylark-web/blob/main/studio/v6/catalogue.js#L71-L89',t('GitHub 项目介绍','GitHub overview'))]
  };
  const storm={
    title:work('storm'),time:'2024.09',role:t('Brackeys Game Jam 2024.2 · 四人团队','Brackeys Game Jam 2024.2 · Team of four'),
    intro:t('五种人格轮流控制主角。玩家今天花掉的钱、面试时给出的回答，都会影响明天接班的人格。',
      'Five personas share one life. Today’s spending and job choices shape tomorrow’s turn.'),
    body:t('我负责 Unity 事件逻辑与界面，用 ScriptableObject 配置 20 个生活事件和 10 场面试。程序员面试中，两轮回答能把录用概率从 50% 改为 30% 或 70%。',
      'I built event logic and UI for 20 life events and 10 interviews using Unity ScriptableObjects. Two answers in the programmer interview shift the odds of an offer from 50% to 30% or 70%.'),
    links:[repo('Persona-Storm-Brackeys-Gam-Jam'),external('https://clarkward.itch.io/persona-storm','itch.io'),
      external('https://itch.io/jam/brackeys-12/rate/2973702',t('创新项第 136 名','136th in Innovation'))]
  };
  const site={
    title:`<button data-chapter="2">${t('Skylark · 个人网站','Skylark · Personal website')}${arrow}</button>`,time:'2026.12',
    role:t('双语作品集与智能问答 · React、TypeScript','Bilingual portfolio and Q&A · React, TypeScript'),
    intro:t('访客可以用中英文问惠，作者可以用 Tiptap 写作台跨设备同步私稿。',
      'Visitors ask Megumi about my work in two languages while I sync drafts in a Tiptap editor.'),
    body:t('我设计了角色交互和读写权限，与 AI 协作上线。惠按 IDF 权重检索公开资料，访客同意后才调用 DeepSeek。请求超时或答复未通过校验时，自动切回站内答案。',
      'I designed the interactions and access rules and built the site with AI assistance. Megumi ranks public sources by IDF. DeepSeek is opt-in, with local answers on timeout or failed validation.'),
    links:[repo('znzskylark-web')]
  };
  const cel={
    title:work('workbench'),time:'2026.10 – 2026.12',role:t('ComfyUI 角色试稿工作台 · FastAPI、SQLite','ComfyUI character design tool · FastAPI, SQLite'),
    intro:t('每张角色试稿都能追溯到当时用的模型、提示词和参考图。',
      'Each character study links back to its model, prompt and reference images.'),
    body:t('我设计了四图对照，固定底模、采样参数和种子，交叉比较提示词详略与 LoRA 开关。AI 开发的工作台记录了 3 个角色的 21 张试稿，其中 16 张组成 4 组对照。',
      'I designed a four-way test of prompt detail and LoRA with a fixed seed and settings. The AI-built tool tracked 21 studies of three characters, including 16 images in four comparison sets.'),
    links:[repo('comfy-workbench',t('GitHub 早期版','GitHub (early version)'))]
  };
  const voice={
    title:t('惠 · 唱片背面','Hui · VoiceLetters'),time:'2026.12',role:t('VoiceLetters · Windows 私人语音伙伴','Private voice companion for Windows'),
    intro:t('把本站向导「惠」带到桌面。她能朗读回信，也能在次日接着问起一件没聊完的小事。',
      'Hui brings this site’s guide to the desktop. She reads letters aloud and can pick up a conversation the next day.'),
    body:t('我设计了记忆和回访机制。用户逐条确认、修改或删除记忆，回访需单独授权，并避开免打扰时段。AI 实现的原型在本机用 faster-whisper 转写、Qwen3.5-9B 生成回复、VoxCPM2 合成语音。',
      'I designed per-memory approval, editing and deletion. Follow-ups require separate consent and respect quiet hours. AI integrated faster-whisper, Qwen3.5-9B and VoxCPM2 for on-device dialogue.')
  };
  const entries=[avatar,dialogue,storm,site,cel,voice];
  const more=['surf','panelroam','skylark'];
  const row=({title,time,role,intro,body,result,links})=>`<section class="cv-case">
    <div class="cv-title"><h4>${title}</h4><time>${time}</time></div>
    <div class="cv-meta"><small>${role}</small>${links?`<span>${links.join('')}</span>`:''}</div>
    <p>${intro}</p><p>${body}</p>${result?`<p>${result}</p>`:''}
  </section>`;
  return `<div class="cv-wrap">
    <div class="cv-rail"><span>${t('一页简历','One-page résumé')}</span>
      <button data-print-resume>${t('打印 / 存为 PDF','Print / Save PDF')} ↗</button></div>
    <article class="cv-sheet">
      <header class="cv-heading">
        <div><h2>${t('周恩泽','Enze Zhou')} <i>${t('Enze Zhou','周恩泽')}</i></h2>
        <p>${t('杜克大学 · 电子与计算机工程硕士在读','Duke University · MEng in Electrical and Computer Engineering')}</p></div>
        <address>${window.skylarkContact}${external('https://github.com/znzky04','github.com/znzky04')}</address>
      </header>
      <div class="cv-columns">
        <div class="cv-side">
          <div class="cv-education">
            <h3>${t('教育经历','Education')}</h3>
            <section><time>2026.08 – 2028.05 ${t('预计','expected')}</time>
              <h4>${t('杜克大学','Duke University')}</h4><p>${t('电子与计算机工程硕士（MEng）<br><span>机器学习与人工智能方向</span>','MEng in Electrical and Computer Engineering<br><span>Machine Learning &amp; AI</span>')}</p></section>
            <section><time>2022.09 – 2026.06</time>
              <h4>${t('西交利物浦大学','Xi’an Jiaotong-Liverpool University')}</h4>
              <p>${t('信息与计算科学学士','BSc in Information and Computing Science')}<br><span>GPA 3.5/4.0</span> · <span>IELTS 7.0</span></p></section>
          </div>
          <div class="cv-skills">
            <h3>${t('技术与工具','Skills & tools')}</h3>
            ${skills.map(([label,list])=>`<section><h4>${label}</h4><p>${list.replaceAll(', ',t('、',', '))}</p></section>`).join('')}
          </div>
          <nav class="cv-more" aria-label="${t('更多作品','More work')}">
            <h3>${t('更多作品','More work')}</h3>
            ${more.map(slug=>work(slug)).join('')}
          </nav>
        </div>
        <div class="cv-main">
          <h3>${t('实习经历','Experience')}</h3>${row(internship)}
          <h3>${t('项目经历','Selected projects')}</h3>${entries.map(row).join('')}
        </div>
      </div>
      <div class="cv-footer">${external(url,url.slice(8,-1))}</div>
    </article>
  </div>`;
};
