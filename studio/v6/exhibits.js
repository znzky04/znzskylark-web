// Read-only exhibits share the portfolio's zoom dialog, history and focus handling.
(() => {
  'use strict';
  const english = document.documentElement.lang === 'en';
  const t = (zh,en) => english ? en : zh;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // Thesis tables 5.1 and 5.2, mean API call times from text input, after ASR.
  const modes = [
    [t('常规异步','Standard async'), 2092.22, 4444.04],
    [t('中性表情','Neutral face'), 2063.45, 4277.97],
    [t('强制冲突','Forced conflict'), 1982.91, 4235.57],
    [t('传统同步','Synchronous'), 5455.67, 5455.83]
  ];
  function timing(index) {
    const [, face, voice] = modes[index];
    const lane = ([name, a, b]) => `<div class="x-lane">
      <div><b>${name}</b><span>${t('设置表情','Expression')} ${(a/1000).toFixed(2)} s</span><span>${t('播放指令','Play request')} ${(b/1000).toFixed(2)} s</span></div>
      <div class="x-line" aria-hidden="true"><i style="--on:${a/60}%;--off:${b/60}%"></i></div>
    </div>`;
    const lead = ((voice-face)/1000).toFixed(2);
    const note = t(
      `从文本进入主流程开始计时，不含语音识别。程序设置表情比发出语音播放指令平均早了 <b>${lead} 秒</b>。同步组的两次调用只差 0.16 毫秒，在图上几乎重合。`,
      `Timing starts with text input, after speech recognition. The expression call came <b>${lead} seconds</b> before the playback request on average. In the synchronous test, the two calls were just 0.16 ms apart.`
    );
    return `<div class="x-clocks">
      ${lane(modes[index])}${lane(modes[3])}
      <div class="x-scale" aria-hidden="true"><span>0 s</span><span>2 s</span><span>4 s</span><span>6 s</span></div>
    </div><div class="x-comment">${note}</div>`;
  }

  // Values come from the same TalkShow event records as the main case study.
  function responses(index, events) {
    const names = ['Cathy','Barbara','Dorothy','Edith','Florence'];
    const [action, ...deltas] = events[index];
    const barbara = 84 + deltas[1];
    const note = t(
      `假设 Barbara 原有 84 点，选择「${action}」后变成 <b>${barbara} 点</b>。若明天由她主导，${barbara>90?'超过 90 点会触发坏结局。':'分数仍在安全范围内。'}`,
      `Barbara starts at 84. “${action}” takes her to <b>${barbara}</b>. If she takes over tomorrow, ${barbara>90?'a score above 90 triggers a bad ending.':'her score is still within the safe range.'}`
    );
    return `<div class="x-votes">${deltas.map((change,n) => `<div>
      <span>${names[n]}</span>
      <i aria-hidden="true" style="--delta:${Math.abs(change)*5}%" class="${change<0?'x-down':''}"></i>
      <b>${change>0?'+':''}${change}</b>
    </div>`).join('')}</div><div class="x-comment">${note}</div>`;
  }

  // The actual cover graph (Cells). The two prompt fragments are literal excerpts.
  const paths = [
    [t('正向提示词','Prompt'),'prompt','20','CLIPTextEncode','positive',t('样图提示词里有一句 <b>four floating transparent glass square plates</b>，要画四块悬浮的方形玻璃。再让日光穿过玻璃，照到下一层山海。','The prompt includes <b>four floating transparent glass square plates</b>. Light passes through the glass to the mountains and water below.')],
    [t('负向提示词','Negative prompt'),'negative_prompt','21','CLIPTextEncode','negative',t('另一份描述里写了 <b>people, human, face</b> 和 <b>logo, words, text</b>。画面留给山海，人物和文字都尽量避开。','The negative prompt includes <b>people, human, face</b> and <b>logo, words, text</b>. The aim was to keep the scene free of figures and lettering.')],
    [t('画幅','Dimensions'),'width / height','30','EmptyLatentImage','latent_image',t('样图是 <b>1088 × 1088</b> 的方图。宽和高先决定初始画布的尺寸，再由采样器逐步画出玻璃与山。','The original image is a square, <b>1088 × 1088</b> pixels. The width and height set the canvas size before the sampler draws the glass and mountains.')],
    [t('种子','Seed'),'seed','40','KSampler','seed',t('样图的种子是 <b>613988</b>，决定起始噪声。采样器用 er_sde 走了 <b>28 步</b>，引导强度为 5。','Seed <b>613988</b> sets the starting noise. The er_sde sampler ran for <b>28 steps</b> with a guidance scale of 5.')]
  ];
  function route(index) {
    const [, param, node, kind, input, note] = paths[index];
    const middle = node==='40'?[]:[[node,kind]];
    const stops = [...middle,['40','KSampler'],['50','VAEDecode'],['60','SaveImage']];
    return `<div class="x-route">
      <div><b>${param}</b> <span>→</span> <b>40.${input}</b></div>
      <ol>${stops.map(([id,label])=>`<li><i>${id}</i><span>${label}</span></li>`).join('')}</ol>
    </div><div class="x-comment">${note}</div>`;
  }

  // A newly written example drawn from the first exhibit. Voice assignment follows
  // process_and_synthesize_dialogue in the original article-to-audio prototype.
  const lines = [
    [t('提问','Q'),t('程序从什么时候开始计时？','When does the clock start?')],
    [t('回答','A'),t('从文本进入主流程开始。常规异步测试里，程序平均在 2.09 秒时设置表情。','When the text reaches the main pipeline. In the standard async test, the program set the expression after 2.09 seconds on average.')],
    [t('追问','Q'),t('这时就会发出语音播放指令吗？','Did it request playback at the same time?')],
    [t('回答','A'),t('还要再等约 2.35 秒，程序才发出播放指令。','No. The playback request came about 2.35 seconds later.')]
  ];
  const edits = [
    [t('摘出原意','Extract'), [[t('原文摘意','Brief'),t('常规异步测试里，从文本进入主流程算起，程序平均在 2.09 秒时设置表情，在 4.44 秒时发出语音播放指令。','In the standard async test, the program set the expression at 2.09 seconds and requested playback at 4.44 seconds on average, measured from text input.')]], t('这两项数据来自虚拟人毕业设计。把它们放进同一句话里，先保留测量条件和两个时间点。','These figures come from my avatar thesis. I kept the test conditions and both timestamps in the same sentence.')],
    [t('分成问答','Dialogue'), lines, t('把时间差交给第二次追问。听众可以顺着对话理解两次调用的先后。','The follow-up question brings out the gap between the two calls. The listener can hear which event came first.')],
    [t('标记声部','Assign voices'), lines.map(([role,words])=>[role===t('回答','A')?'Male':'Female',words]), t('台本为本页新写。两种标签把提问和回答分给两个声部，按顺序接起来就能听出一问一答。','I wrote this example for the portfolio. Speaker labels route each line to a voice, so the questions and answers are easy to follow.')]
  ];
  function script(index) {
    return transcript(edits[index]);
  }
  function transcript([, lines, note]) {
    return `<div class="x-lines">${lines.map(([who,words])=>`<div><i>${who}</i><span>${words}</span></div>`).join('')}</div><div class="x-comment">${note}</div>`;
  }

  // Analytic signals, not experimental audio. At the middle sample A and B cancel.
  const tracks = [
    [t('混合声','Mixture'),'A + B','0.0',t('在竖线处，A 的波峰正好遇到 B 的波谷，两个值相加为零。左右两边仍然能看到起伏，抵消只发生在某些时刻。','At the marker, a peak in A meets a trough in B. They add up to zero. On either side, the mixture still moves.')],
    [t('原声 A','Source A'),'A','+0.6',t('沿着竖线看，第一条声轨此刻的采样值为 ＋0.6。它的波峰之间隔得较远，这条示意信号振动得比较慢。','At the marker, A has a value of +0.6. Its peaks are farther apart because A oscillates more slowly.')],
    [t('原声 B','Source B'),'B','−0.6',t('第二条声轨振动得更快，在竖线处恰好落到了 －0.6。仅凭混合声的一个零点，很难猜出两条原声各自的采样值。','B oscillates faster and reaches −0.6 at the marker. A zero in the mixture tells us very little about the individual samples.')]
  ];
  function waves(index) {
    const lanes = [1,2,0].map(n=>{
      const [, label, value] = tracks[n];
      const points = [];
      for (let x=0;x<=640;x++) {
        const t=(x-320)/640;
        const a=.6*Math.cos(16*Math.PI*t)*Math.exp(-8*t*t);
        const b=-.6*Math.cos(34*Math.PI*t)*Math.exp(-12*t*t);
        points.push(x+','+(46-35*[a+b,a,b][n]).toFixed(2));
      }
      return `<div class="x-wave ${n===index?'x-active':''}">
        <span>${label}</span>
        <svg viewBox="0 0 640 92" aria-hidden="true" preserveAspectRatio="none">
          <path d="M0 46H640 M320 0V92" stroke="var(--edge)" vector-effect="non-scaling-stroke"/>
          <polyline points="${points.join(' ')}" fill="none" stroke="currentColor" stroke-width="1.6" vector-effect="non-scaling-stroke"/>
          <circle cx="320" cy="${[46,25,67][n]}" r="5" fill="var(--hot)"/>
        </svg><span>${value}</span>
      </div>`;
    });
    return `<div class="x-waves" role="img" aria-label="${t('同一时刻，原声 A 的采样值为正 0.6，原声 B 为负 0.6，混合声为零','At the marker, A is +0.6, B is −0.6 and the mixture is zero')}">${lanes.join('')}</div><div class="x-comment">${tracks[index][3]}</div>`;
  }

  // Same-day retries from the local Reward Lab, shown without account data.
  const traces = [
    [t('请求','Request'), [[t('首次','Claim'),t('余额 1,000 → 1,100','Balance 1,000 → 1,100')],[t('重发','Retry'),t('同一天 · 同一请求号','Same day · Same request ID')]], t('两次发送，一次领取。对照两种模式，看看第二次发送后有几笔收入。','Two sends for one claim. Compare the number of credits after the retry.')],
    [t('故障','Fault'), [[t('首次','Claim'),t('入账 100 · 余额 1,100','Credit 100 · Balance 1,100')],[t('重发','Retry'),t('又入账 100 · 余额 1,200','Credit 100 again · Balance 1,200')]], t('流水多了一笔。相同请求号对应两笔收入，共增加了 200 枚金币。','Two credits share one request ID. The wallet gained 200 coins.')],
    [t('修复','Fixed'), [[t('首次','Claim'),t('入账 100 · 余额 1,100','Credit 100 · Balance 1,100')],[t('重发','Retry'),t('没有新入账 · 余额 1,100','No new credit · Balance 1,100')]], t('流水只有一笔。重发后余额不变，共增加了 100 枚金币。','One credit. The retry leaves the balance unchanged, for a total gain of 100 coins.')]
  ];

  // Values from the plugin's 1.0.0-rc.1 PRESETS. The preview is a local illustration.
  const presets = [
    [t('夜色玻璃','Night Glass'),'night','#b58cf0',.72,.35,0,
      t('沿用应用原来的文字排版。夜色玻璃保留了背景的色彩，回答下方垫一层半透明的底。','Night Glass keeps the host app’s typography. A translucent panel lets some of the wallpaper show through.')],
    [t('日间清透','Daylight'),'daylight','#5269c3',.45,.12,1.75,
      t('浅色模式下，日间清透把背景遮罩降到 12%，正文行距为 1.75 倍。','In light mode, Daylight reduces the background overlay to 12% and sets the line height to 1.75.')],
    [t('专注阅读','Focus'),'focus','#8b82bc',1,.85,1.9,
      t('背景遮罩升到 85%，玻璃强度调至最高，正文行距为 1.9 倍。','Focus uses an 85% background overlay, the strongest glass effect and a line height of 1.9.')]
  ];
  function preview(index) {
    const [,name,accent,glass,shade,spacing,note] = presets[index];
    return `<div class="x-reader" data-preset="${name}" style="--tint:${accent};--shade-level:${shade};--strength:${glass};--spacing:${spacing || 'normal'}">
      <div class="x-sample">
        <small>${t('一段试读','Reading sample')}</small>
        <div>${t('两个人同时说话，录音里只有一条声轨。把音量调低，两个人的声音都会变小。要听清其中一个人，还得先把声音分开。','Two people talk over each other on a single track. Turn the volume down and both voices get quieter. To hear just one speaker, we first need to separate the voices.')}</div>
      </div>
    </div>
    <div class="x-values">
      <span>${t('玻璃','Glass')} ${Math.round(glass*100)}%</span>
      <span>${t('遮罩','Overlay')} ${Math.round(shade*100)}%</span>
      <span>${t('行距','Line height')} ${spacing || t('默认','Default')}</span>
    </div><div class="x-comment">${note}</div>`;
  }

  const exhibits = [
    [t('对照四组实验时序','Compare the timings'),t('两次调用之间，隔了多久？','How far apart were the two calls?'),t('毕业论文表 5.1、5.2 的平均用时','Mean times from thesis tables 5.1 and 5.2'),modes.slice(0,3),timing],
    [t('比较四种回答','Compare four replies'),t('主持人拿你开玩笑时','When the host makes fun of you'),t('Persona Storm　/　脱口秀事件','Persona Storm / Talk show event'),null,responses],
    [t('追踪样图参数','Trace the image'),t('从参数到画面，经过了哪些节点？','Where does each setting go?'),t('样图生成记录　/　工作流节选','Sample image / Workflow excerpt'),paths,route],
    [t('翻阅双人台本','Read the script'),t('把实验结果念给人听','Speaking the results aloud'),t('论文对谈　/　改写示例','Paper to dialogue / Writing sample'),edits,script],
    [t('对照三条波形','Compare the waveforms'),t('声音为什么会抵消？','Why do the signals cancel out?'),t('SURF 2024　/　数学示意波形','SURF 2024 / Illustrative waveforms'),tracks,waves],
    [t('对照入账记录','Compare payouts'),t('一次领取，几笔入账？','One claim, how many credits?'),t('GameTrace AI　/　模拟账号','GameTrace AI / Simulated account'),traces,index=>transcript(traces[index])],
    [t('试读三种预设','Try the presets'),t('同一段话，三种读法','One paragraph, three presets'),t('Skylark　/　按原预设绘制的示意图','Skylark / Illustration based on the plugin presets'),presets,preview]
  ];
  if (window.panelroam) exhibits.push(window.panelroam.exhibit);

  function openExhibit(index, events) {
    const [, title, source, choices, render] = exhibits[index];
    const box = document.querySelector('#pages .enlargement');
    const dialog = box.closest('dialog');
    dialog.setAttribute('aria-labelledby','x-title');
    box.innerHTML = `<div class="x-content">
      <span class="x-source">${source}</span><h2 id="x-title">${title}</h2>
      <div class="x-options" role="group" aria-label="${t('切换图版内容','Choose a view')}">${(choices || events).map(([label]) => `<button type="button">${label}</button>`).join('')}</div>
      <div class="x-figure" aria-live="polite"></div>
    </div>`;
    const buttons = Array.from(box.querySelectorAll('.x-options button'));
    const figure = box.querySelector('.x-figure');
    function show(selected) {
      buttons.forEach((b,n) => b.setAttribute('aria-pressed',String(selected===n)));
      figure.innerHTML = render(selected,events);
      if (!reduced.matches) {
        figure.firstElementChild.animate([{opacity:.6,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:260,easing:'ease-out'});
      }
    }
    buttons.forEach((button,n) => {
      button.addEventListener('click',()=>show(n));
      button.addEventListener('keydown',e=>{
        if (e.altKey || e.ctrlKey || e.metaKey || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
        e.preventDefault();
        const next = (n + (e.key==='ArrowRight'?1:-1) + buttons.length) % buttons.length;
        buttons[next].focus();
        show(next);
      });
    });
    show(0);
    function cleanup() {
      // A newer dialog can be open when an earlier close event is dispatched.
      if (dialog.open && box.contains(figure)) return;
      dialog.removeEventListener('close',cleanup);
      figure.closest('.x-content')?.remove();
      if (!box.querySelector('.x-content')) dialog.removeAttribute('aria-labelledby');
    }
    dialog.addEventListener('close',cleanup);
    dialog.showModal();
    box.scrollTop = 0;
  }

  window.mountExhibit = (index, _part, events) => {
    const mount = document.querySelector('#pages .case-art');
    let open = mount.querySelector('[data-exhibit]');
    if (open?.dataset.exhibit === String(index)) return;
    if (!open) {
      open = document.createElement('button');
      open.type = 'button';
      open.setAttribute('aria-haspopup','dialog');
      mount.append(open);
    }
    open.dataset.exhibit = String(index);
    open.innerHTML = `<span>${exhibits[index][0]}</span><span aria-hidden="true">↗</span>`;
    open.onclick = ()=>openExhibit(index,events);
  };
})();
