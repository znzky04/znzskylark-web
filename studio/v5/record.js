// Personal record. The jacket opens the biography and the vinyl plays the song.
(() => {
  'use strict';
  const hero=document.querySelector('.hero'),stage=hero.querySelector('.stage');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const pack=document.createElement('div');
  pack.className='album';
  pack.innerHTML=`
    <button type="button" class="jacket" data-go="bio" aria-label="揭开周恩泽的自述">
      <span class="binding"></span>
      <span class="print">
        <span class="type">Skylark</span>
        <span class="arc"></span>
        <img data-hui src="assets/hui-a.webp" draggable="false" alt="戴耳机的小雀惠">
        <span class="series">ENZE ZHOU <i></i> SIDE A</span>
        <span class="edition">Hui <b>&amp;</b><br>Skylark</span>
        <span class="bars"></span>
      </span><span class="foil-shine"></span>
    </button>
    <button class="vinyl" type="button" data-disc aria-label="播放唱片"><canvas aria-hidden="true"></canvas></button>`;
  stage.append(pack);
  const vinyl=pack.querySelector('.vinyl'),disc=vinyl.querySelector('canvas');
  const inks=['#b52619','#296d91','#a04825'];
  const names=['Nocturne','Skylark','Soundtrack'];
  vinyl.title='播放或暂停唱片';
  pack.querySelector('.jacket').title='打开自述';
  disc.width=disc.height=1400;
  const ctx=disc.getContext('2d');
  ctx.translate(700,700);
  const tau=Math.PI*2;
  const round=(r,color,stroke=0)=>{
    ctx.beginPath();ctx.arc(0,0,r,0,tau);
    if(stroke){ctx.strokeStyle=color;ctx.lineWidth=stroke;ctx.stroke()}
    else{ctx.fillStyle=color;ctx.fill()}
  };
  // Concentric run-out tracks, tiny record scratches and an offset paper label.
  round(698,'#09090d');
  let seed=89;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let r=685;r>254;r-=2.8){
    const lead=[671,576,450,333,280].some(t=>Math.abs(r-t)<5);
    if(!lead)round(r,'rgba(211,205,202,'+(.085+random()*.22)+')',.8+random()*.9);
    for(let a=0;a<3;a++){
      const angle=random()*tau;
      ctx.beginPath();ctx.arc(0,0,r,angle,angle+.08+random()*.28);
      ctx.lineWidth=random()*2;ctx.strokeStyle='rgba(224,216,186,'+(random()*.25)+')';ctx.stroke();
    }
  }
  for(const r of [691,695,699,244,239,273,682,570,566,443])round(r,'#e6d5b576',1.7);
  const label=i=>{
    round(226,inks[i%3]);round(217,'#ffde8e',3);round(204,'#f5d18a88',1);
    round(63,'#05040b40',3);round(20,'#f1c675');round(14,'#1f1113');
    ctx.fillStyle='#ffe1ae';ctx.textAlign='center';ctx.font='bold 38px Georgia';
    ctx.fillText('ZNZSKYLARK',0,-117);
    ctx.font='italic 30px Georgia';ctx.fillText(names[i%3],0,123);
    ctx.font='bold 23px Arial';ctx.fillText('0'+(i+1),144,8);ctx.fillText('33 ⅓',-144,8);
  };
  let current,slide;
  function change(){
    const music=window.skylarkAudio;
    const i=music.index;
    vinyl.setAttribute('aria-label',(music.playing?'暂停':'播放')+'唱片 · '+music.tracks[i].name);
    vinyl.setAttribute('aria-pressed',String(music.playing));
    if(i===current)return;
    if(current!=null&&!reduced.matches&&!hero.inert){
      slide?.cancel();
      slide=vinyl.animate([{translate:'0 0'},{translate:'-42% 0',offset:.38},{translate:'0 0'}],
        {duration:780,easing:'cubic-bezier(.38,.22,.13,1)'});
    }
    label(i);current=i;
  }
  change();
  document.addEventListener('musicchange',change);
  // Stop work in the inner pages and while the browser is hidden.
  let time=0,angle=-15,frame,stamp=0,px=0,py=0;
  function render(now){
    if(document.hidden||hero.style.visibility==='hidden')return;
    const fixed=reduced.matches;
    if(!fixed)frame=requestAnimationFrame(render);
    if(!fixed&&now-stamp<16)return;
    const dt=fixed?0:Math.min(.06,(now-stamp)/1000);
    stamp=now;time+=dt;
    const level=fixed?0:window.skylarkAudio?.level||0;
    const mx=fixed?0:parseFloat(hero.style.getPropertyValue('--mx'))||0;
    const my=fixed?0:parseFloat(hero.style.getPropertyValue('--my'))||0;
    px=fixed?0:px+(mx-px)*dt*4;
    py=fixed?0:py+(my-py)*dt*4;
    angle+=dt*(document.body.classList.contains('playing')?70+75*level:0);
    const breathe=fixed?0:Math.sin(time*.79);
    const rise=window.revealProgress||0;
    pack.style.transform='translateY('+(breathe*1.1-level*1.5)+'%) rotateZ('+(-9+px*3+breathe*.7)+'deg) rotateX('+(7-py*10+rise*17)+'deg) rotateY('+(15+px*14+breathe*4)+'deg)';
    disc.style.transform='rotate('+angle+'deg)';
    pack.style.setProperty('--tilt',(px*18+12*breathe)+'deg');
    pack.style.setProperty('--glare',(28+px*35+breathe*24)+'%');
  }
  function start(){cancelAnimationFrame(frame);stamp=0;render(performance.now())}
  document.addEventListener('visibilitychange',start);
  hero.addEventListener('coverchange',start);
  reduced.addEventListener('change',start);
  start();
})();