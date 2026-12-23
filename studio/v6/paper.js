// A manuscript read by two speakers. The cues adapt one of Enze's own projects.
(() => {
  const {en,t}=window.edition;
  const demo=document.querySelector('.paper-demo');
  const lines=en?[
    ['A reply carries an emotion.','What happens to the words?','They go to a speech synthesizer.'],
    ['The face can respond first.','Even before the voice is ready?','Yes. I can set the expression while I wait.'],
    ['Audio drives the mouth.','Is that the same as a smile?','No. The audio controls the lip movements.']
  ]:[
    ['回答里带着情绪。','那回答的文字呢？','交给语音合成器，把它读出来。'],
    ['角色先有了表情。','声音还没好，她就能笑吗？','能，等语音合成时就可以切换表情。'],
    ['音频用来驱动口型。','那嘴巴怎么跟上每个字？','用合成好的语音来带动嘴唇开合。']
  ];
  const wave=Array.from({length:74},(_,i)=>{
    const h=1+Math.pow(Math.sin(i*.137),2)*(.4+.6*Math.abs(Math.cos(i*1.74)))*21;
    return '<path d="M'+(102+i*4)+' '+(-h)+'v'+(2*h)+'"/>';
  }).join('');
  const leaves=Array.from({length:11},(_,i)=>'<path transform="translate(0 '+(i*2)+')" d="M240 168Q173 119 97 142L64 253Q166 241 240 278Q314 241 416 253L383 142Q307 119 240 168Z"/>').join('');
  demo.innerHTML=`
    <div class="folio-figure">
    <svg class="folio-ink" viewBox="0 0 480 329" aria-hidden="true">
      <defs>
        <radialGradient id="ink-halo"><stop stop-color="#c64820"/><stop offset="1" stop-color="#45131a" stop-opacity=".1"/></radialGradient>
        <linearGradient id="ink-page"><stop stop-color="#b43a20"/><stop offset=".3" stop-color="#802421"/><stop offset=".5" stop-color="#3e1419"/><stop offset=".8" stop-color="#84221c"/><stop offset="1" stop-color="#cc5529"/></linearGradient>
        <linearGradient id="gilt"><stop stop-color="#cc7240"/><stop offset=".5" stop-color="#fff5b7"/><stop offset="1" stop-color="#d87c45"/></linearGradient>
        <g id="desk-mic" fill="#481419" stroke="#ffcb7c" stroke-width="1.7">
          <path d="M-6 52h12l1 50 22 9q7 4 0 7h-58q-6-3 0-7l22-9Z"/>
          <path d="M-31 112h62M-7 101H7M-8 95H8M-6 85H6M-2 59v33"/>
          <g transform="rotate(19)">
            <rect x="-25" y="-54" width="50" height="90" rx="23" fill="url(#gilt)"/>
            <rect x="-19" y="-49" width="38" height="79" rx="18" fill="#45141b"/>
            ${Array.from({length:9},(_,i)=>'<path d="M-19 '+(-34+i*7)+'h38" stroke-width="3"/>').join('')}
            <path d="M0-49V29" stroke-width="6"/>
          </g>
          <path d="M-36-9v25C-36 70 36 70 36 16V-9h-6v25C30 60-30 60-30 16V-9Z"/>
          <circle cx="0" cy="0" r="6" fill="#e2542b"/>
        </g>
      </defs>
      <circle cx="240" cy="176" r="169" fill="url(#ink-halo)"/>
      <g fill="none" stroke="url(#gilt)">
        <path d="M74 207a167 167 0 1 1 332 0" opacity=".67"/>
        <path d="M80 207a161 161 0 1 1 320 0" stroke-dasharray="1 4" stroke-width="4"/>
        <path d="M25 184H455M43 195H437M5 202H475" opacity=".3"/>
        <path d="M214 34h18l8-8 8 8h18M240 26v16M231 34h18"/>
        <g transform="translate(0 72)" class="ink-wave" stroke-width="2.3">${wave}</g>
        <g fill="#5e1d1c" stroke="#d28650" stroke-width=".81">${leaves}</g>
        <path d="M240 161Q180 110 102 137L64 253Q166 241 240 278Q314 241 416 253L378 137Q300 110 240 161Z" fill="url(#ink-page)" stroke-width="2"/>
        <path d="M240 161V278M240 154Q175 91 112 127M240 154Q305 91 368 127"/>
        <path d="M110 202Q210 282 240 278Q270 282 370 202" opacity=".35"/>
        <path d="M221 271l-5 48 9-7 7 11 1-47" fill="#c53c20"/>
        <g class="ink-mic-a"><use href="#desk-mic" transform="translate(65 169) scale(.8)"/></g>
        <g class="ink-mic-b"><use href="#desk-mic" transform="translate(415 169) scale(-.8 .8)"/></g>
      </g>
    </svg>
    <div class="folio-lines" aria-label="${t('选一句改写示例','Pick a line')}">
      <small>${t('原文节选 · 示意','Source · Example')}</small>
      ${lines.map(([sentence],i)=>'<button data-cue-tab="'+i+'"><i>0'+(i+1)+'</i>'+sentence+'</button>').join('')}
    </div>
    </div>
    <div class="folio-script" role="status" aria-live="polite">
      <div><b>A</b><span></span></div><div><b>B</b><span></span></div>
    </div>`;
  const buttons=[...demo.querySelectorAll('[data-cue-tab]')];
  function cue(i){
    demo.dataset.cue=i;
    buttons.forEach((el,n)=>el.setAttribute('aria-pressed',String(n===i)));
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    demo.querySelectorAll('.folio-script span').forEach((el,n)=>{
      el.textContent=lines[i][n+1];
      el.getAnimations().forEach(a=>a.cancel());
      if(!reduced)el.animate([{opacity:0,transform:'translate(0,5px)'},{opacity:1,transform:'none'}],{duration:330,delay:180*n,fill:'backwards'});
    });
    if(!reduced)demo.querySelectorAll('.ink-mic-a,.ink-mic-b').forEach((el,n)=>{
      el.getAnimations().forEach(a=>a.cancel());
      el.animate([{filter:'none'},{filter:'drop-shadow(0 0 7px #ffb866)'},{filter:'none'}],{duration:630,delay:n*360});
    });
  }
  buttons.forEach((b,i)=>{
    b.onclick=()=>cue(i);
    b.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)||e.altKey||e.metaKey)return;
      e.preventDefault();
      const next=(i+(['ArrowUp','ArrowLeft'].includes(e.key)?2:1))%3;
      cue(next);buttons[next].focus({preventScroll:true});
    };
  });
  cue(0);
})();
