// A typeset CV with links into the same portfolio, available in both languages.
window.renderResume=function renderResume(projects) {
  const {t}=window.edition;
  const entries=[
    ['character','2025–26','Unity · C# · OVRLipSync',
      '将对话、语音合成与面部动画接入 Unity。让角色在语音合成期间先作出表情，再用音频驱动口型。',
      'Connected dialogue, speech synthesis and facial animation in Unity. Triggered expressions during synthesis and drove lip sync from the audio.'],
    ['workbench','2026','Python · FastAPI · ComfyUI',
      '动漫角色试稿工具。固定底模、画幅和种子，对照细节提示词与 LoRA 的四种组合，回看每张图的生成参数。',
      'Anime character workbench for comparing four prompt and LoRA combinations with the same model, size and seed. Saves settings for each image.'],
    ['dialogue','2025','Python · LLM · TTS',
      '将研究文章改写为多角色台本，分段合成语音，检查各角色的观点、原文限定条件与语段衔接。',
      'Adapted research articles into multi-speaker scripts, synthesized each turn and checked speaker consistency, qualifications and transitions.'],
    ['surf','2024','Python · PyTorch · Asteroid',
      '参与音频源分离研究。生成混合音频及对应的独立参考声轨，用于训练和比较分离结果。',
      'Prepared audio mixtures and isolated reference tracks for training and evaluating source separation models in a summer research project.'],
    ['skylark','2026','JavaScript · CSS',
      '制作 DeepSeek Harness 主题插件，提供阅读排版和壁纸设置。在独立 Web 环境离线验证安装和设置流程。',
      'Created a DeepSeek Harness theme with adjustable reading layouts and wallpaper. Verified offline installation and settings in an isolated web profile.'],
    ['panelroam','2026',t('双人课程项目','Two-person course project'),
      '为双语动漫目录命名，选定纸本杂志风格。测试榜单翻页、筛选和排序说明，并根据结果提出修改。',
      'Named PANELROAM and chose a print magazine layout. Tested chart pagination, filters and ranking labels, then proposed changes.'],
    ['storm','2024','Unity · C# · Game Jam',
      '参与多人限时游戏开发，负责部分事件逻辑，并参与玩法策划、界面、音乐和音效制作。',
      'Implemented event logic and contributed to game design, UI, music and sound effects in a team game jam.']
  ];
  const row=([slug,year,stack,zh,eng])=>{
    const project=projects.find(p=>p.slug===slug);
    if(!project)return '';
    return `<section class="cv-case"><div><button data-resume-work="${slug}">${project.title}<span aria-hidden="true"> ↗</span></button>
      <time>${year}</time></div><small>${stack}</small><p>${t(zh,eng)}</p></section>`;
  };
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
          <section><time>2026.08 — 2028.05 ${t('预计','expected')}</time>
            <h4>${t('杜克大学','Duke University')}</h4><p>${t('电子与计算机工程硕士在读<br>机器学习与人工智能方向','MEng in Electrical and Computer Engineering<br>Machine Learning &amp; AI')}</p></section>
          <section><time>2022.09 — 2026.06</time>
            <h4>${t('西交利物浦大学','Xi’an Jiaotong-Liverpool University')}</h4><p>${t('信息与计算科学本科','BSc in Information and Computing Science')}</p></section>
          <h3>${t('技术与工具','Skills & tools')}</h3>
          <h4>${t('开发','Development')}</h4><p>Python · C# · JavaScript<br>Unity · FastAPI</p>
          <h4>${t('机器学习与音频','ML & audio')}</h4><p>PyTorch · Asteroid<br>OVRLipSync · TTS</p>
          <h4>${t('生成式工具','Generative tools')}</h4><p>ComfyUI · MCP</p>
        </div>
        <div class="cv-main"><h3>${t('项目与研究','Projects & research')}</h3>
          ${entries.map(row).join('')}
        </div>
      </div>
    </article>
  </div>`;
};
