// Read-only exhibits share the portfolio's zoom dialog, history and focus handling.
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // Thesis tables 5.1 and 5.2, mean milliseconds since input.
  const modes = [
    ['常规异步', 2092.22, 4444.04],
    ['平淡语气', 2063.45, 4277.97],
    ['情绪冲突', 1982.91, 4235.57],
    ['传统同步', 5455.67, 5455.83]
  ];
  function timing(index) {
    const [, face, voice] = modes[index];
    const lane = ([name, a, b]) => `<div class="x-lane">
      <div><b>${name}</b><span>表情 ${(a/1000).toFixed(2)} s</span><span>语音 ${(b/1000).toFixed(2)} s</span></div>
      <div class="x-line" aria-hidden="true"><i style="--on:${a/60}%;--off:${b/60}%"></i></div>
    </div>`;
    return `<div class="x-clocks">
      ${lane(modes[index])}${lane(modes[3])}
      <div class="x-scale" aria-hidden="true"><span>0 s</span><span>2 s</span><span>4 s</span><span>6 s</span></div>
    </div><div class="x-comment">这组实验里，表情比声音早了 <b>${((voice-face)/1000).toFixed(2)} 秒</b>。同步组的两次触发只差 0.16 毫秒，在图上几乎重合。</div>`;
  }

  // Values come from the same TalkShow event records as the main case study.
  function responses(index, events) {
    const names = ['Cathy','Barbara','Dorothy','Edith','Florence'];
    const [action, ...deltas] = events[index];
    const barbara = 84 + deltas[1];
    return `<div class="x-votes">${deltas.map((change,n) => `<div>
      <span>${names[n]}</span>
      <i aria-hidden="true" style="--delta:${Math.abs(change)*5}%" class="${change<0?'x-down':''}"></i>
      <b>${change>0?'+':''}${change}</b>
    </div>`).join('')}</div><div class="x-comment">假设 Barbara 原有 84 点，选择「${action}」后变成 <b>${barbara} 点</b>。若明天由她主导，${barbara>90?'超过 90 点会触发坏结局。':'分数仍在安全范围内。'}</div>`;
  }

  // Comfy Workbench registry and anima.standard.v1.json. Only the selected branch is shown.
  const paths = [
    ['正向提示词','prompt','20','CLIPTextEncode','positive','把画面描述转成条件，告诉采样器希望画面里出现什么。'],
    ['负向提示词','negative_prompt','21','CLIPTextEncode','negative','另一份文字条件单独传入，告诉采样器要避开什么。'],
    ['画幅','width / height','30','EmptyLatentImage','latent_image','宽和高决定初始画布的尺寸。作品页的两组构图示例都用 832 × 1216。'],
    ['种子','seed','40','KSampler','seed','种子直接传给采样器，决定初始噪声。比较构图时，可以固定这个值。']
  ];
  function route(index) {
    const [, param, node, kind, input, note] = paths[index];
    const middle = node==='40'?[]:[[node,kind]];
    const stops = [...middle,['40','KSampler'],['50','VAEDecode'],['60','SaveImage']];
    return `<div class="x-route">
      <div><b>${param}</b> <span>→</span> <b>40.${input}</b></div>
      <ol>${stops.map(([id,label])=>`<li><i>${id}</i><span>${label}</span></li>`).join('')}</ol>
    </div><div class="x-comment">${note} 图中只列出与这个参数相关的节点。</div>`;
  }

  // A newly written example drawn from the first exhibit. Voice assignment follows
  // process_and_synthesize_dialogue in the original article-to-audio prototype.
  const edits = [
    ['摘出原意', [['原文摘意','异步模式下，表情平均在 2.09 秒触发，语音平均在 4.44 秒开始播放。']], '这两项数据来自虚拟人毕业设计。把它们放进同一句话里，先保留测量条件和两个时间点。'],
    ['分成问答', [['提问','跟她说完话，要等多久才能看到回应？'],['回答','异步测试里，平均过了 2.09 秒，表情就变了。'],['追问','这时已经能听到她说话了吗？'],['回答','还要再等约 2.35 秒，才能听到声音。']], '把时间差交给第二次追问。听众可以顺着对话理解表情和语音的先后。'],
    ['标记声部', [['Female','跟她说完话，要等多久才能看到回应？'],['Male','异步测试里，平均过了 2.09 秒，表情就变了。'],['Female','这时已经能听到她说话了吗？'],['Male','还要再等约 2.35 秒，才能听到声音。']], '原型按标签把台词分给 Rachel 和 Adam，再按顺序拼接语音。台本为本页新写。']
  ];
  function script(index) {
    const [, lines, note] = edits[index];
    return `<div class="x-lines">${lines.map(([who,words])=>`<div><i>${who}</i><span>${words}</span></div>`).join('')}</div><div class="x-comment">${note}</div>`;
  }

  const exhibits = [
    ['对照四组实验时序','表情和声音之间，隔了多久？','毕业论文表 5.1、5.2 的平均用时',modes.slice(0,3),timing],
    ['比较四种回答','主持人拿你开玩笑时','Persona Storm　/　脱口秀事件',null,responses],
    ['追踪绘图参数','一个参数走过哪些节点？','Anima Standard　/　工作流局部',paths,route],
    ['翻阅双人台本','把实验结果念给人听','论文对谈　/　改写示例',edits,script]
  ];

  function openExhibit(index, events) {
    const [, title, source, choices, render] = exhibits[index];
    const box = document.querySelector('#pages .enlargement');
    const dialog = box.closest('dialog');
    dialog.setAttribute('aria-labelledby','x-title');
    box.innerHTML = `<div class="x-content">
      <span class="x-source">${source}</span><h2 id="x-title">${title}</h2>
      <div class="x-options" role="group" aria-label="切换图版内容">${(choices || events).map(([label]) => `<button type="button">${label}</button>`).join('')}</div>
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
