// Skylark, a hand-modelled jewel in flight. The wing membranes, plumage,
// settings and bill share a single indexed mesh but bend at different joints.
(() => {
  'use strict';
  const canvas=document.querySelector('canvas#art');
  const T=window.THREE;
  const fallback=()=>window.artFallback?.();
  if(!canvas||!T) return fallback();
  let renderer;
  try {
    const opts={alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'};
    const gl=canvas.getContext('webgl2',opts);
    if(!gl)return fallback();
    renderer=new T.WebGLRenderer({canvas,context:gl,...opts});
  }catch{ return fallback() }
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-3,3,3,-3,.1,30);
  const model=new T.Group();
  scene.add(model);
  camera.position.z=10;
  renderer.setClearColor(0,0);
  const uniforms={time:{value:0},beat:{value:0},flight:{value:0},drift:{value:0}};
  const vertexShader=`
    attribute vec4 detail;
    varying vec4 part;
    varying vec2 tex;
    varying vec3 n,pt;
    uniform float time,beat,flight,drift;
    void main(){
      part=detail;
      tex=uv;
      vec3 p=position;
      vec3 N=normal;
      float id=detail.z;
      if (abs(id) > .5 && abs(id)<1.5){
        // Rotation around the shoulder followed by a delayed wrist stroke.
        float span=clamp(abs(p.y)*.33,0.,1.);
        float a=(.154+.07*beat)*sin(time*2.31-span*1.18)
              +.068*sin(time*3.4-.61*span)+.05*drift-.15*flight;
        float b=span*span*(.17*sin(time*2.31-1.24)+.085*beat+.09*flight);
        float s=sin(a),c=cos(a);
        mat2 r=mat2(c,s,-s,c);
        vec2 hinge=vec2(.04,.27)*id;
        p.yz=r*(p.yz-hinge)+hinge;
        N.yz=r*N.yz;
        p.x+=b;
        p.y+=.058*sin(time*2.31-.5*span)*span;
      }else if (id>1.5){
        float bend=clamp((-p.x-.65)/2.9,0.,1.);
        p.y+=bend*bend*(.17*sin(time*1.27-bend*2.)-.10*flight);
        p.z+=bend*bend*.28*cos(time*.89-bend*2.4);
      }
      n=normalMatrix*N;
      pt=p;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`;
  const fragmentShader=`
    varying vec4 part;
    varying vec2 tex;
    varying vec3 n,pt;
    uniform float time, beat;
    float band(float x,float w){return exp(-x*x/w);}
    float stripe(float d,float width){
      float fw=max(fwidth(d),.0001);
      return smoothstep(-width-fw,-width+fw,d)-smoothstep(width-fw,width+fw,d);
    }
    vec3 metal(vec3 r,float f){
      vec3 shade=vec3(.37,.14,.047);
      float y=r.y+.084*sin(r.x*5.8+r.z*3.6);
      shade+=vec3(.64,.57,.30)*smoothstep(-.28,.04,y);
      shade+=vec3(.53,.45,.54)*band(y-.42,.028);
      shade+=vec3(.55,.43,.21)*band(y+.46,.08);
      shade=mix(shade,vec3(1.,.86,.56),.50*f);
      return shade;
    }
    void main(){
      float kind=part.x;
      float phase=part.y;
      float u=tex.x, v=tex.y;
      vec3 N=normalize(n);if(N.z<0.) N=-N;
      vec3 V=vec3(0,0,1);
      vec3 L=normalize(vec3(-.56,.76,.77));
      vec3 K=normalize(vec3(.83,.47,.13));
      float diffuse=max(0.,dot(L,N));
      float fill=max(0.,dot(K,N));
      float fres=pow(max(0.,1.-N.z),2.35);
      vec3 r=reflect(-V,N);
      float soft=band(r.y-.55+.26*r.x,.075);
      float hard=band(r.x-.56-.23*r.y,.016)*smoothstep(-.76,.2,r.y);
      float spot=pow(max(0.,dot(r,L)),37.)+.37*pow(max(0.,dot(r,K)),25.);
      float shine=.155*soft+.26*hard+.62*spot;
      float wave=sin(10.*N.z+2.*r.x+2.*u+phase);
      vec3 glint=vec3(.98,.92,.86);
      vec3 gold=metal(r,fres)+glint*shine;
      vec3 tint=vec3(.94,.965,1.);
      float ao=1., gilt=0., weight=1.;
      if (kind<2.5){
        float f=abs(v);
        float q=phase*.51+u*4.;
        float irid=sin(q+2.24*N.x+4.*N.y);
        vec3 opal=mix(vec3(.37,.71,.98),vec3(.971,.86,1.),smoothstep(-1.,1.,irid));
        if(kind < .5) tint=mix(opal,vec3(1.,.994,.936),.49+.26*u);
        else if(kind<1.5) tint=mix(vec3(.09,.43,.74),vec3(.68,1.,1.),.54*u+.26*irid+.16);
        else tint=mix(vec3(.04,.18,.49),vec3(.18,.69,.93),.47+.3*irid);
        // Occlusion darkens the roots, accentuating the graduated rows.
        ao=(.43+.57*smoothstep(.03,.93,u))*(1.-.17*f*f);
        float rib=abs(v-.04*sin(5.*u+phase));
        float shaft=stripe(v-.046*sin(5.*u+phase),.061*(1.-u*.53));
        float rim=stripe(f-.922,.055);
        float etch=stripe(f-.79+.47*(1.-u),.022);
        float fine=(u-.154*sqrt(.04+f)+.018*sin(11.*u+phase))*part.w;
        float barb=.5+.5*cos(fine);
        float fade=1.-smoothstep(1.1,4.,fwidth(fine));
        tint*=1.-(.049+.059*f)*fade*barb;
        tint+=glint*(.17*shaft+.14*etch+.075*rim);
        tint+=glint*.12*band(rib,.012);
        float lead=step(.47,fract(.731*phase));
        gilt=clamp(lead*(rim+.95*shaft+.53*etch),0.,1.);
        if(kind>1.5)gilt=clamp(1.4*shaft+1.25*rim+.53*etch,0.,1.);
        float gilded=step(.925,fract(phase*.8116));
        gilt=max(gilt,gilded*step(1.5,kind));
        if(part.z<-.5){ao*=.83+.14*u;tint*=vec3(.88,.96,1.);}
      }else if(kind<3.5){
        tint=mix(vec3(.52,.77,.97),vec3(1.,.979,.91),smoothstep(-.44,.12,N.y+.08*N.z));
        tint+=vec3(.04,.014,.01)*wave;
      }else if(kind<4.5){
        gilt=1.; if (part.w>270.){gilt=1.-.38*stripe(abs(v)-.5,.13)-.24*stripe(v,.055);tint=vec3(.76,.62,.31);}
      }else if(kind<5.5){
        tint=mix(vec3(.004,.014,.16),vec3(.035,.47,.86),fres+.34*(1.-N.y));
        weight=1.55;
      }else if(kind<6.5){
        tint=vec3(.002,.012,.044);weight=1.45;
      }else if(kind<7.5){
        gl_FragColor=vec4(1.,.99,.92,1.);return;
      }
      vec3 ambient=mix(vec3(.32,.46,.71),vec3(.45,.57,.79),N.z);
      vec3 light=ambient+vec3(.515,.44,.31)*diffuse+vec3(.29,.20,.129)*fill;
      vec3 color=tint*light*ao;
      color+=vec3(.131,.044,.071)*wave*(fres+.27)*float(kind<4.);
      color+=glint*shine*weight*(.52+.19*ao);
      color+=vec3(.24,.39,.48)*fres*weight;
      color=mix(color,gold,gilt);
      float flash=pow(max(0.,sin(4.85*pt.x+1.8*pt.y-time*1.37)),13.);
      color+=gilt*vec3(.21,.18,.16)*flash*max(0.,r.y);
      color+=vec3(.95,.69,.28)*pow(max(0.,dot(r,normalize(vec3(.35,.64,.72)))),65.)*(.29+.30*beat);
      color=mix(color,.91+.11*(1.-exp(-max(vec3(0.),color-.91)*9.)),step(vec3(.91),color)); gl_FragColor=vec4(color,1.);
    }`;
  const pos=[],uv=[],detail=[],index=[];
  const {sin,cos,PI,abs,pow,max,min}=Math, tau=2*PI;
  const V=(...v)=>new T.Vector3(...v);
  let id=0;
  function surface(steps,slices,kind,part,sample,length=1){
    const offset=pos.length/3;
    const seed=++id;
    for(let i=0;i<=steps;i++)for(let j=0;j<=slices;j++){
      const t=i/steps,u=2*j/slices-1;
      const p=sample(t,u);
      pos.push(p.x,p.y,p.z);
      uv.push(t,u);
      detail.push(kind,seed,part,length*116.);
      if(i&&j){
        const a=offset+i*(slices+1)+j,b=a-slices-1;
        index.push(a,b,b-1,b-1,a-1,a);
      }
    }
  }
  function ellipsoid(center,x,y,z,kind,part=0){
    surface(26,36,kind,part,(t,u)=>{
      const phi=PI*(t-.5)*.9999, theta=PI*u;
      return V(center[0]+x*cos(phi)*cos(theta),center[1]+y*sin(phi),center[2]+z*cos(phi)*sin(theta));
    });
  }
  function wire(points,radius,kind=4,part=0,loop=false){
    const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)),loop);
    const steps=Math.max(14,points.length*3);
    const frame=curve.computeFrenetFrames(steps,loop);
    surface(steps,8,kind,part,(t,u)=>{
      const i=Math.round(steps*t);
      const rad=radius*(loop?1:Math.pow(.009+sin(PI*t),.4));
      return curve.getPointAt(t).addScaledVector(frame.normals[i],rad*cos(u*PI))
        .addScaledVector(frame.binormals[i],rad*sin(u*PI));
    });
  }
  function bezel(x,y,z,rx,ry,r,kind,part=0){
    const loop=Array.from({length:32},(_,i)=>[x+rx*cos(tau*i/32),y+ry*sin(tau*i/32),z]);
    wire(loop,r,kind,part,true);
  }

  // Each tapered pinion is a cambered, twisting surface. The central rachis
  // and herringbone barbs are placed by the local coordinates of each vane.
  function feather(root,tip,width,arc,kind,bone,offset,sweep=0,soft=false){
    let ax=tip[0]-root[0], ay=tip[1]-root[1];
    const len=Math.hypot(ax,ay);
    const dx=-ay/len,dy=ax/len;
    const count=len>1.1?30:16;
    const phase=id*.677;
    surface(count,12,kind,bone,(u,v)=>{
      const bell=sin(PI*u);
      const outline=soft?pow(.0001+bell,.59)*(.65+.64*u):pow(.0001+bell,.72)*(.73+.59*u);
      const w=outline*width;
      const edge=pow(abs(v),8.);
      const slit=.054*edge*pow(.5+.5*sin(37*u+phase),8.)*bell;
      const bend=arc*bell*(.68+.61*u);
      const s=w*(v*(1.-slit)+.11*v*v)+bend;
      const x=root[0]+u*ax+dx*s;
      const y=root[1]+u*ay+dy*s;
      let z=offset;
      if(abs(bone)===1)z+=bone*(.29+.195*abs(y)+.105*sin(abs(y)*1.74));
      if(bone===2)z-=.11*abs(y)+.023*abs(x);
      z+=sweep*bell+.085*width*sin(PI*u*2.)+.035*bell;
      z+=w*(.52-.43*v*v-.15*abs(v)+.132*v*sin(4.*u+phase)+.054*Math.exp(-26*v*v));
      return V(x,y,z);
    },len);
  }

  // Graduated alula, primaries, secondaries and median/lesser coverts.
  function wing(side){
    const back=side<0;
    const span=back?.79:.975;
    const point=(x,y)=>back?[x*.76+y*.234,-y*span]:[x,y];
    const blade=(x,y,a,b,w,bow,kind,h,soft=false)=>{
      feather(point(x,y),point(a,b),w*(back?.90:1.),side*bow,kind,side,h,.035,soft);
    };
    const tips=[
      [-.99,3.17],[-1.43,3.24],[-1.94,3.11],[-2.40,2.85],
      [-2.75,2.51],[-2.88,2.14],[-2.85,1.86],[-2.71,1.56],
      [-2.60,1.34],[-2.35,1.18],[-2.11,1.02],[-1.89,.89],
      [-1.69,.78],[-1.46,.66],[-1.25,.56],[-1.07,.49]
    ];
    for(let i=tips.length-1;i>=0;i--){
      const [x,y]=tips[i],f=i/(tips.length-1);
      const x0=.12-.45*sin(PI*f),y0=1.44-1.2*f;
      blade(x0,y0,x,y,.179+.098*sin(PI*f),.32-.42*f,i===0?4:i===1||i===5||i===7||i===12?1:0,.045-.010*i);
    }
    for(let i=14;i>=0;i--){
      const f=i/14;
      const x=.11-1.31*sin(f*PI*.76)-f*.64;
      const y=2.25-1.54*f-.071*sin(PI*f*2);
      blade(.40-f*.92,.45+.69*(1.-f),x-.56*(1.-f),y,.149+.05*sin(PI*f),.15-.24*f,i%4===0?2:1,.155-.007*i,true);
    }
    for(let i=12;i>=0;i--){
      const f=i/12;
      const x=.19-.69*sin(PI*f*.8)-1.19*f;
      const y=1.98-1.47*f;
      blade(.385-.62*f,.35+.43*(1.-f),x-.43*(1.-f),y,.188,.174-.22*f,i===3?4:i===6||i===7?1:0,.238-.008*i,true);
    }
    for(let i=12;i>=0;i--){
      const f=i/12;
      blade(.47-.56*f,.29+.28*(1.-f),.26-.54*sin(PI*f*.72)-1.07*f,1.51-1.18*f,.15,.13-.22*f,i===2||i===4||i===8?1:0,.313-.008*i,true);
    }
    for(let i=10;i>=0;i--){
      const f=i/10;
      blade(.50-.33*f,.12+.19*(1.-f),.42-.53*sin(PI*f*.8)-.90*f,1.09-.87*f,.155,.1-.19*f,i===1?1:0,.382-.009*i,true);
    }
    for(let i=8;i>=0;i--){
      let f=i/8;
      blade(.48-.29*f,.04+.13*(1.-f),.49-.38*sin(PI*f*.75)-.62*f,.82-.68*f,.142,.092-.16*f,i%3===0?1:0,.427-.007*i,true);
    }
  }
  wing(-1);
  wing(1);
  for(let i=0;i<11;i++){
    const f=i/10,q=2*f-1;
    feather([-.55,q*.07],[-2.92-.73*pow(abs(q),1.91)+(q*.065),q*.319+.149],.121-.033*abs(q),.135-.066*q,i===1||i===9?4:i%5===0?1:0,2,.015+.021*i,.02);
  }
  for(let i=0;i<8;i++){
    const f=i/7;
    feather([.1,.02],[-2.15-.29*sin(PI*f),.58*f-.23],.139,.1-.17*f,i%3===1?1:0,2,.23+.016*i);
  }

  // Continuous breast, back, nape, throat and brow section.
  const outline=[
    [-1.54,.015,.019,.025],[-1.25,.012,.13,.17],[-.92,-.016,.23,.264],
    [-.50,-.023,.321,.31],[.05,-.050,.472,.43],[.48,-.061,.49,.455],
    [.81,-.016,.44,.402],[1.028,.066,.404,.372],[1.235,.147,.414,.401],
    [1.44,.202,.398,.388],[1.63,.235,.313,.316],[1.76,.235,.201,.204],
    [1.82,.240,.016,.034]
  ];
  const section=new T.CatmullRomCurve3(outline.map(v=>V(v[0],v[1],v[2])),false,'catmullrom',.4);
  const girth=new T.CatmullRomCurve3(outline.map(v=>V(v[0],v[1],v[3])),false,'catmullrom',.4);
  surface(115,54,3,0,(t,u)=>{
    const d=section.getPoint(t);
    return V(d.x,d.y+d.z*sin(PI*u),girth.getPoint(t).z*cos(PI*u));
  });
  for(let i=0;i<7;i++){
    const f=i/6;
    feather([.76,-.017-f*.141],[-1.48+.79*f,-.013-.34*f],.106,.147*f, i===3?1:0,0,.381-.023*i,.003,true);
  }
  for(let i=0;i<6;i++){
    const f=i/5;
    feather([1.54-.3*f,.43-.13*f],[1.-.31*f,.769-.38*f],.081,-.062,i===0?4:i%3===1?1:0,0,.151-.015*i);
  }
  for(let i=0;i<5;i++){
    const f=i/4;
    feather([1.49,.221-f*.043],[.85+.22*f,.22-.37*f],.072,.01,i===1?2:0,0,.398-.005*i);
  }
  wire([[1.72,.292,.198],[1.43,.43,.33],[1.24,.42,.32],[1.04,.393,.24],[.86,.395,.203]],.021);
  wire([[1.51,.25,.38],[1.31,.24,.407],[1.14,.178,.408],[.98,.110,.388]],.014);
  // A short, slightly convex upper mandible above the darker cut line.
  for(const upper of [true,false]){
    const side=upper?1:-1;
    surface(30,16,4,0,(t,u)=>{
      const w=1.-t;
      const x=1.65+.62*t;
      const p=side*(upper?.15:.089)*pow(w,1.23)*cos(u*PI*.5);
      return V(x,.205+.022*t+p+side*.006*w,sin(PI*u*.5)*.219*w);
    });
  }
  ellipsoid([1.411,.302,.379],.114,.116,.035,5);
  bezel(1.411,.302,.398,.098,.098,.014,4);
  ellipsoid([1.411,.302,.409],.088,.088,.047,6);
  ellipsoid([1.427,.332,.455],.021,.021,.011,7);
  ellipsoid([1.389,.285,.452],.009,.009,.005,7);
  wire([[1.055,.28,.27],[1.005,.19,.359],[.949,.026,.40],[.847,-.142,.39],[.69,-.337,.312],[.50,-.527,.14]],.021,4);
  wire([[1.009,.24,.31],[.967,.18,.378],[.9,.025,.404],[.79,-.128,.397],[.65,-.305,.345],[.451,-.534,.144]],.012,4);


  // A small sapphire in the scapular feathers anchors the two flights.
  for(let i=0;i<8;i++){
    const f=i/7;
    feather([.46+.12*f,-.12+.26*f],[-.8+.72*f,.01+.61*f],.10,.13-.15*f,
      i===0||i===7?4:i===1||i===5?1:0,1,.519+.004*i,.017,true);
  }
  wire([[.56,.22,.885],[.69,.091,.839],[.60,-.06,.804],[.44,-.131,.802],[.156,-.141,.778],[-.07,-.102,.732]],.021,4,1);
  wire([[.543,.278,.878],[.429,.375,.95],[.212,.468,1.04],[.017,.552,1.11],[-.053,.618,1.10]],.016,4,1);
  // Gold compass star, small enough to read as a setting rather than an eye.
  const sx=.423,sy=.119;
  bezel(sx,sy,1.025,.154,.154,.016,4,1);
  ellipsoid([sx,sy,1.014],.150,.150,.031,5,1);
  for(let i=0;i<4;i++){
    const a=PI*.5*i-.24;
    const cs=cos(a),sn=sin(a);
    const len=i%2?.177:.192;
    surface(9,6,4,1,(t,u)=>{
      const width=.055*(1-t)*(1-t);
      return V(sx+len*t*cs-sn*u*width,sy+len*t*sn+cs*u*width,1.069+.028*(1-t)*(1-abs(u)));
    });
    const b=a+PI*.25;
    ellipsoid([sx+.116*cos(b),sy+.116*sin(b),1.055],.014,.014,.010,4,1);
  }
  ellipsoid([sx,sy,1.091],.033,.033,.019,7,1);
  for(let i=0;i<3;i++){
    const d=.052*i;
    wire([[-.57,-.24-d,.301],[-.12,-.29-d,.375],[.16,-.25-d,.412],[.28,-.18-d,.44],[.43,-.14-d,.446]],.009,4);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute('detail',new T.Float32BufferAttribute(detail,4));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:T.DoubleSide});
  const sculpture=new T.Mesh(geometry,material);
  model.add(sculpture);
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  let prev=0,t=0,x=0,y=0,tx=0,ty=0,beat=0,flight=0,raf=0,visible=true,lost=false;
  function render(ms){
    raf=0;
    if(document.hidden||!visible||lost)return;
    const dt=Math.min(.055,(ms-prev)/1000);
    prev=ms;
    if(!still.matches){
      t+=dt;
      const fast=1-Math.exp(-dt*6.4),slow=1-Math.exp(-dt*2.1);
      x+=(tx-x)*slow;y+=(ty-y)*slow;
      beat+=((window.skylarkAudio?.level||0)-beat)*fast;
      flight+=(sin(Math.PI*(Number(window.revealProgress)||0))-flight)*fast;
    } else {t=x=y=flight=beat=0;}
    uniforms.time.value=t;
    uniforms.beat.value=beat;
    uniforms.flight.value=flight;
    uniforms.drift.value=y;
    model.position.set(.613,-.045+sin(t*1.13)*.062,0);
    model.rotation.set(.04-y*.068+.058*sin(t*1.33),.09+x*.139+.042*cos(t*.73)+flight*.20,.357+.024*sin(t*1.12)+.032*y+.061*flight,'ZXY');
    renderer.render(scene,camera);
    if(!still.matches) raf=requestAnimationFrame(render);
  }
  function wake(){
    cancelAnimationFrame(raf);
    if(document.querySelector("main.hero")?.style.visibility==="hidden")return;
    if(!document.hidden&&visible&&!lost)raf=requestAnimationFrame(render);
  }
  function fit(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!(w&&h))return;
    const size=Math.max(6.16/w,5.81/h);
    camera.left=-.5*w*size;camera.right=-camera.left;
    camera.top=.5*h*size;camera.bottom=-camera.top;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(2,devicePixelRatio,Math.sqrt(1600000/(w*h))));
    renderer.setSize(w,h,false);
    wake();
  }
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;wake();fallback()});
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;fit()});
  window.addEventListener('pointermove',e=>{tx=e.clientX/innerWidth*2-1;ty=e.clientY/innerHeight*2-1},{passive:true});
  window.addEventListener('pointerout',e=>{if(!e.relatedTarget)tx=ty=0});
  still.addEventListener('change',wake);
  document.addEventListener('visibilitychange',wake);
  document.querySelector('main.hero')?.addEventListener('coverchange',wake);
  new ResizeObserver(fit).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake()}).observe(canvas);
  fit();
})();
