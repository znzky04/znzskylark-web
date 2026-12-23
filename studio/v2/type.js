// Three custom cut letters. The monogram is a stack of brass, lacquer and ruby glass.
(() => {
  'use strict';
  const T=window.THREE, el=document.querySelector('#art');
  const fallback=()=>window.artFallback?.();
  if (!T || !el) return fallback();
  let renderer;
  try {
    const gl=el.getContext('webgl2',{alpha:true,antialias:true});
    if(!gl)return fallback();
    renderer=new T.WebGLRenderer({canvas:el,context:gl,alpha:true,antialias:true});
  } catch {return fallback()}
  renderer.setClearColor(0,0);
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-5,5,2,-2,.1,50);
  camera.position.z=12;
  const model=new T.Group();
  scene.add(model);
  const {PI,sin,cos,min,max}=Math;
  const ruby=new T.ShaderMaterial({
    uniforms:{time:{value:0},amp:{value:0}},
    vertexShader:`
      varying vec3 N; varying vec3 P; varying vec3 E;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        E=normalize(-p.xyz);
        P=position; N=normalize(normalMatrix*normal);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 N; varying vec3 P; varying vec3 E;
      uniform float time,amp;
      float band(float x,float w){return 1.-smoothstep(.0,w,abs(x));}
      void main(){
        vec3 n=normalize(N);
        vec3 r=reflect(-normalize(E),n);
        float fres=pow(1.-max(0.,dot(n,normalize(E))),2.3);
        float h=P.y*.31+P.x*.07+.5;
        vec3 col=mix(vec3(.07,.0003,.005),vec3(.83,.003,.004),smoothstep(-.25,1.15,h));
        float q=P.x*.6+P.y*.84+.14*r.x;
        float s=sin(time*.6)*.23;
        col+=vec3(.26,.01,.004)*band(q-s+.32,.59);
        col*=.59+.44*max(0.,n.z);
        col+=vec3(.16,.012,.01)*smoothstep(.62,.72,q+s)*(.35+.65*smoothstep(.1,.9,h));
        float strip=band(q+s-.61,.027)+.45*band(q+s-.65,.008);
        col+=vec3(.135,.015,.003)*strip;
        col+=vec3(.1,.003,.001)*max(0.,sin(102.*q))*.38;
        col*=.72+smoothstep(.5,1.2,h)*.28;
        col+=vec3(.35,.039,.002)*fres;
        float light=band(r.y+.29*r.x-.39,.17)+.47*band(r.y+.29*r.x-.58,.03);
        light+=band(r.x+.6,.1)*.7+.58*band(r.y+.55,.29);
        col+=light*vec3(.92,.83,.61)*(.018+.96*fres+amp*.13);
        col+=vec3(.35,.046,.016)*pow(max(0.,dot(n,normalize(vec3(.22,.48,.72)))),26.);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  });
  const brass=new T.ShaderMaterial({
    vertexShader:ruby.vertexShader,
    fragmentShader:`
      varying vec3 N; varying vec3 P; varying vec3 E;
      void main(){
        vec3 r=reflect(-normalize(E),normalize(N));
        float k=sin(13.*r.y+6.*r.x+P.x+P.y)*.5+.5;
        float d=1.-smoothstep(.0,.29,abs(r.x+.36));
        vec3 col=mix(vec3(.12,.035,.01),vec3(1.,.46,.07),k*.84+d*.17);
        col+=vec3(1.,.95,.71)*(pow(k,6.)+.62*d);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  });
  const edge=new T.MeshStandardMaterial({color:0x481327,metalness:.21,roughness:.32});
  const key=new T.DirectionalLight(0xffdca1,2.6);
  key.position.set(-4,8,4);scene.add(key,new T.HemisphereLight(0xffeee0,0xb26e76,1.7));
  // Cutbacks at the terminals of the Z recall the tips of the lark's primaries.
  const Z=[[-1.085,1.26],[.998,1.26],[.998,.77],[-.24,-.65],[1.049,-.65],[.88,-1.26],[-1.052,-1.26],[-1.052,-.79],[.18,.66],[-.968,.66]];
  const N=[[-1.11,-1.26],[-1.11,1.26],[-.43,1.26],[.456,-.216],[.456,1.26],[1.083,1.26],[1.083,-1.26],[.392,-1.26],[-.493,.187],[-.493,-1.26]];
  const parts=[];
  for(let i=0;i<3;i++){
    const node=new T.Group();
    const body=new T.Shape((i===1?N:Z).map(([x,y])=>new T.Vector2(x+.094*y,y)));
    const layer=(z,depth,bevel,mat)=>{
      const geo=new T.ExtrudeGeometry(body,{depth,bevelEnabled:true,bevelSegments:6,bevelSize:bevel,bevelThickness:bevel,curveSegments:6,steps:1});
      const m=new T.Mesh(geo,mat);
      m.position.z=z;
      node.add(m);
    };
    layer(-.37,.12,.072,brass);layer(-.22,.35,.084,edge);
    layer(-.175,.014,.094,brass);layer(-.078,.012,.093,brass);
    layer(.095,.104,.096,brass);layer(.232,.137,.063,ruby);
    node.position.x=2.427*(i-1);
    model.add(node);parts.push(node);
  }
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  let t=0,px=0,py=0,tx=0,ty=0,level=0,raf,visible=true,lost=false,last=0;
  function draw(now){
    const dt=min(.04,(now-last)/1000);last=now;
    const f=still.matches?0:sin(Math.PI*(window.revealProgress||0));
    t+=still.matches?0:dt;
    px+=((still.matches?0:tx)-px)*.09;
    py+=((still.matches?0:ty)-py)*.09;
    level+=((window.skylarkAudio?.level||0)-level)*.21;
    ruby.uniforms.time.value=t;
    ruby.uniforms.amp.value=level;
    model.rotation.set(-.26+py*.12+sin(.57*t)*.038,.27+px*.19+.055*cos(t*.41)-.53*f,.078-.02*px,'ZYX');
    for(const [i,node] of parts.entries()) {
      node.position.y=.038*sin(.84*t+i*1.3)+.1*level*cos(i+1);
      node.position.z=.054*sin(t*.78+i)+.072*(1-(i-1)**2);
      node.rotation.y=sin(t*.65-1.5*i)*.055-.18*f*i;
    }
    renderer.render(scene,camera);
    if(!still.matches)raf=requestAnimationFrame(draw);
  }
  function wake(){
    cancelAnimationFrame(raf);
    if(document.querySelector("main.hero")?.style.visibility==="hidden")return;
    if(!document.hidden && visible && !lost)raf=requestAnimationFrame(draw);
  }
  function fit(){
    const w=el.clientWidth,h=el.clientHeight;
    if(!w||!h)return;
    const scale=max(7.95/w,3.64/h);
    Object.assign(camera,{left:-w*scale/2,right:w*scale/2,top:h*scale/2,bottom:-h*scale/2});
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(min(2,devicePixelRatio,Math.sqrt(1800000/w/h)));
    renderer.setSize(w,h,false);
    wake();
  }
  el.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;wake();fallback()});
  el.addEventListener('webglcontextrestored',()=>{lost=false;fit()});
  addEventListener('pointermove',e=>{tx=2*e.clientX/innerWidth-1;ty=2*e.clientY/innerHeight-1},{passive:true});
  addEventListener('pointerout',e=>{if(!e.relatedTarget)tx=ty=0});
  still.addEventListener('change',wake);
  document.addEventListener('visibilitychange',wake);
  document.querySelector('main.hero')?.addEventListener('coverchange',wake);
  new ResizeObserver(fit).observe(el);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake()}).observe(el);
  fit();
})();