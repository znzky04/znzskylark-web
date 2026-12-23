// Studio microphone. Radiused ribs, woven steel, suspension yoke and a stamped maker's seal.
(() => {
  'use strict';
  const T = window.THREE, canvas = document.getElementById('art');
  const fallback = () => window.artFallback?.();
  if (!canvas || !T) return fallback();
  let renderer;
  try {
    const gl = canvas.getContext('webgl2', { alpha:true, antialias:true, powerPreference:'high-performance' });
    if (!gl) return fallback();
    renderer = new T.WebGLRenderer({canvas, context:gl, alpha:true, antialias:true});
  } catch { return fallback(); }
  renderer.setClearColor(0x000000,0);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(30,1,.2,34);
  const mount = new T.Group(), capsule = new T.Group();
  scene.add(mount);
  mount.add(capsule);
  const {sin,cos,PI,sqrt,abs,max,min}=Math, tau=2*PI;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const energy={value:0};
  // Analytic softboxes and strip lights keep the metal lively as the head rotates.
  // Lighting remains in eye space. The machining and weave stay on the object's surface.
  const vertexShader=`
    varying vec3 N, V, P;
    varying vec2 st;
    void main(){
      vec4 eye=modelViewMatrix*vec4(position,1.);
      V=-eye.xyz;
      P=position;
      N=normalMatrix*normal;
      st=uv;
      gl_Position=projectionMatrix*eye;
    }`;
  const fragmentShader=`
    varying vec3 N,V,P;
    varying vec2 st;
    uniform vec3 tint;
    uniform float type, grit, power;
    uniform sampler2D label;
    float strip(float x, float center, float radius, float blur){
      return 1.-smoothstep(radius, radius+blur, abs(x-center));
    }
    float rnd(vec2 q){return fract(52.982*fract(dot(q,vec2(.06711,.005838))));}
    void main(){
      vec3 n=normalize(N), v=normalize(V);
      if(!gl_FrontFacing) n=-n;
      vec3 r=reflect(-v,n);
      float facing=clamp(dot(n,v),0.,1.);
      float edge=pow(1.-facing,3.);
      float h=r.y+.13*r.z+.05*r.x;
      float u=r.x+.07*r.z-.14*r.y;
      float front=smoothstep(-.92,.02,r.z);
      float scratch=(rnd(vec2(floor(P.y*420.),floor(P.z*15.)))-.5)*grit;
      float key=strip(u+.27*h,-.56,.112,.19)*front;
      float key2=strip(u-.11*h,.52,.053,.08)*front;
      float silk=strip(h,.53,.114,.23);
      float bounce=strip(h,-.55,.052,.13);
      float sheen=strip(u+.31*h,-.24,.019,.024)*front;
      float seam=strip(h,.745,.008,.041);
      float red=strip(r.x+.17*r.y,.81,.16,.25)*(1.-.73*front);
      float amber=strip(r.x+.12*r.z,-.79,.12,.15);
      vec3 warm=vec3(1.,.10,.031);
      vec3 lamp=vec3(1.,.89,.76);
      vec3 base=tint;
      float sparkle=.045*rnd(gl_FragCoord.xy)-.022;
      if(type==3.){
        // Baked antialiased wire intersections are mip-filtered at phone sizes.
        vec3 thread=texture2D(label,st).rgb;
        float rib=abs(fract((P.y+.923)/.264+.5)-.5);
        float occlusion=smoothstep(.19,.50,rib);
        float spine=smoothstep(.13,.265,abs(P.x));
        vec3 mesh=thread*(.05+.31*key+.18*silk+.24*amber+.19*facing);
        mesh+=thread*warm*(.54*red+.36*power);
        gl_FragColor=vec4(mesh*(.54+.46*occlusion)*(.64+.36*spine)+sparkle*.35,1.);
        return;
      }
      if(type==4.) {
        vec3 ink=texture2D(label,st).rgb;
        gl_FragColor=vec4(ink*(.84+.29*key+.18*silk)+.04*key+sparkle,1.);
        return;
      }
      vec3 env=vec3(.07+.30*smoothstep(-.47,.65,h)+.079*front);
      env+=lamp*(.88*key+.45*silk+.36*amber+.1*bounce);
      env+=vec3(1.,.95,.89)*(1.19*key2+.57*sheen+.72*seam+.068*strip(h,-.12,.14,.22));
      env+=warm*(.98*red+.43*bounce+.48*(1.-front));
      float shade=.69+.31*clamp(.8*n.y+.52+.25*n.z,0.,1.);
      vec3 metal=(base*env*shade)*(1.+scratch);
      metal+=vec3(1.,.92,.82)*max(0.,env.r-.96)*.35;
      vec3 lacquer=base*shade*(.34+env*.44)+(.21*key+.15*key2+.14*silk+.25*sheen+.36*seam)*lamp;
      vec3 col=type==1.?lacquer:metal;
      if(type==2.) {
        float lit=smoothstep(0.,.1,power-abs(P.x)*.95);
        col=mix(vec3(.33,.05,.023),base+vec3(.11,.45,.19),lit);
      }
      col+=edge*(lamp*.45+warm*(.2+red*.84));
      col+=warm*pow(max(0.,n.x),5.)*(.54+.22*power);
      col+=vec3(1.,.77,.6)*pow(max(0.,-n.x),9.)*.51;
      // Contact shadows in physical recesses and around the threaded pivots.
      float pivot=(1.-smoothstep(.29,.485,length(P.zy)))*smoothstep(.91,1.15,abs(P.x))*(1.-smoothstep(1.2,1.25,abs(P.x)));
      float badge=(1.-smoothstep(.395,.515,length(P.xy+vec2(0.,.65))))*smoothstep(.5,.73,P.z)*(1.-smoothstep(.91,.96,P.z));
      float shadeBar=smoothstep(1.33,1.56,abs(P.x))*(1.-smoothstep(1.58,1.73,abs(P.x)))*(1.-smoothstep(.27,.5,length(P.zy)));
      col*=1.-.66*max(pivot,max(badge,shadeBar));
      // Filmic shoulder preserving the yellow-white reflected strips.
      col=min(col,vec3(.67))+(.33-.33*exp(-max(vec3(0.),col-.67)*3.5));
      gl_FragColor=vec4(col+sparkle*.72,type==5.?smoothstep(-3.165,-2.775,P.y):1.);
    }`;
  function material(color,type=0,grit=.07,label=null) {
    const tint=new T.Vector3(...color);
    return new T.ShaderMaterial({
      vertexShader,fragmentShader,side:T.DoubleSide,transparent:type===5,
      uniforms:{tint:{value:tint},type:{value:type},grit:{value:grit},power:energy,label:{value:label}}
    });
  }
  const brass=material([.98,.605,.21]), champagne=material([1.,.80,.53]),
    copper=material([.66,.25,.13]), ruby=material([.448,.002,.012],1),
    obsidian=material([.105,.060,.042]), steel=material([.41,.37,.34]),
    lead=material([.12,.049,.03],5), dark=material([.045,.035,.032]), fire=material([1,.23,.04],2);
  function texture(size,paint) {
    const bitmap=document.createElement('canvas');
    bitmap.width=bitmap.height=size;
    paint(bitmap.getContext('2d'),size);
    const tex=new T.CanvasTexture(bitmap);
    tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.anisotropy=min(4,renderer.capabilities.getMaxAnisotropy());
    return tex;
  }
  const woven=material([1,1,1],3,0,texture(128,(g,n)=>{
    g.fillStyle='#100609';g.fillRect(0,0,n,n);g.translate(64,64);
    g.rotate(PI/4);
    const step=n/sqrt(2)/2;
    for (let k=0;k<2;k++){
      for(let i=-3;i<=3;i++){
        for(let j=-3;j<=3;j++) {
          if((i+j+k)%2!==0) continue;
          g.save();g.translate(i*step,j*step);g.rotate(k*PI/2);
          const p=g.createLinearGradient(-step*.24,0,step*.24,0);
          for (const [s,c] of [[0,'#26180e'],[.22,'#5d351a'],[.41,'#bd885a'],[.65,'#7c5336'],[1,'#291710']])p.addColorStop(s,c);
          g.fillStyle=p; g.fillRect(-step*.24,-step*.81,step*.48,step*1.62);
          const q=g.createLinearGradient(0,-step*.81,0,step*.81);
          q.addColorStop(0,'#030204df'); q.addColorStop(.48,'#29100800'); q.addColorStop(.57,'#ffdda541'); q.addColorStop(1,'#120804ef');
          g.fillStyle=q;g.fillRect(-step*.24,-step*.81,step*.48,step*1.62);
          g.restore();
        }
      }
    }
  }));
  const emblem=material([1,1,1],4,0,texture(512,(g,n)=>{
    g.translate(n/2,n/2);
    g.fillStyle='#641016';g.fillRect(-256,-256,n,n);
    g.lineWidth=6;g.strokeStyle='#f7c581';g.fillStyle='#ffdda4';
    for(const r of [211,227]) {g.beginPath();g.arc(0,0,r,0,tau);g.stroke()}
    g.beginPath();g.moveTo(-115,-98);g.quadraticCurveTo(-38,-94,0,-52);
    g.quadraticCurveTo(32,-111,120,-133);g.quadraticCurveTo(46,-91,0,-27);
    g.quadraticCurveTo(-40,-79,-115,-98);g.fill();
    g.textAlign='center';g.textBaseline='middle';g.font='bold 145px Georgia,serif';
    g.fillText('ZNZ',0,52);g.fillRect(-82,136,164,6);
  }));
  // Merge hardware sharing the same finish to keep the number of draw calls bounded.
  const batches=new Map();
  function add(parent,geo,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz));
    m.setPosition(x,y,z);
    geo.applyMatrix4(m);
    if(!batches.has(parent))batches.set(parent,new Map());
    const set=batches.get(parent);
    if(!set.has(mat))set.set(mat,{v:[],n:[],uv:[],i:[]});
    const a=set.get(mat), off=a.v.length/3;
    const {position,normal,uv}=geo.attributes;
    for(let i=0;i<position.count;i++){
      a.v.push(position.getX(i),position.getY(i),position.getZ(i));
      a.n.push(normal.getX(i),normal.getY(i),normal.getZ(i));
      a.uv.push(uv?.getX(i)||0,uv?.getY(i)||0);
    }
    if(geo.index) for(const i of geo.index.array)a.i.push(i+off);
    else for(let i=0;i<position.count;i++)a.i.push(i+off);
    geo.dispose();
  }
  function geometry(a,calculate=false){
    const b=new T.BufferGeometry();
    b.setAttribute('position',new T.Float32BufferAttribute(a.v,3));
    b.setAttribute('uv',new T.Float32BufferAttribute(a.uv,2));
    b.setIndex(a.i);
    if(calculate)b.computeVertexNormals();
    else b.setAttribute('normal',new T.Float32BufferAttribute(a.n,3));
    return b;
  }
  function grid(cols,rows,sample,wrap=false){
    const a={v:[],uv:[],i:[]};
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const [x,y,z,u,v]=sample(i,j,i/cols,j/rows);
      a.v.push(x,y,z);a.uv.push(u||0,v||0);
      if(i&&j){const d=j*(cols+1)+i,b=d-cols-1;a.i.push(b-1,b,d,d,d-1,b-1)}
    }
    const out=geometry(a,true);
    if(wrap) {
      const n=out.attributes.normal;
      for(let i=0;i<=rows;i++){
        let a=i*(cols+1),b=a+cols;
        let u=new T.Vector3().fromBufferAttribute(n,a).add(new T.Vector3().fromBufferAttribute(n,b)).normalize();
        n.setXYZ(a,u.x,u.y,u.z);n.setXYZ(b,u.x,u.y,u.z);
      }
    }
    return out;
  }
  // Rounded rectangular cross section. The shoulder radius contracts smoothly into the crown.
  const tangent=1.14, radius=.72;
  function shell(a,y,d=0){
    const k=max(0,abs(y)-tangent);
    const corner=sqrt(max(.000064,radius*radius-k*k));
    const w=.50+corner+d, h=.18+corner+d, r=max(.014,corner+d);
    const s=sin(a), c=cos(a);
    const x=w-r,z=h-r;
    // Equal path length around the rounded cross section gives uniform mesh spacing.
    const q=x+z+PI*.5*r, p=(a/tau*4+12)%4;
    let walk=(p%2<=1?p%1:1-p%1)*q;
    if(abs(p%2-1)<1e-7)walk=q;
    let X,Z;
    if(walk<=x){X=walk;Z=h}
    else if(walk>=q-z){X=w;Z=q-walk}
    else {const ang=(walk-x)/r;X=x+sin(ang)*r;Z=z+cos(ang)*r}
    return [s<0?-X:X,y,c<0?-Z:Z];
  }
  function band(mat,lo,hi,thickness=.086,bevel=.022,offset=0){
    const e=min(bevel,(hi-lo)/3,thickness*.42);
    const ep=offset-thickness;
    const cross=[[lo+.012,ep],[lo,ep+.008],[lo,offset-e]];
    for(let i=1;i<=5;i++){
      const a=i/5*PI*.5;
      cross.push([lo+e-e*cos(a),offset-e+e*sin(a)]);
    }
    const n=max(1,Math.ceil((hi-lo)*22));
    for(let i=1;i<=n;i++)cross.push([lo+e+(hi-lo-2*e)*i/n,offset]);
    for(let i=1;i<=5;i++){
      let a=i/5*PI*.5;
      cross.push([hi-e+e*sin(a),offset-e+e*cos(a)]);
    }
    cross.push([hi,ep+.007],[hi-.01,ep]);
    add(capsule,grid(104,cross.length-1,(_,j,u)=>shell(u*tau,...cross[j]),true),mat);
  }
  add(capsule,grid(112,64,(_,j,u,v)=>{
    const y=-1.69+v*3.38;
    return [...shell(tau*u,y,-.084),u*83,v*37];
  },true),woven);
  // Cast end caps, stepped collars and ornamental grill bars.
  band(ruby,-1.852,-1.10,.105,.019);
  band(brass,-1.239,-1.193,.112,.014,.01);
  band(champagne,-1.148,-1.072,.12,.02,.025);
  band(brass,-1.78,-1.74,.074,.009);
  band(champagne,1.39,1.857,.095,.016);
    band(copper,1.464,1.49,.057,.008,.005);
  band(ruby,1.344,1.412,.089,.015);
  band(brass,1.337,1.365,.099,.008,.008);
  for(const sign of [-1,1]){
    const y=sign*(sign===1?1.857:1.852);
    add(capsule,new T.BoxGeometry(1.11,.017,.464),sign===1?champagne:ruby,0,y-.007*sign);
  }
  for(let i=0;i<9;i++){
    const mid=-.923+i*.264;
    band(i%3===1?brass:champagne,mid-.061,mid+.061,.105,.027,.014);
  }
  // The vertical rib is crowned in relief and carries a baked enamel stripe.
  function spine(mat,side,lo,hi,w,d,e) {
    const levels=[[-w,-.1],[-w,d-e],[-w+e*.28,d-e*.26],[-w+e,d],[w-e,d],[w-e*.28,d-e*.26],[w,d-e],[w,-.1]];
    add(capsule,grid(levels.length-1,60,(i,j,u,v)=>{
      const y=lo+v*(hi-lo),[x,delta]=levels[i];
      const z=.18+sqrt(max(.0001,radius*radius-max(0,abs(y)-tangent)**2))+delta;
      return [x*side,y,z*side];
    }),mat);
  }
  for(const s of [1,-1]) {
    spine(champagne,s,-1.13,1.44,.168,.047,.023);
    spine(ruby,s,-1.094,1.392,.122,.055,.012);
    spine(brass,s,-1.075,1.355,.022,.064,.008);
  }
  function cyl(parent,mat,r,h,x,y,z,dir='y',top=r){
    add(parent,new T.CylinderGeometry(top,r,h,64),mat,x,y,z,dir==='z'?PI/2:0,0,dir==='x'?PI/2:0);
  }
  function ring(parent,mat,r,t,x,y,z,dir='z'){
    add(parent,new T.TorusGeometry(r,t,12,64),mat,x,y,z,dir==='y'?PI/2:0,dir==='x'?PI/2:0);
  }
  function path(parent,mat,points,r,segments=28){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    add(parent,new T.TubeGeometry(curve,segments,r,10,false),mat);
  }
  // Small gilt seal, with real stepped bezels over the lacquer.
  cyl(capsule,obsidian,.408,.137,0,-.65,.923,'z');
  ring(capsule,brass,.372,.047,0,-.65,.983);
  ring(capsule,champagne,.33,.011,0,-.65,1.007);
  add(capsule,new T.CircleGeometry(.325,64),emblem,0,-.65,1.006);
  for(let j=-1;j<=1;j++){
    const x=j*.19;
    cyl(capsule,brass,.048,.047,x,-1.407,.861,'z');
    cyl(capsule,dark,.037,.04,x,-1.407,.869,'z');
    cyl(capsule,fire,.028,.043,x,-1.407,.874,'z');
  }
  // Suspension yoke, rolled edges and a lacquer inlay on the front and back.
  const width=1.55, drop=-2.23, rad=.66;
  function forkAt(t,d,z){
    const L=width-rad, height=-drop-rad;
    const span=L+rad*PI/2+height;
    let q=abs(t)*span,x,y;
    if(q<=L){x=q;y=drop-d}
    else if(q<L+rad*PI/2){let a=(q-L)/rad;x=L+(rad+d)*sin(a);y=drop+rad-(rad+d)*cos(a)}
    else {x=width+d;y=-height+(q-L-rad*PI/2)}
    return [t<0?-x:x,y,z];
  }
  const section=[[-.12,-.14],[-.12,.14],[-.116,.167],[-.105,.184],[-.086,.19],[.086,.19],[.105,.184],[.116,.167],[.12,.14],[.12,-.14],[.116,-.167],[.105,-.184],[.086,-.19],[-.086,-.19],[-.105,-.184],[-.116,-.167],[-.12,-.14]];
  add(mount,grid(section.length-1,116,(i,j,u,v)=>forkAt(v*2-1,...section[i])),brass);
  for(const s of [1,-1]){
    add(mount,grid(1,116,(i,j,u,v)=>forkAt(v*2-1,(u-.5)*.134,.192*s)),ruby);
    for(const d of [-.070,.070]){
      path(mount,champagne,Array.from({length:93},(_,i)=>forkAt(i/46-1,d,s*.197)),.012,156);
    }
    for(const [x,r,h,mat] of [[1.235,.36,.09,brass],[1.31,.308,.12,obsidian],[1.384,.259,.081,champagne],[1.49,.238,.22,brass],[1.642,.319,.087,brass],[1.70,.287,.054,ruby],[1.74,.226,.07,champagne],[1.793,.188,.061,brass],[1.833,.123,.042,dark],[1.865,.100,.043,champagne]]){
      cyl(mount,mat,r,h,x*s,0,0,'x');
    }
    ring(mount,champagne,.27,.016,s*1.726,0,0,'x');
    ring(mount,copper,.133,.008,s*1.83,0,0,'x');
    for(let i=0;i<48;i++){
      const a=tau*i/48;
      add(mount,new T.BoxGeometry(.064,.008,.016),copper,1.791*s,sin(a)*.187,cos(a)*.187,-a);
    }
    add(mount,new T.BoxGeometry(.007,.027,.163),obsidian,1.889*s,0,0,.74);
  }
  // Foot and the coiled strain relief for the XLR lead.
  cyl(mount,brass,.312,.125,0,-2.379,0);
  ring(mount,champagne,.294,.018,0,-2.442,0,'y');
  cyl(mount,ruby,.216,.17,0,-2.516,0,'y',.29);
  cyl(mount,obsidian,.205,.116,0,-2.631,0);
  for(let i=0;i<4;i++)ring(mount,brass,.201,.014,0,-2.587-i*.032,0,'y');
  cyl(mount,brass,.121,.109,0,-2.714,0,'y',.201);
  path(mount,lead,[[0,-2.745,0],[0,-2.815,0],[.05,-2.98,.03],[.234,-3.092,.165],[.735,-3.167,.24],[1.3,-3.55,.16],[1.53,-4.23,.08]],.068);
  for(const [node,set] of batches){
    for(const [mat,arrays] of set)node.add(new T.Mesh(geometry(arrays),mat));
  }
  batches.clear();
  // Tiny lens flares anchored to the polished edges, independent of the background.
  const flare=texture(256,(g,n)=>{
    const r=n/2;
    g.translate(r,r);
    const k=g.createRadialGradient(0,0,0,0,0,r);
    for(const [t,c] of [[0,'#fffde8'],[.084,'#ffeaabcc'],[.23,'#ffc85569'],[.55,'#ff772120'],[1,'#f92a0800']]) k.addColorStop(t,c);
    g.fillStyle=k;g.fillRect(-r,-r,n,n);
    g.rotate(-.17);
    for(let j=0;j<4;j++){
      const q=g.createLinearGradient(0,0,r,0);
      q.addColorStop(0,'#fff'); q.addColorStop(.34,'#fff2acbf'); q.addColorStop(1,'#ff891700');
      g.fillStyle=q;
      g.beginPath();g.moveTo(0,-12);g.quadraticCurveTo(14,-.67,r,0);g.quadraticCurveTo(14,.67,0,12);g.fill();
      g.rotate(PI/2);
    }
  });
  const lights=[];
  for(const [parent,x,y,z,k] of [[capsule,-.78,1.49,.78,.79],[capsule,.259,-.381,1.053,.46],[mount,1.789,.19,.13,.69],[mount,-1.24,-2.17,.22,.54]]){
    const spark=new T.Sprite(new T.SpriteMaterial({map:flare,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    spark.position.set(x,y,z);
    parent.add(spark);
    lights.push({spark,k});
  }
  const clamp=x=>max(-1,min(1,x));
  let x=0,y=0,px=0,py=0,t=0,raf=0,last=0,visible=true,lost=false;
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    renderer.setPixelRatio(min(2,max(devicePixelRatio||1,1.25),1536/max(w,h)));
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    camera.position.set(0,0,10.55*max(1,.82/camera.aspect));
    camera.updateProjectionMatrix();
    restart();
  }
  function draw(){
    let f=Number(window.revealProgress)||0;
    f=Math.sin(Math.PI*min(1,max(f,0)));
    const beat=reduced.matches?0:(window.skylarkAudio?.level||0);
    energy.value=beat;
    mount.position.set(0,.36+.046*sin(t*1.27),0);
    mount.rotation.set(.17+py*.10,-.48+.135*px+.054*sin(t*.83)-.54*f,.24+.029*sin(t*.77)-.13*f,'ZXY');
    capsule.rotation.x=-.057+.067*sin(t*.73)+py*.08;
    for(const [i,{spark,k}] of lights.entries()){
      let brightness=Math.pow(.5+.5*cos(t*1.21+2.41*i+px),4);
      spark.material.opacity=min(.9,.16+.61*brightness+beat*.29);
      spark.scale.setScalar(k*(.81+brightness*.49+beat*.5));
    }
    renderer.render(scene,camera);
  }
  function frame(now){
    raf=0;
    if(document.hidden||lost||!visible||canvas.closest(".hero")?.style.visibility==="hidden")return;
    const dt=min(.055,(now-last)*.001);
    if(dt>=.019) {
      last=now; t+=dt;
      px+=(x-px)*dt*4.8;
      py+=(y-py)*dt*4.8;
      draw();
    }
    if(!reduced.matches)raf=requestAnimationFrame(frame);
  }
  function restart(){
    cancelAnimationFrame(raf);
    if(document.hidden||lost||!visible||canvas.closest(".hero")?.style.visibility==="hidden")return;
    if(reduced.matches)t=px=py=0;
    last=performance.now();
    draw();
    if(!reduced.matches)raf=requestAnimationFrame(frame);
  }
  window.addEventListener('pointermove',e=>{
    x=clamp(e.clientX/innerWidth*2-1);
    y=clamp(e.clientY/innerHeight*2-1);
  },{passive:true});
  window.addEventListener('pointerout',e=>{if(!e.relatedTarget)x=y=0;});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;restart();fallback();});
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;resize();restart()});
  document.addEventListener('visibilitychange',restart);
  document.querySelector('main.hero')?.addEventListener('coverchange',restart);
  reduced.addEventListener('change',restart);
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;restart()}).observe(canvas);
  resize();
})();
