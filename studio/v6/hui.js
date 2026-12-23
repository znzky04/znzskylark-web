// The same preview dialog works directly and inside the studio frame.
(() => {
  const {en,t}=window.edition;
  const hero=document.querySelector('main.hero');
  let box,frame,opener;
  window.openHui=function openHui(trigger){
    if(box?.open)return;
    opener=trigger;
    if(!box){
      box=document.createElement('dialog');
      box.className='hui-room';
      box.setAttribute('aria-label',t('惠的试镜间','Megumi’s studio'));
      frame=document.createElement('iframe');
      frame.title=t('惠 · 立绘、动态试镜与唱片封面','Megumi · Portraits and album cover');
      box.append(frame);document.body.append(box);
      box.addEventListener('close',()=>{
        frame.removeAttribute('src');
        hero.dispatchEvent(new Event('coverchange'));
        opener?.focus({preventScroll:true});
      });
    }
    frame.src=(en?'casting.html?lang=en':'casting.html')+(trigger?.id==='pet-face'?'#b':'');
    box.showModal();hero.dispatchEvent(new Event('coverchange'));
  };
  window.addEventListener('message',e=>{
    if(box?.open&&e.source===frame.contentWindow&&e.data?.type==='skylark-close')box.close();
  });
  window.addEventListener('popstate',()=>{if(box?.open)box.close()});
})();
