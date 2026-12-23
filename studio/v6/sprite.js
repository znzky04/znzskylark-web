// Each cell contains one complete, registered drawing from the local ComfyUI session.
(() => {
  const main='b0 low shut wink wavea ready bend rise pop b2 reach b5 hi waveb lift hang step0 step1 step2 beat0 b4 beat1 beat2 peek0 peek1 peek2 lean cuddle seat b3 snooze dangle tuck march tired rock tune mid1 mid2 salute4 mid6 mid3 salute2 mid4 salute3 mid3W salute2W mid4W dip crouch trailingL driftL driftR trailingR'.split(' ');
  const extra='arc1 arc2 arc3 arc4 arc5 arc6 arc7 soft load sink left1 left3 right1 right3'.split(' ');
  const substitute='mid1 mid2 salute4 mid6 mid3 mid4 mid6 ready dip crouch hang driftL hang driftR'.split(' ');
  const bridges='midA midB midC ear joy secret rubB rubC'.split(' ');
  const spare='b0 b0 beat0 beat0 b0 b0 low low'.split(' ');
  const width=336,height=384;
  async function atlas(src,cols,count,w=width,h=height){
    const img=new Image();
    img.src=src;
    await img.decode();
    if(img.naturalWidth!==w*cols||img.naturalHeight!==h*Math.ceil(count/cols))throw Error('Incompatible Megumi sheet');
    return img;
  }
  let primary,secondary,contact,bridging;
  window.createHuiSprite=async canvas=>{
    // Start both downloads together. The first atlas alone is sufficient for a slow connection.
    primary??=atlas('assets/hui-frames.webp',6,main.length);
    secondary??=atlas('assets/megumi/drag.webp',5,extra.length).catch(()=>null);
    bridging??=atlas('assets/megumi/bridges.webp',4,bridges.length).catch(()=>null);
    const sheet=await primary;
    let poses=null;
    bridging.then(img=>{poses=img});
    let more=null,touch=null;
    if(canvas.closest('#pet-face')){
      secondary.then(img=>{more=img});
      contact??=atlas('assets/megumi/touch.webp',8,48,252,288).catch(()=>null);
      contact.then(img=>{touch=img});
    }else [more,poses]=await Promise.all([secondary,bridging]);
    // Downsample once in high quality for small, low-density screens.
    const compact=canvas.closest('#pet-face')&&innerWidth<700&&devicePixelRatio<1.5;
    canvas.width=compact?168:width;canvas.height=compact?192:height;
    const pen=canvas.getContext('2d');
    pen.imageSmoothingQuality='high';
    if(compact)pen.scale(.5,.5);
    let shown,lastX=0,lastY=0;
    return (name,x=0,y=0,sample)=>{
      // Every tile is a complete drawing. The video fallback includes travel.
      const interactive=typeof sample==='number';
      const image=interactive?touch:sample?.image;
      if(image&&!interactive)x=y=0;
      if(x!==lastX||y!==lastY){
        canvas.style.translate=x||y?(100*x/width)+'% '+(100*y/height)+'%':'';
        lastX=x;lastY=y;
      }
      const bridge=bridges.indexOf(name);
      if(bridge>=0&&!poses&&!image)name=spare[bridge];
      const key=image?(interactive?'touch-'+sample:sample.key):name;
      if(shown===key)return;
      if(image){
        const i=interactive?sample:sample.index,small=interactive||sample.touch;
        const cols=small?8:10,w=small?252:168,h=small?288:192;
        pen.clearRect(0,0,width,height);
        pen.drawImage(image,i%cols*w,Math.floor(i/cols)*h,w,h,0,0,width,height);
        canvas.dataset.frame=name;
        canvas.dataset.sample=shown=key;
        return;
      }
      delete canvas.dataset.sample;
      const second=extra.indexOf(name),use=second>=0&&more,added=bridge>=0&&poses;
      const cols=added?4:use?5:6,index=added?bridge:use?second:main.indexOf(second>=0?substitute[second]:name);
      if(index<0)return;
      pen.clearRect(0,0,width,height);
      pen.drawImage(added?poses:use?more:sheet,index%cols*width,Math.floor(index/cols)*height,width,height,0,0,width,height);
      canvas.dataset.frame=shown=name;
    };
  };
  Object.assign(window.createHuiSprite,{main,extra,bridges});
})();
