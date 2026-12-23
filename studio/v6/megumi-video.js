// Verify actual alpha decoding: some browsers report VP9 support but display black rectangles.
(() => {
  const base='assets/megumi/';
  function player(src){
    const v=document.createElement('video');
    v.playsInline=true;v.muted=true;v.defaultMuted=true;v.preload='auto';
    v.disablePictureInPicture=true;v.disableRemotePlayback=true;
    v.setAttribute('aria-hidden','true');v.src=src;
    return v;
  }
  const probe=document.createElement('video');
  let capable=false;
  if(probe.canPlayType('video/webm; codecs="vp9"')&&!navigator.connection?.saveData){
    probe.muted=true;probe.playsInline=true;
    // loadeddata alone can still yield an all-clear canvas on Chrome.
    probe.onloadedmetadata=()=>{probe.currentTime=.12};
    probe.onseeked=()=>{
      try{
        const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
        ctx.drawImage(probe,0,0);
        const rgba=ctx.getImageData(0,8,16,1).data;
        capable=rgba[3]<10&&rgba[63]>245;
      }catch{/* Use the illustrated sequence on restrictive browsers. */}
    };
    // A 16 × 16 clip, left half clear and right half opaque.
    probe.src='data:video/webm;base64,GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAAKMEU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHYTbuMU6uEElTDZ1OsggEpTbuMU6uEHFO7a1OsggJ27AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsirXsYMPQkBNgI1MYXZmNjIuMTIuMTAyV0GNTGF2ZjYyLjEyLjEwMkSJiEBywAAAAAAAFlSua8yuAQAAAAAAAEPXgQFzxYgQYTLCRqHWWZyBACK1nIN1bmSIgQCGhVZfVlA5g4EBI+ODhAX14QDglLCBELqBEJqBAlPAgQFVsIRVuYEBElTDZ0CAc3OgY8CAZ8iaRaOHRU5DT0RFUkSHjUxhdmY2Mi4xMi4xMDJzc9pjwItjxYgQYTLCRqHWWWfIpUWjh0VOQ09ERVJEh5hMYXZjNjIuMjguMTAyIGxpYnZweC12cDlnyKFFo4hEVVJBVElPTkSHkzAwOjAwOjAwLjMwMDAwMDAwMAAfQ7Z1QMHngQCg1qGngQAAAIJJg0IAAPAA9gA4JBwYDgAAICAATIf///xFg////4yNG9QAdaGqpqjugQGlo4JJg0IAAPAA9gA4JBwYDgAAICAATIf///0omP///+bhCN6goLGhk4EAZACGAECSnABGAAADIAAAQkB1oZamlO6BAaWPhgBAkpwARgAAAyAAAEJA+4GcoLGhk4EAyACGAECSnABFAAADIAAAQkB1oZamlO6BAaWPhgBAkpwARQAAAyAAAEJA+4GcHFO7a5G7j7OBALeK94EB8YIBr/CBAw==';
  }
  window.megumiProjector=(root,face,reduce)=>{
    const clips=new Map();
    let current=null,strip,scheduled=0,hold=0,opening=false;
    const started=new Set();
    const movies=['hop','wave','groove','walk','nap','peek'];
    // Keep only the active fallback in memory. On a slow connection the
    // original full-size keys can play until the finer strip has decoded.
    function prepare(name){
      if(strip?.name===name)return;
      const image=new Image(),job=strip={name};
      image.src=base+name+'.webp';
      image.decode().then(()=>{if(image.naturalWidth===1680)job.image=image})
        .catch(()=>{if(strip===job)strip=null});
    }
    function warm(name){
      if(!movies.includes(name)||reduce.matches)return;
      if(!capable){prepare(name);return}
      if(!clips.has(name))clips.set(name,player(base+name+'.webm'));
      return clips.get(name);
    }
    function stop(){
      if(!current)return;
      const v=current;
      v.oncanplay=null;
      current=null;cancelAnimationFrame(scheduled);v.pause();v.remove();
      delete root.dataset.clip;
    }
    function begin(name){
      stop();
      const v=warm(name);
      if(!v)return;
      if(v.error){prepare(name);return}
      // Cover the first decoder warm-up with the matching in-between frames.
      opening=!started.has(name);
      if(opening)prepare(name);
      current=v;hold=0;
      face.append(v);
      if(v.currentTime)v.currentTime=0;
      function ready(){
        v.oncanplay=null;
        // Present the neutral opening pose for a paint before advancing.
        if(current===v)scheduled=requestAnimationFrame(()=>{scheduled=requestAnimationFrame(start)});
      }
      function start(){
        if(current!==v)return;
        v.play().catch(()=>{if(current===v&&v.paused){stop();prepare(name)}});
      }
      // Give the decoder its first frame before running the playback clock.
      if(v.readyState<3)v.oncanplay=ready;
      else ready();
    }
    function preparing(ms){
      if(!current||current.currentTime>0||hold>=95)return false;
      hold+=ms;return true;
    }
    function show(name,ms){
      // If loading stalls, finish on the same clock. A late video must not
      // restart a move already being painted from its frame strip.
      if(current?.ended){stop();return}
      if(current&&reduce.matches){stop();return}
      if(current&&(current.error||Math.abs(ms-1000*current.currentTime)>(current.currentTime>0?75:135))){
        stop();prepare(name);
      }
      const v=current;
      if((!v||opening&&ms<200)&&!reduce.matches&&strip?.name===name&&strip.image){
        const last=Math.round(window.huiPerformance.lengths[name]*.03)-1;
        // On decoder warm-up the painted strip and decoded video share one clock.
        const at=v?.currentTime>0?v.currentTime*1000:ms;
        const index=Math.min(last,Math.floor(at*.03));
        return {image:strip.image,index,key:name+'-'+index};
      }
      if(v&&!v.paused&&!v.seeking&&v.currentTime>.01&&v.readyState>=2){
        started.add(name);
        opening=false;
        if(root.dataset.clip!==name)root.dataset.clip=name;
        return true;
      }
    }
    return {warm,begin,preparing,show,stop};
  };
})();
