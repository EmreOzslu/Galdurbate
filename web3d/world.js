import {createHarborDressing} from './harbor-dressing.mjs';
/** Kayıp Gelgit — original procedural harbor staging. +X east, +Z seaward; units in metres. */
export function createWorld(THREE, scene) {
  let seed=882781, time=0;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const lerp=(a,b,t)=>a+(b-a)*t;
  const box=new THREE.BoxGeometry(1,1,1);
  const cylinder=new THREE.CylinderGeometry(.5,.5,1,10);
  const sphere=new THREE.IcosahedronGeometry(.5,0);
  const tRing=new THREE.TorusGeometry(.5,.11,6,14);
  const tmp=new THREE.Object3D();
  const lightPos=[];
  const wx={value:0}, cloudCover={value:.61}, rainAmount={value:.56}, flash={value:0};
  const atmosphereGLSL=`
    float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n2(vec2 p){vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}
    float fb(vec2 p){float a=n2(p)*.58;mat2 m=mat2(1.52,1.18,-1.18,1.52);p=m*p;a+=n2(p)*.26;p=m*p;a+=n2(p)*.106;p=m*p;return a+n2(p)*.043;}
    vec3 skyColor(vec3 dir,float t,float cover,float strike){
      float y=max(dir.y,.0);
      vec3 mist=vec3(.126,.185,.207), zen=vec3(.045,.087,.128);
      vec3 col=mix(mist,zen,pow(y,.56));
      vec2 p=9.*dir.xz/(.61+y)+vec2(-t*.023,-t*.012);
      float thick=fb(p+fb(p*.54)*2.);
      float cloud=smoothstep(.48-cover*.31,.77-cover*.29,thick)*smoothstep(-.025,.28,dir.y);
      float rim=smoothstep(.26,.74,thick-fb(p+.39)+.49);
      vec3 shade=mix(vec3(.032,.054,.071),vec3(.19,.222,.226),rim);
      col=mix(col,shade,cloud*(.70+cover*.24));
      float sun=max(0.,dot(normalize(vec3(-.60,.025,.68)),dir));
      col+=vec3(.23,.095,.047)*pow(sun,11.)*exp(-abs(dir.y-.023)*9.)*(1.-cloud*.83);
      col+=vec3(.24,.30,.39)*strike*(.35+cloud*.65);
      return col;
    }`;
  scene.background=new THREE.Color(0x5d737b);
  scene.fog=new THREE.FogExp2(0x6d8288,.0155);
  const world=new THREE.Group();
  world.name="Veyr · Lower harbor";scene.add(world);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(105,28,16),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,fog:false,
    uniforms:{uTime:wx,uCloud:cloudCover,uFlash:flash},
    vertexShader:`varying vec3 dir;void main(){dir=normalize(position);vec4 p=viewMatrix*vec4(cameraPosition+position,1.);gl_Position=projectionMatrix*p;}`,
    fragmentShader:`uniform float uTime,uCloud,uFlash;varying vec3 dir;${atmosphereGLSL}
       void main(){gl_FragColor=vec4(skyColor(normalize(dir),uTime,uCloud,uFlash),1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
       }`}));
  dome.renderOrder=-99;dome.frustumCulled=false;world.add(dome);
  const batches=new Map();
  function material(c,r=.8,m=0){return new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});}
  function texture(hex,kind) {
    if(typeof document==='undefined')return null;
    const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;
    const ctx=canvas.getContext('2d');if(!ctx)return null;
    
    // RGB hex is the stored sRGB target; noise is contrast in image space.
    const rgb=[(hex>>16)&255,(hex>>8)&255,hex&255];const img=ctx.createImageData(128,128);
    for(let y=0;y<128;y++)for(let x=0;x<128;x++){
      let n=(rand()-.5)*(kind==='wood'?26:44);
      if(kind==='wood')n+=(Math.sin(x*.37+Math.sin(y*.075)*.65)+.5*Math.cos(x*.91+y*.011))*16;
      else n+=(Math.sin(x*.23+y*.17)*Math.sin(x*.32-y*.19)+Math.sin(x*.09-y*.18))*(kind==='plaster'?12:16);
      const i=(y*128+x)*4;
      if(kind==='wood'){
        // Long split grain and pore lines are baked into the existing diffuse.
        // One random sample per texel keeps all stage placement deterministic.
        const river=x+2.7*Math.sin(y*.062)+1.35*Math.sin(y*.144+x*.051);
        const fibers=7*Math.sin(river*.61)+3.7*Math.cos(river*1.49)+2.3*Math.sin(river*2.83);
        const swirl=Math.exp(-((x-83)**2/195+(y-42)**2/500));
        const tea=.5+.5*Math.sin((x+swirl*13)*.103+y*.027);
        const pore=Math.max(0,Math.sin(river*.94-y*.043))**11;
        const wet=(rgb[0]<95?.88:.40)*tea;
        const value=n*.20+fibers+swirl*6-pore*8;
        img.data[i]=rgb[0]+value-19*wet;
        img.data[i+1]=rgb[1]+value-12*wet;
        img.data[i+2]=rgb[2]+value-5*wet;
      }else if(kind==='slate'){
        // Bake staggered slate courses into the existing 128² diffuse map.
        // X climbs each pitch towards the ridge; Y runs along the gutter.
        const pitch=Math.abs(x-63.5),row=Math.floor(pitch/9),along=y+(row%2)*10;
        const col=Math.floor(along/20),yp=along%20,xp=pitch%9;
        const tile=(Math.imul(row+11,374761393)^Math.imul(col+7,668265263))>>>0;
        const variant=(tile%19)-9;
        const cleft=2.5*Math.sin(y*.63+x*.25)+2*Math.cos(y*.21-x*.57);
        const shadow=xp>7.6?-23:yp===0?-20:0, lip=xp<1.6?12:yp===1?6:0;
        const damp=Math.max(0,Math.sin(y*.12+Math.sin(row*.31)*.84))*(pitch/64)*.62;
        const hue=(tile%5)-2;
        const v=variant+cleft+lip+shadow+(n*.15)-damp*19;
        img.data[i]=rgb[0]+v+hue*1.6;
        img.data[i+1]=rgb[1]+v+damp*2;
        img.data[i+2]=rgb[2]+v-hue*1.2+damp*5;
      }else for(let j=0;j<3;j++)img.data[i+j]=rgb[j]+n;
      img.data[i+3]=255;
    }
    ctx.putImageData(img,0,0);
    const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;return tex;
  }
  function surface(c,kind,r,m=0){const map=texture(c,kind);return new THREE.MeshStandardMaterial({color:map?0xffffff:c,map,roughness:r,metalness:m});}
  const lime=surface(0x7b8073,'plaster',.93);
  const plaster=surface(0x82786b,'plaster',.97);
  const edge=surface(0x616b6e,'stone',.58);
  const cobble=surface(0x879297,'stone',.6,.03);
  const quayFallback=cobble.clone(),fallbackPavers=[];
  const quayMaterial=new THREE.MeshStandardMaterial({
    color:0xe4e3d3,roughness:.95,metalness:.018,normalScale:new THREE.Vector2(1.15,1.15)
  });
  const coverGLSL=`
    float eave(vec2 p,vec2 center,vec2 halfExt){
      vec2 d=abs(p-center)-halfExt;return 1.-smoothstep(-.10,.28,max(d.x,d.y));
    }
    float shelter(vec2 p){
      float a=eave(p,vec2(-10.8,-7.3),vec2(1.28,.82));
      a=max(a,eave(p,vec2(-7.7,-8.9),vec2(1.28,.82)));
      return max(a,eave(p,vec2(-4.4,-9.25),vec2(1.28,.82)));
    }`;
  quayMaterial.onBeforeCompile=shader=>{
    shader.uniforms.uRainWet=rainAmount;
    shader.vertexShader='varying vec3 vQuayWP;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      vQuayWP=(modelMatrix*vec4(transformed,1.)).xyz;
      #include <project_vertex>`);
    shader.fragmentShader=('varying vec3 vQuayWP; uniform float uRainWet;\n'+atmosphereGLSL+coverGLSL+'\n')+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        vec2 ws=vQuayWP.xz;
        float cover=shelter(ws);
        float coarse=fb(ws*.57);
        float washed=fb(ws*1.31+vec2(1.7,-1.3));
        float catchment=.09*exp(-abs(ws.y-2.15)*.46) +
          .30*exp(-dot((ws-vec2(-4.55,1.28))*vec2(.75,1.95),(ws-vec2(-4.55,1.28))*vec2(.75,1.95))) +
          .24*exp(-dot((ws-vec2(2.6,1.6))*vec2(.91,1.62),(ws-vec2(2.6,1.6))*vec2(.91,1.62)));
        float film=smoothstep(.31,.70,coarse+washed*.18+catchment)*(1.-cover*.94)*uRainWet;
        float weathering=smoothstep(.38,.8,coarse);
        diffuseColor.rgb*=mix(vec3(.90,.96,1.04),vec3(1.08,1.01,.79),weathering*.63);
        // Ferry landing: staggered blue-grey dressing stones, cut into the
        // original textured quay. A tapered apron ends in ordinary market paving.
        float apronDepth=clamp((2.53-ws.y)/4.15,0.,1.);
        float apronCenter=mix(3.00,2.44,smoothstep(.20,.94,apronDepth));
        float side=abs(ws.x-apronCenter);
        float apronWidth=mix(1.14,.94,apronDepth);
        float wearEdge=(washed-.50)*.145;
        float apron=1.-smoothstep(apronWidth-.145,apronWidth+.165,side+wearEdge);
        apron*=smoothstep(-1.56,-.99,ws.y)*(1.-smoothstep(2.52,2.64,ws.y));
        float rim=smoothstep(apronWidth-.29,apronWidth-.11,side);
        float course=(ws.y+.38)/.44;
        float across=(ws.x+floor(course)*.397)/.77;
        float joint=min(min(fract(course),1.-fract(course))*.44,
          min(fract(across),1.-fract(across))*.77);
        float jointAA=max(fwidth(joint)*.43,.007);
        float stone=smoothstep(.012-jointAA,.012+jointAA,joint);
        float courseTint=.86+.23*h2(vec2(floor(across),floor(course))+2.7);
        vec3 setts=mix(vec3(.074,.083,.082),vec3(.196,.213,.221)*courseTint,stone);
        setts*=mix(1.,.72,rim);
        diffuseColor.rgb=mix(diffuseColor.rgb,setts,apron*.79);
        roughnessFactor=mix(roughnessFactor,.85-stone*.16,apron*.75);
        diffuseColor.rgb*=mix(1.,.52,film);
        diffuseColor.rgb+=vec3(.004,.009,.011)*film;
        roughnessFactor=clamp(roughnessFactor*(.86+washed*.22)-film*.47+cover*.08,.23,.98);
      `);
  };
  quayMaterial.customProgramCacheKey=()=> 'veyr-quay-atlas-wetting-2-ferry-apron';
  const slate=surface(0x4d5e63,'stone',.64);
  const slateRoof=(()=>{const previous=seed;try{return surface(0x4d5e63,'slate',.64);}finally{seed=previous;}})();
  // Local rain sheen responds to an actual world-space wetness field, not duplicate UV noise.
  cobble.onBeforeCompile=shader=>{
    shader.uniforms.uRainWet=rainAmount;shader.uniforms.uRainTime=wx;
    shader.vertexShader='varying vec3 vVeyrWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      vec4 posVeyr=vec4(transformed,1.0);
      #ifdef USE_INSTANCING
      posVeyr=instanceMatrix*posVeyr;
      #endif
      vVeyrWorld=(modelMatrix*posVeyr).xyz;
      #include <project_vertex>`);
    shader.fragmentShader='varying vec3 vVeyrWorld; uniform float uRainWet,uRainTime;\n'+atmosphereGLSL+'\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      float porous=fb(vVeyrWorld.xz*5.2);
      float pooling=smoothstep(.32,.71,fb(vVeyrWorld.xz*.82));
      roughnessFactor=clamp(roughnessFactor+.27*(porous-.5)-.26*pooling*uRainWet,.21,.92);
      diffuseColor.rgb*=mix(.97, .54+.19*porous,pooling*uRainWet);
      `);
  };
  cobble.customProgramCacheKey=()=> 'veyr-wetstone-v2';
  const wood=surface(0x68604b,'wood',.74);
  const wetwood=surface(0x4e5149,'wood',.43);
  const deck=surface(0x8f7152,'wood',.64);
  const dark=material(0x151e20,.85);
  const copper=material(0x95845f,.42,.55);
  const painted=material(0x294548,.77);
  const rope=surface(0x8d7960,'wood',.98);
  const iron=material(0x535955,.49,.55);
  const verdigris=surface(0x52695f,'plaster',.84),cream=surface(0x938774,'plaster',.93);
  const tarOxide=surface(0x704c43,'plaster',.85),damask=surface(0x70433c,'wood',.96);
  const clothA=material(0x695a44,1),clothB=material(0x37534e,1),clothC=material(0x765044,1);
  for(const m of [clothA,clothB,clothC])m.side=THREE.DoubleSide;
  const lit=new THREE.MeshStandardMaterial({color:0xfcbb78,emissive:0xff8228,emissiveIntensity:1.8,roughness:.6});
  const windowLit=new THREE.MeshStandardMaterial({color:0xd59852,emissive:0xdb6a29,emissiveIntensity:.55,roughness:.67});
  function prim(g,m,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,tint=null){
    const key=g.uuid+m.uuid;let v=batches.get(key);
    if(!v)batches.set(key,v={g,m,A:[]});
    tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz);tmp.scale.set(sx,sy,sz);tmp.updateMatrix();
    v.A.push({m:tmp.matrix.clone(),c:tint});
  }
  const b=(m,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,tint=null)=>prim(box,m,x,y,z,sx,sy,sz,rx,ry,rz,tint);
  const c=(m,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,tint=null)=>prim(cylinder,m,x,y,z,sx,sy,sz,rx,ry,rz,tint);
  function beam(mat,a,q,w,d=w,geo=box){
    const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...q),delta=bv.clone().sub(av);
    const V=av.add(bv).multiplyScalar(.5);
    const e=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize()));
    prim(geo,mat,V.x,V.y,V.z,w,new THREE.Vector3(...a).distanceTo(new THREE.Vector3(...q)),d,e.x,e.y,e.z);
  }
  function mesh(g,m,x=0,y=0,z=0){
    const q=new THREE.Mesh(g,m);q.position.set(x,y,z);q.castShadow=true;q.receiveShadow=true;world.add(q);return q;
  }
  const tint=(a=.74,b=1.14)=>new THREE.Color().setScalar(lerp(a,b,rand()));
  // Quay, layered seawall, basalt pavements, copings and iron tie rings.
  b(edge,0,-1.15,-12,35,2.24,30);
  for(let z=-26.5,iz=0;z<2.7;z+=.62,iz++)for(let x=-16.4;x<16.6;x+=.86){
    const k=x+(iz%2)*.43;
    b(quayFallback,k,-.054,z,.83-(rand()*.056),.105,.585-(rand()*.045),
      (rand()-.5)*.032,(rand()-.5)*.044,(rand()-.5)*.025,tint(.52,.99));
    if(rand()>.9)prim(sphere,edge,k+(rand()-.5)*.7,.007,z+(rand()-.5)*.5,.06,.025,.047);
  }
  for(let i=-18;i<=18;i++){
    const x=i*.94;
    b(slate,x,-.22,2.69,.92,.44,.56,0,(rand()-.5)*.02,0,tint(.66,1.02));
    for(let j=0;j<4;j++)b(edge,x+(j%2)*.44,-.64-j*.4,2.74,.92,.375,.33,0,0,0,tint(.57,1.0));
    if(i%3===0){
      c(iron,x,.22,2.55,.29,.44,.29);c(iron,x,.44,2.55,.38,.1,.38);
      prim(tRing,copper,x+.1,-.44,2.94,.22,.22,.22);
      b(wetwood,x,-.8,2.91,.12,1.42,.2,.04,0,0);
    }
  }
  // Physical world scale: Poly Haven's tile is 1.5 m across. A 768² atlas gives
  // genuine chipped grout normals instead of the per-paver noise of the emergency fallback.
  const quayPlane=new THREE.PlaneGeometry(34.84,29.53);
  quayPlane.rotateX(-Math.PI/2);
  const quay=mesh(quayPlane,quayMaterial,0,-.001,-12.13);
  quay.name='Veyr quay • CC0 1.5 m paving, three PBR atlas channels';
  quay.visible=false;quay.castShadow=false;
  let settleAtlas;
  const ready=new Promise(resolve=>{settleAtlas=resolve;});
  let atlasTimer;
  const completeAtlas=ok=>{clearTimeout(atlasTimer);settleAtlas(ok);};
  const finishQuay=()=>{
    if(!quayMaterial.map||!quayMaterial.normalMap||!quayMaterial.roughnessMap)return;
    quay.visible=true;quayMaterial.needsUpdate=true;for(const q of fallbackPavers)q.visible=false;completeAtlas(true);
  };
  if(typeof document==='object'){
    atlasTimer=setTimeout(()=>completeAtlas(false),8500);
    const texLoader=new THREE.TextureLoader();
    const items=[
      ['map',new URL('./assets/atlas/quay-diffuse.webp',import.meta.url).href,true],
      ['normalMap',new URL('./assets/atlas/quay-normal.webp',import.meta.url).href,false],
      ['roughnessMap',new URL('./assets/atlas/quay-rough.webp',import.meta.url).href,false]
    ];
    for(const [key,url,keepColor] of items)texLoader.load(url,tex=>{
      if(keepColor)tex.colorSpace=THREE.SRGBColorSpace;
      tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(34.84/1.5,29.53/1.5);
      tex.offset.set(.13,.37);tex.anisotropy=6;quayMaterial[key]=tex;finishQuay();
    },undefined,()=>{completeAtlas(false);});
  }else completeAtlas(false);
  // Two oversized storm ladders and a functional wooden finger pontoon.
  for(const x of [-10.6,1.36]){
    for(let d of [-.34,.34])b(iron,x+d,-.64,3.01,.056,1.81,.075);
    for(let y=-1.58;y<.24;y+=.24)b(iron,x,y,3.03,.72,.052,.066);
  }
  for(let z=2.0;z<11.25;z+=.32){
    b(deck,3,.005,z,2.45,.14,.29,0,(rand()-.5)*.022,0,tint(.54,1.05));
    for(let x of [2.17,3.85])c(iron,x,.081,z,.037,.009,.037);
  }
  for(let z=2.2;z<12;z+=1.84){
    for(let x of [1.86,4.15]){
      c(wetwood,x,-.84,z,.36,2.72,.38);
      c(iron,x,.34,z,.4,.09,.41);
      c(deck,x,.525,z,.345,.14,.345);
    }
    beam(wetwood,[1.88,-.65,z],[4.12,-.4,z],.26,.22);
    beam(wetwood,[1.95,-1.49,z],[4.12,-.29,z],.17,.17);
  }
  for(let z=2.6;z<10.8;z+=1.84)
    for(let x of [1.88,4.12]) {
      if(x>3&&z>6)continue;
      beam(rope,[x,.43,z],[x,.28,z+.91],.035,.035,cylinder);
      beam(rope,[x,.28,z+.91],[x,.43,z+1.84],.035,.035,cylinder);
    }
  function lamp(x,z,height=2.9,ground=0,drawPole=true){
    const top=ground+height;
    if(drawPole){
      c(edge,x,ground+.13,z,.64,.26,.64);
      c(iron,x,ground+height*.45,z,.125,height*.9,.125);
      c(copper,x,ground+height*.76,z,.22,.13,.22);
    }
    b(iron,x,top-.31,z,.31,.08,.31);b(lit,x,top-.13,z,.19,.31,.19);
    for(const a of [-1,1])for(const d of [-1,1])b(iron,x+a*.122,top-.13,z+d*.122,.025,.37,.025);
    c(copper,x,top+.10,z,.35,.18,.35);
    lightPos.push([x,top-.1,z]);
  }
  lamp(-4.9,1.95);lamp(1.1,1.94);lamp(10.8,1.4);lamp(-8.1,-5.5,2.75);
  lamp(4.09,10.9,.83,.42,false);
  // Market tenements. Tall roofs only on the far side of the playable court.
  function roof(x,y,z,w,h,d, roofMat=slate){
    const geo=new THREE.BufferGeometry();
    const P=[-w/2,0,-d/2,w/2,0,-d/2,0,h,-d/2,-w/2,0,d/2,w/2,0,d/2,0,h,d/2];
    geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,.5,.5,0,1,1,1,.5,.5],2));
    geo.setIndex([0,5,2,0,3,5,2,4,1,2,5,4,0,2,1,3,4,5,0,4,3,0,1,4]);geo.computeVertexNormals();
    mesh(geo,roofMat===slate?slateRoof:roofMat,x,y,z);
    for(let j=0;j<8;j++) {
      const l=j/8, dx=w/2*(1-l), Y=y+h*l+.025;
      for(const side of [-1,1])b(roofMat,x+dx*side,Y,z,.08,.07,d+.09,0,0,side*.2,tint(.64,1.04));
    }
    beam(wood,[x-w/2,y,z+d/2+.028],[x,y+h,z+d/2+.028],.135);
    beam(wood,[x+w/2,y,z+d/2+.028],[x,y+h,z+d/2+.028],.135);
    b(copper,x,y+h+.038,z,.10,.08,d+.14);
  }
  function building(x,z,w,d,h,num) {
    const front=z+d/2+.035;
    const wall=[plaster,verdigris,lime,cream,plaster,tarOxide,lime][num%7];
    const trim=[wood,wetwood,deck,wetwood,wood,wetwood,deck][num%7];
    b(wall,x,h/2,z,w,h,d);
    b(edge,x,.25,z,w+.12,.52,d+.13);
    b(wood,x,h*.47,front,w+.07,.17,.15);
    b(wood,x,h-.05,front,w+.06,.17,.16);
    for(const a of [-1,1]){
      b(wood,x+a*(w/2-.09),h/2,front,.17,h,.17);
      beam(wood,[x+a*(w/2-.12),h*.48,front],[x+a*.31,h-.18,front],.102,.13);
    }
    b(trim,x,.86,front+.08,.94,1.72,.16);
    b(edge,x,.02,front+.35,1.10,.11,.69);
    for(let j=0;j<7;j++){
      const off=(j%2===0?-1:1)*(w*.41-rand()*.29);
      b([edge,slate,wood][j%3],x+off,.21+j*.238,front+.064,.11+rand()*.31,.07+rand()*.13,.033,0,0,(rand()-.5)*.1,tint(.64,.91));
    }
    if(num===2||num===5){
      for(const q of [-1,1]){
        b(edge,x+q*.65,.98,front+.11,.19,1.83,.22);
        for(let j=0;j<5;j++){
          const a=Math.PI*(j+.5)/5;
          b(edge,x+Math.cos(a)*.63,1.84+Math.sin(a)*.54,front+.124,.23,.24,.23,0,0,a-Math.PI/2,tint(.73,1.05));
        }
      }
    }
    if(num===4){
      b(painted,x,1.62,front+.28,2.33,.30,.15);
      b(copper,x,1.62,front+.367,2.16,.036,.025);
      for(const xoff of [-.83,.83])c(copper,x+xoff,1.60,front+.371,.10,.03,.10,Math.PI/2);
    }
    b(iron,x+.29,.83,front+.2,.055,.1,.065);
    for(let j=0;j<5;j++) b(wood,x-.4+j*.2,.91,front+.17,.015,1.50,.021);
    for(let i of [-1,1]){
      const wx=x+i*.9,wy=h*.70;
      b(trim,wx,wy,front,.82,1.13,.13);
      if((num+i)%3!==0){
        for(const side of [-1,1])b(num%2?damask:painted,wx+side*.49,wy,front+.08,.24,1.03,.075,0,side*.28,0);
        for(const side of [-1,1])b(copper,wx+side*.48,wy+.34,front+.113,.23,.027,.026);
      }
      b(num%3===0&&i>0?dark:windowLit,wx,wy,front+.08,.64,.95,.04);
      b(iron,wx,wy,front+.11,.045,.95,.045);
      b(iron,wx,wy,front+.115,.67,.046,.045);
      b(edge,wx,wy-.58,front+.12,1.01,.15,.34);
    }
    // Seven existing buildings have identifiable rooflines: broad smoke-stack,
    // twin pots, clipped low shed, lean flue and ridge stack. Keep two batched
    // bricks per house, no added objects or change to traversable architecture.
    const pitch=[1.08,1.58,1.96,1.02,1.67,1.25,1.83][num%7];
    roof(x,h,z,w+.28,pitch,d+.44);
    const chimney=[
      [[-.27,-.60,.56,1.68,.69,.56],[ -.27,-.60,1.39,.23,.82,.69]],
      [[ .13,-.69,.89,2.65,.26,.39],[  .25,-.69,.70,2.22,.26,.39]],
      [[-.21, .29,.79,2.35,.34,.41],[ -.21, .29,1.91,.15,.49,.53]],
      [[ .31,-.84,.37,1.24,.67,.43],[  .28,-.84,.98,.18,.82,.55]],
      [[-.06,-1.04,1.14,2.10,.78,.56],[-.06,-1.04,2.14,.18,.89,.68]],
      [[ .23, .37,.67,1.97,.30,.38],[  .23, .37,1.54,.25,.43,.47]],
      [[-.25,-.54,.78,2.32,.40,.46],[ -.25,-.54,1.94,.17,.56,.55]]
    ][num%7];
    for(const [offset,depth,up,height,width,thickness] of chimney)
      b(edge,x+w*offset,h+up,z+depth,width,height,thickness);
  }
  const houses=[[-14,-13.6,3.8,3.65,4.9],[-10,-14.3,3.95,4.7,5.5],[-5.87,-14.8,4.1,4.5,4.4],[-1.85,-15.1,3.9,4.35,4.95],[2.16,-15.6,4.1,3.9,5.8],[6.75,-16.1,4.9,4.1,4.55],[11.8,-15.1,4.7,4.4,5.15]];
  houses.forEach((h,i)=>building(...h,i));
  // Outlying coast meets the horizon behind the tenements, so the skyline is grounded.
  b(slate,2,-1.33,-25.9,38,2.27,18.4);
  for(let j=0;j<8;j++){
    const z=-15.5-j*2.35,x=-16.3-(j%3)*1.04;
    prim(sphere,slate,x,-.97,z,5.4+rand()*2.1,2.48+rand()*1.94,4.1+rand()*1.83,0,rand()*2,0,tint(.53,.87));
  }
  for(let j=0;j<9;j++)prim(sphere,slate,-32+j*8,-1.2,-33-rand()*6,11+rand()*8,4+rand()*4,8+rand()*5,0,rand()*2,0,tint(.58,.89));
  // Soft-profile skyline for the rear frames at low cost.
  for(let j=0;j<12;j++){
    const x=-31+j*5.6,z=-20-rand()*9,h=3+rand()*7;
    b(slate,x,h/2,z,4.45,h,2.8,0,0,0,tint(.60,1.02));
    roof(x,h,z,4.4,1.6,3.0);
  }
  const sailcloth=[];
  function awning(x,y,z,w,d,mat) {
    const geo=new THREE.PlaneGeometry(w,d,12,8);
    geo.rotateX(-Math.PI/2);
    const p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      let px=p.getX(i),pz=p.getZ(i);
      p.setY(i,-pz*.22-.12*Math.cos(px/w*Math.PI)+.028*Math.cos(px/w*Math.PI*9));
    }geo.computeVertexNormals();
    const sheet=mesh(geo,mat,x,y,z);sheet.name='Wind-bent sailcloth';sailcloth.push({p,geo,base:p.array.slice(),x,w,d});
    for(let j=0;j<9;j++){
      const qx=x-w*.48+j*w*.12;
      b(mat,qx,y-d*.114-.10,z+d*.493,.27,.19,.047,0,0,(j%2 ?1:-1)*.05);
    }
  }
  function crate(x,y,z,s=.65,d=.74,rot=0) {
    const w=s,h=s*.79;
    b(wetwood,x,y+h/2,z,w,h,d,0,rot,0,tint(.75,1.07));
    const offset=(lx,lz)=>[x+lx*Math.cos(rot)+lz*Math.sin(rot),z-lx*Math.sin(rot)+lz*Math.cos(rot)];
    for(const i of [-1,1]){
      for(const j of [-1,1]){
        const [xx,zz]=offset(i*w*.42,j*d*.47);
        b(deck,xx,y+h/2,zz,.092,h+.018,.054,0,rot,0);
      }
      const [xx,zz]=offset(0,i*d*.49);
      b(iron,xx,y+h*.78,zz,w+.008,.041,.035,0,rot,0);
      b(iron,xx,y+h*.23,zz,w+.008,.041,.035,0,rot,0);
    }
    for(let i=-1;i<=1;i++){
      const [xx,zz]=offset(i*w*.31,0);
      b(deck,xx,y+h,zz,w*.30,.04,d,0,rot,0,tint(.73,1));
    }
  }
  function barrel(x,z,s=1,y=0){
    const base=new THREE.CylinderGeometry(.31*s,.28*s,.88*s,11,3);
    const p=base.attributes.position;
    for(let i=0;i<p.count;i++){
      const m=1+.115*(1-Math.abs(p.getY(i)/(.44*s)));
      p.setX(i,p.getX(i)*m);p.setZ(i,p.getZ(i)*m);
    }base.computeVertexNormals();mesh(base,wood,x,y+.44*s,z);
    for(const ht of [.16,.66])c(iron,x,y+ht*s,z,.66*s,.07*s,.66*s);
    c(wetwood,x,y+.90*s,z,.56*s,.035,.56*s);
    for(let j=0;j<11;j++){
      const a=j*Math.PI*2/11;
      b(wetwood,x+Math.cos(a)*.319*s,y+.44*s,z+Math.sin(a)*.319*s,.018,.65*s,.018,0,0,.014);
    }
  }
  for(const [i,x,z] of [[0,-10.8,-7.3],[1,-7.7,-8.9],[2,-4.4,-9.25]]){
    for(const X of [-1,1])for(const Z of [-1,1]) b(wood,x+X*1.34,1.16,z+Z*.82,.098,2.32,.095);
    awning(x,2.36,z,2.9,1.96,[clothA,clothB,clothC][i]);
    b(wood,x,.77,z,2.72,.1,1.34);
    for(const J of [[-.91,-.31],[.1,.17],[.75,-.26]]){
      const [xx,zz]=J;crate(x+xx,.83,z+zz,.33,.34,i*.05); 
      if(i!==1)continue;
      for(let k=0;k<8;k++)prim(sphere,[clothC,copper,clothA][k%3],x+xx+(rand()-.5)*.24,1.13+rand()*.03,z+zz+(rand()-.5)*.26,.105,.095,.105);
    }
  }
  for(const [x,z,r] of [[-7.4,-1,.2],[-6.55,-.9,-.1],[.8,1.5,.14],[9.1,-2,.45],[9.9,-2.6,.09],[-12,1.9,.15],[-11.1,1.75,.2],[5.02,-3.0,-.12]])crate(x,0,z,.66,.76,r);
  crate(-6.58,.52,-.94,.48,.53,-.15);
  for(const [x,z,s] of [[-4.5,-4.4,1],[-5.18,-4.58,.87],[6.0,-1.8,1],[6.67,-1.92,.91],[-13.7,1.4,1],[11.94,-.24,.9]])barrel(x,z,s);
  // Authored waterfront silhouettes: fish-seller scales, net racks, discarded rigging.
  for(const [x,z,ang] of [[-5.95,-5.1,-.13],[-12.38,-3.67,.25],[5.5,1.94,.06]]){
    for(const dx of [-.72,.72])b(wetwood,x+dx,.91,z,.14,1.81,.14,0,ang,0);
    b(wood,x,1.71,z,1.54,.095,.087,0,ang,0);
    for(let j=0;j<12;j++){
      const f=j/12, Y=.38+rand()*.15;
      beam(rope,[x-.65+f*1.3,1.69,z],[x-.52+f*1.04,Y,z+.079],.020,.020,cylinder);
      if(j<7)beam(rope,[x-.60,1.55-j*.15,z],[x+.63,1.47-j*.16,z+.026],.020,.020,cylinder);
    }
  }
  c(iron,-7.56,1.04,-8.33,.04,.52,.04);
  beam(copper,[-7.99,1.28,-8.33],[-7.15,1.22,-8.33],.032,.032,cylinder);
  for(const x of [-7.93,-7.21]){
    const h=x<-7.5?.91:.86;
    beam(rope,[x,1.26,-8.33],[x,h,-8.33],.013,.013,cylinder);
    c(copper,x,h,-8.33,.27,.025,.22);
  }
  for(const [x,z] of [[3.89,6.14],[-6.78,2.39],[8.8,10.91]]){
    const y=x>7?.55:z>3?.082:.015;
    for(let j=0;j<3;j++)prim(tRing,rope,x+j*.01,y+.025+j*.021,z,.46-j*.07,.46-j*.07,.46-j*.07,Math.PI/2,0,j*.43);
  }
  // Floodgate platform and paired stone piers (controls are at x10,z1).
  for(const x of [8.8,11.5]){
    b(edge,x,1.1,1.38,.82,2.49,.95);
    for(let y=.16;y<2.4;y+=.31)b(cobble,x,y,1.88,.83,.282,.14,0,0,0,tint(.63,.95));
    b(edge,x,2.36,1.35,1.03,.26,1.18);
  }
  b(edge,10.15,2.63,1.40,3.55,.24,.94);
  const floodDoor=new THREE.Group();world.add(floodDoor);floodDoor.position.set(10.15,.39,2.62);
  const doorSlats=[];
  for(let i=0;i<8;i++){
    const q=new THREE.Mesh(box,i%3?wetwood:wood);q.scale.set(.237,1.73,.15);q.position.set(-.861+i*.245,.24,0);
    q.castShadow=true;q.receiveShadow=true;floodDoor.add(q);doorSlats.push(q);
  }
  for(const Y of [-.31,.56]){
    const q=new THREE.Mesh(box,iron);q.scale.set(2.02,.10,.21);q.position.set(0,Y,0);floodDoor.add(q);
  }
  b(iron,10.15,1.29,1.26,.14,2.22,.12);
  prim(tRing,copper,10.15,1.43,1.09,.62,.62,.62);
  for(let j=0;j<5;j++){
    const a=j*Math.PI*2/5;
    b(copper,10.15+Math.cos(a)*.125,1.43+Math.sin(a)*.125,1.08,.28,.036,.042,0,0,a);
  }
  c(copper,10.15,1.43,1.08,.15,.09,.15,Math.PI/2);
  // Ferry hull derived from transverse sections. Sloped bow, round ribs and flat deck.
  const boatX=8.0,boatZ=8.6;
  const sections=[[-4.7,.59,.16],[-4.1,1.48,.62],[-2.8,1.93,1.12],[0,2.04,1.23],[2.4,1.86,1.02],[3.7,1.28,.56],[4.38,.71,.24],[4.86,.07,.48]];
  const hullP=[],hullUV=[],hullI=[],ring=16;
  for(let j=0;j<sections.length;j++){
    const [Z,W,depth]=sections[j];
    for(let i=0;i<=ring;i++){
      const a=-Math.PI/2+Math.PI*i/ring;
      hullP.push(Math.sin(a)*W,.49-depth*Math.cos(a)**.72+.16*Math.abs(Z/4.9)**2,Z);
      hullUV.push(i/ring,j/(sections.length-1));
      if(j&&i){
        const K=j*(ring+1)+i,L=K-(ring+1);
        hullI.push(K,K-1,L-1,K,L-1,L);
      }
    }
  }
  const hullGeo=new THREE.BufferGeometry();
  hullGeo.setAttribute('position',new THREE.Float32BufferAttribute(hullP,3));
  hullGeo.setAttribute('uv',new THREE.Float32BufferAttribute(hullUV,2));hullGeo.setIndex(hullI);
  hullGeo.computeVertexNormals();
  const hullMat=wetwood.clone();hullMat.side=THREE.DoubleSide;
  mesh(hullGeo,hullMat,boatX,0,boatZ);
  function boatWidth(z){
    for(let i=1;i<sections.length;i++)if(z<=sections[i][0]){
      const [a,A]=sections[i-1],[f,F]=sections[i];return lerp(A,F,(z-a)/(f-a));
    }return .06;
  }
  for(let z=-4.64;z<4.78;z+=.21){
    const w=boatWidth(z);b(deck,boatX,.494,boatZ+z,w*1.98,.095,.196,0,0,0,tint(.67,1.05));
  }
  for(let s of [-1,1])for(let i=1;i<sections.length;i++){
    const [a,A]=sections[i-1],[f,F]=sections[i];
    beam(wood,[boatX+s*A,.62+Math.abs(a)*.022,boatZ+a],[boatX+s*F,.62+Math.abs(f)*.022,boatZ+f],.135,.135);
    beam(copper,[boatX+s*A*.969,.40,boatZ+a],[boatX+s*F*.969,.40,boatZ+f],.046,.036);
    beam(painted,[boatX+s*A*.947,.29,boatZ+a],[boatX+s*F*.947,.29,boatZ+f],.073,.069);
  }
  // Open hatch, boiler stack, cabin, pole, tied ropes and sloping gangway.
  b(wood,8,1.02,7.10,2.14,1.11,2.72);
  b(painted,8,1.59,7.10,2.42,.18,2.95);
  b(iron,8,1.70,7.10,2.18,.075,2.76);
  b(edge,8,1.02,8.48,1.87,.82,.073);
  b(windowLit,8,1.06,8.55,1.19,.54,.05);
  for(const d of [-.39,0,.39])b(iron,8+d,1.06,8.59,.03,.54,.042);
  b(iron,8,1.06,8.59,1.21,.03,.04);
  for(const x of [6.9,9.1])for(let j=0;j<3;j++){
    const Z=6.27+j*.75;
    c(copper,x,1.10,Z,.44,.069,.44,0,0,Math.PI/2);
    c(windowLit,x+(x>8?.035:-.035),1.10,Z,.31,.07,.31,0,0,Math.PI/2);
  }
  c(iron,8,2.03,6.54,.49,1.30,.47,.03,0,0);
  c(copper,8,2.66,6.58,.58,.14,.57);
  c(dark,8,2.75,6.58,.43,.026,.43);
  c(deck,8.22,2.06,10.57,.14,3.19,.14,.014,0,.02);
  beam(wetwood,[6.98,2.42,10.62],[9.53,2.54,10.62],.071,.078,cylinder);
  beam(rope,[8.24,3.46,10.54],[7.22,.61,9.12],.028,.028,cylinder);
  beam(rope,[8.24,3.47,10.54],[8.03,.64,12.69],.032,.032,cylinder);
  beam(rope,[4.06,.55,8.88],[6.17,.62,10.35],.045,.045,cylinder);
  beam(rope,[4.15,.55,4.20],[6.90,.61,4.52],.041,.041,cylinder);
  b(deck,5.03,.26,10.27,1.98,.13,.96,0,0,.19);
  for(let d of [-.46,.46])b(wetwood,5.05,.328,10.27+d,1.93,.08,.09,0,0,.19);
  for(let j=0;j<6;j++)b(wood,4.27+j*.29,.24+j*.057,10.27,.06,.05,.9);
  lamp(8.26,11.72,1.04,.50,false);
  crate(8.88,.55,9.58,.39,.48,.1);
  barrel(7.91,11.72,.57,.52);
  // Small salvage camp around the campaign's epilogue conversation.
  for(let j=0;j<9;j++){
    const a=j*Math.PI*2/9;
    prim(sphere,slate,-2.0+Math.sin(a)*.34,.09,-8.78+Math.cos(a)*.33,.25,.20,.25,a,0,0,tint());
  }
  for(const a of [.3,2.1])b(wetwood,-2.0,.10,-8.78,.38,.11,.09,0,a,0);
  c(lit,-2.0,.21,-8.78,.191,.249,.191);
  b(deck,-2.91,.32,-8.88,1.05,.105,.27,0,-.38,0);
  for(const x of [-3.32,-2.48])b(wetwood,x,.16,-8.89,.10,.32,.16);
  crate(-1.02,0,-8.75,.40,.45,-.25);
  lamp(-2.0,-8.78,.44,.0,false);
  // Remote harbor silhouettes occupy the sea horizon without live geometry cost.
  for(let j=0;j<14;j++){
    const X=13+j*1.61,Z=22+j*1.02,H=.75+Math.sin(j*.71)**2*2.2;
    prim(sphere,slate,X,-.88+H*.55,Z,5.6,H*2.85,4.62,0,rand()*2,0,tint(.72,1.07));
  }
  for(const [X,Z,H] of [[17,18,4.8],[-20,24,6.5],[31,33,7.3]]) {
    c(slate,X,H*.5-1.0,Z,1.15,H,1.21);
    c(iron,X,H-.94,Z,1.59,.28,1.59);
    c(windowLit,X,H-.66,Z,.92,.35,.92);
  }
  // Batch: static meshes share material+geometry; random tint remains per-instance.
  for(const {g,m,A} of batches.values()){
    const q=new THREE.InstancedMesh(g,m,A.length);
    for(let i=0;i<A.length;i++){
      q.setMatrixAt(i,A[i].m);if(A[i].c)q.setColorAt(i,A[i].c);
    }
    q.instanceMatrix.needsUpdate=true;if(q.instanceColor)q.instanceColor.needsUpdate=true;
    if(m===quayFallback){fallbackPavers.push(q);q.visible=!quay.visible;}
    q.castShadow=m!==cobble&&m!==quayFallback&&m!==lit&&m!==windowLit;
    q.receiveShadow=true;world.add(q);
  }
  // Existing quay and harbor fixtures, not repeating imaginary warm stripes.
  const seaFixtures=lightPos.map(([x,y,z],i)=>({x,y,z,gain:([20,17,12,18,7,10,5][i]??9)/20})).filter(p=>p.z>=1.35);
  // Lit sea surface with depth-colored crests and local near-shore reflections.
  const seaG=new THREE.PlaneGeometry(170,150,160,132);
  seaG.rotateX(-Math.PI/2);
  const seaMat=new THREE.ShaderMaterial({
    uniforms:{uTime:wx,uWeather:cloudCover,uFlash:flash,
      uSeaLanterns:{value:seaFixtures.map(({x,y,z,gain})=>new THREE.Vector4(x,y,z,gain))}},
    vertexShader:`
      uniform float uTime; varying vec3 wPos; varying vec3 wNormal; varying float foam;
      void main(){
        vec3 p=position;
        float a=p.x*.59+p.z*.81+uTime*1.14;
        float b=-p.x*1.12+p.z*.42-uTime*1.58;
        float c=p.x*1.47+p.z*1.22+uTime*1.95;
        float d=p.x*.167-p.z*.37+uTime*.55;
        p.y+=sin(a)*.12+sin(b)*.056+sin(c)*.025+sin(d)*.11;
        float dx=cos(a)*.071-cos(b)*.063+cos(c)*.037+cos(d)*.018;
        float dz=cos(a)*.097+cos(b)*.024+cos(c)*.030-cos(d)*.041;
        wNormal=normalize(vec3(-dx,1.,-dz));
        wPos=(modelMatrix*vec4(p,1.)).xyz;
        foam=smoothstep(.12,.275,p.y);
        gl_Position=projectionMatrix*viewMatrix*vec4(wPos,1.);
      }`,
    fragmentShader:`
      uniform float uTime; uniform float uWeather; uniform float uFlash;
      uniform vec4 uSeaLanterns[${seaFixtures.length}];
      varying vec3 wPos; varying vec3 wNormal; varying float foam;
      ${atmosphereGLSL}
      void main(){
        // Separate the capillary glints from the longer swell. A slow, two-axis
        // phase field breaks the aligned highlights without changing sea geometry.
        vec2 xy=wPos.xz;
        float drift=sin(dot(xy,vec2(.47,.81))+uTime*.42);
        float crossDrift=cos(dot(xy,vec2(-.77,.39))-uTime*.31);
        float fineA=dot(xy,vec2(7.9,3.4))+uTime*2.2+2.65*drift;
        float fineB=dot(xy,vec2(-2.7,10.1))-uTime*1.53+2.15*crossDrift;
        float microAA=1.-smoothstep(.46,1.55,max(fwidth(fineA),fwidth(fineB)));
        vec3 n=normalize(wNormal+microAA*vec3(.024*sin(fineA)+.012*cos(fineB),0.,
                                                .022*cos(fineB)-.010*sin(fineA)));
        vec3 v=normalize(cameraPosition-wPos);
        float fres=pow(1.-max(0.,dot(n,v)),4.);
        float fade=smoothstep(10.,80.,length(cameraPosition-wPos));
        vec3 bounce=skyColor(reflect(-v,n),uTime,uWeather,uFlash);
        vec3 col=mix(vec3(.012,.074,.079),bounce,fres*.83+.09);
        float spec=pow(max(0.,dot(n,normalize(v+normalize(vec3(-.46,.51,-.63))))),65.);
        col+=vec3(.52,.44,.37)*spec*.38;
        float runup=2.72+.09*sin(wPos.x*.58+uTime*.52)+.048*sin(wPos.x*2.2-uTime*.91);
        float wetEdge=abs(wPos.z-runup);
        float fray=sin(wPos.x*5.2+sin(wPos.x*1.19)*1.8+uTime*.68);
        float broken=smoothstep(-.55,.39,fray);
        float edgeAA=max(.006,fwidth(wetEdge));
        float harbor=(1.-smoothstep(.028,.23+edgeAA,wetEdge))*broken;
        float returnWash=(1.-smoothstep(.12,.69,wetEdge))*smoothstep(.08,.46,wetEdge);
        float tide=foam*max(0.,sin(wPos.x*6.1+wPos.z*2.1+uTime*.21));
        float swell=.58*sin(dot(xy,vec2(.37,.21))+drift*.46+uTime*.15)
                   +.42*sin(dot(xy,vec2(-.23,.54))+crossDrift*.71-uTime*.19);
        col+=vec3(.009,.017,.016)*swell;
        col=mix(col,vec3(.45,.55,.51),harbor*.36+tide*.06);
        col+=vec3(.021,.043,.039)*returnWash*(.55+.45*fray);
        // The wall shades a short strip of water; open water keeps the original hue.
        float seaward=max(0.,wPos.z-runup);
        float wall=(1.-smoothstep(.07,1.33,seaward))*(1.-smoothstep(15.9,17.48,abs(wPos.x)));
        col=mix(col,col*vec3(.72,.79,.86),wall*.61);
        // Anchor every warm highlight to an actual waterfront fixture. The
        // reflected wave normal breaks it intermittently rather than scrolling bands.
        float warm=0.;
        if(wPos.z>2.62&&wPos.z<19.2&&abs(wPos.x)<22.){
          vec3 R=reflect(-v,n);
          for(int i=0;i<${seaFixtures.length};i++){
            vec4 lamp=uSeaLanterns[i]; vec3 d=lamp.xyz-wPos;
            float ds=dot(d.xz,d.xz);
            float footprint=1.-smoothstep(6.,42.,ds);
            float specular=pow(max(0.,dot(R,normalize(d))),mix(27.,17.,uWeather));
            warm+=lamp.w*footprint*specular/(1.+.105*ds);
          }
        }
        float shimmer=.62+.17*microAA*sin(fineA*.67+crossDrift)
                          +.08*microAA*cos(fineB*.51-drift);
        col+=vec3(.34,.145,.043)*min(warm,1.05)*shimmer*(.56+fres*.44);
        vec3 horizonMix=mix(vec3(.145,.226,.238),vec3(.118,.155,.175),uWeather);
        col=mix(col,horizonMix,fade*.94);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const sea=mesh(seaG,seaMat,0,-.76,62);sea.castShadow=false;sea.receiveShadow=false;
  const floodedPositions=[-13.72,.015,.69,-12.2,.015,.73,-10.45,.015,.60,-8.66,.015,.75,-8.63,.015,3.13,-13.72,.015,3.13];
  const floodedGeo=new THREE.BufferGeometry();
  floodedGeo.setAttribute('position',new THREE.Float32BufferAttribute(floodedPositions,3));
  floodedGeo.setIndex([0,5,1,1,5,2,2,5,4,2,4,3]);floodedGeo.computeVertexNormals();
  const floodedMat=new THREE.MeshStandardMaterial({color:0x44696a,metalness:.21,roughness:.21,transparent:true,opacity:0,depthWrite:false});
  const marketFlood=mesh(floodedGeo,floodedMat);marketFlood.castShadow=false;marketFlood.renderOrder=2;marketFlood.visible=false;
  // Contact occlusion in one draw, not baked into the scene's color. These spots
  // only shade at direct ground contact and do not invent long artificial shadows.
  const contactMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:`varying vec2 uvLocal;void main(){uvLocal=uv;vec4 q=vec4(position,1.);
      #ifdef USE_INSTANCING
      q=instanceMatrix*q;
      #endif
      gl_Position=projectionMatrix*modelViewMatrix*q;}`,
    fragmentShader:`varying vec2 uvLocal;void main(){float r=length(uvLocal*2.-1.);
      float a=(1.-smoothstep(.24,.87,r))*(1.-smoothstep(.12,.98,r))*.67;
      gl_FragColor=vec4(.025,.021,.018,a);}`
  });
  const contactGeo=new THREE.PlaneGeometry(1,1);contactGeo.rotateX(-Math.PI/2);
  const footprint=[
    [-4.9,1.95,.99,.88], [1.1,1.94,.99,.88], [10.8,1.4,.99,.90],[-8.1,-5.5,1.01,.91],
    [-4.5,-4.4,.98,.76],[-5.18,-4.58,.87,.74],[6,-1.8,.99,.82],[6.67,-1.92,.89,.75],
    [-13.7,1.4,1.01,.83],[11.94,-.24,.90,.76],[-7.4,-1,1.1,.91],[-6.55,-.9,1.1,.91],
    [.8,1.5,1.1,.93],[9.1,-2,1.11,.91],[9.9,-2.6,1.05,.91],[-12,1.9,1.19,.97],
    [-11.1,1.75,1.1,.92],[5.02,-3,1.14,.96],[-2,-8.78,.86,.69],
    [-10.8,-7.3,3.50,1.80],[-7.7,-8.9,3.50,1.80],[-4.4,-9.25,3.50,1.80]
  ];
  const contactQ=new THREE.InstancedMesh(contactGeo,contactMat,footprint.length+4);
  contactQ.frustumCulled=false;contactQ.renderOrder=2;
  for(let j=0;j<footprint.length;j++){
    const [x,z,w,l]=footprint[j];
    tmp.position.set(x,.012,z);tmp.rotation.set(0,0,0);tmp.scale.set(w,1,l);tmp.updateMatrix();
    contactQ.setMatrixAt(j,tmp.matrix);
  }
  contactQ.count=footprint.length;contactQ.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  world.add(contactQ);
  function setContacts(points=[]){
    const n=Math.min(4,points.length);
    for(let k=0;k<n;k++){
      const a=points[k],x=a.x??a[0],y=a.y??a[1],z=a.z??a[2];
      if(!Number.isFinite(x+y+z))continue;
      tmp.position.set(x,y+.021,z);tmp.rotation.set(0,0,0);tmp.scale.set(.66,1,.52);tmp.updateMatrix();
      contactQ.setMatrixAt(footprint.length+k,tmp.matrix);
    }
    contactQ.count=footprint.length+n;contactQ.instanceMatrix.needsUpdate=true;
  }
  // Broken water-film pockets. Sky reflection is directional, lantern reflections use fixtures
  // reflected beneath each pool plane (not an SSR/planar scene capture).
  const puddleMat=new THREE.ShaderMaterial({
    uniforms:{uTime:wx,uCloud:cloudCover,uRain:rainAmount,uFlash:flash,
      lamps:{value:lightPos.map(v=>new THREE.Vector3(...v))}},
    transparent:true, depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
    vertexShader:`varying vec2 uvFoot;varying vec3 wp;
      void main(){uvFoot=uv*2.-1.;wp=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fragmentShader:`uniform float uTime,uCloud,uRain,uFlash;uniform vec3 lamps[${lightPos.length}];
      varying vec2 uvFoot;varying vec3 wp;
      ${atmosphereGLSL}
      ${coverGLSL}
      void main(){
        float exposed=1.-shelter(wp.xz)*.95;
        float r=length(uvFoot);
        float fine=fb(wp.xz*12.6+vec2(6.7,.4));
        float margin=r+.22*(fb(uvFoot*8.)-.28)+.15*sin(uvFoot.x*15.+uvFoot.y*11.);
        float alpha=(1.-smoothstep(.66,.91,margin))*smoothstep(.21,.48,fine)*exposed;
        alpha*=smoothstep(.10,.52,uRain);
        if(alpha<.025)discard;
        float spot=0.;vec2 cell=floor(wp.xz/.30),f=fract(wp.xz/.30);
        for(int j=0;j<3;j++){
          vec2 center=vec2(.22+float(j)*.27, h2(cell+float(j)*3.71));
          float age=fract(uTime*.63+h2(cell+float(j)*2.78));
          float ring=abs(length(f-center)-age*.43);
          spot+=(1.-smoothstep(.009,.029,ring))*pow(1.-age,1.4)*uRain*exposed;
        }
        vec3 n=normalize(vec3(.040*sin(wp.z*15.+wp.x*5.-uTime*3.5)+spot*.04,
                             1.,.053*sin(wp.z*12.-wp.x*13.+uTime*2.1)-spot*.045));
        vec3 viewDir=normalize(cameraPosition-wp);
        float fres=pow(1.-max(.0,dot(n,viewDir)),3.1);
        vec3 col=mix(vec3(.017,.031,.035),skyColor(reflect(-viewDir,n),uTime,uCloud,uFlash),.24+fres*.49);
        for(int i=0;i<${lightPos.length};i++){
          vec3 lamp=lamps[i];
          float h=max(.15,lamp.y-wp.y);
          vec3 lightDir=normalize(lamp-wp);
          float nearLamp=exp(-.21*dot(lamp.xz-wp.xz,lamp.xz-wp.xz));
          float shaped=pow(max(0.,dot(reflect(-viewDir,n),lightDir)),mix(68.,39.,uRain))*nearLamp;
          col+=vec3(.93,.32,.073)*shaped*(.50+.15*sin(float(i)+uTime*4.3))*(.73+spot*.4)/sqrt(h);
        }
        col+=vec3(.078,.117,.12)*spot;
        gl_FragColor=vec4(col,alpha*(.47+.42*fres));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  for(const [x,z,a,d] of [[-.95,-1.52,1.3,.36],[.5,1.83,1.13,.49],[-4.24,1.35,1.39,.50],[-3.94,-3.54,1.89,.61],[8.12,.43,1.08,.45],[9.93,1.07,1.58,.51],[-8.2,-4.13,1.88,.72],[-8.02,-6.23,1.54,.57],[3.18,-5.04,1.42,.43],[.25,-9.10,.85,.32],[1.21,1.35,1.51,.59],[-4.70,.65,1.45,.60],[-5.26,1.87,1.28,.48],[4.23,1.78,2.2,.47]]){
    const h=new THREE.CircleGeometry(1,25);h.rotateX(-Math.PI/2);
    const P=h.attributes.position;
    for(let j=1;j<P.count;j++){const v=1+Math.cos(j*2.3)*.14;P.setX(j,P.getX(j)*v);P.setZ(j,P.getZ(j)*v);}
    const q=mesh(h,puddleMat,x,.023,z);q.scale.set(a,1,d);q.rotation.y=(rand()-.5)*.46;q.castShadow=false;q.receiveShadow=false;q.renderOrder=3;
  }
  // Broad moonlight / dusk and three prioritized practicals, plus fixture art.
  const dressing=createHarborDressing(THREE,world);
  const hemi=new THREE.HemisphereLight(0xbacbd2,0x3f3831,1.34);
  const sun=new THREE.DirectionalLight(0xffdaa9,2.16);
  sun.position.set(-8,12,6);sun.target.position.set(0,0,-3);
  sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-19;sun.shadow.camera.right=19;
  sun.shadow.camera.top=15;sun.shadow.camera.bottom=-15;sun.shadow.camera.far=41;
  sun.shadow.normalBias=.025;sun.shadow.bias=-.00023;sun.shadow.radius=1.15;
  if(globalThis.matchMedia?.('(pointer:fine)').matches)sun.shadow.mapSize.set(1536,1536);
  const seaBounce=new THREE.DirectionalLight(0x9ebfc6,.29);
  seaBounce.position.set(9,2,11);
  const gold=new THREE.Color(0xffd3a5),storm=new THREE.Color(0xbdd0dc),fogBase=new THREE.Color(0x718991),fogDark=new THREE.Color(0x647980);
  world.add(hemi,sun,sun.target,seaBounce);
  const practicals=lightPos.map(([x,y,z],i)=>{
    const p=new THREE.PointLight(0xff9846,[20,17,12,18,7,10,5][i]||9,8.2,1.85);
    p.position.set(x,y,z);world.add(p);return p;
  });
  // Shader-driven segmented rain: one draw and no per-drop CPU update.
  const rainN=1050,R=new Float32Array(rainN*2*3);
  for(let i=0;i<rainN;i++){
    const X=rand()*36-18,Y=rand()*12,Z=rand()*31-14,L=.56+rand()*.67;
    R.set([X,Y,Z,X+.052*L,Y+.37*L,Z+.062*L],i*6);
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(R,3));
  const rMat=new THREE.ShaderMaterial({uniforms:{t:{value:0},opacity:{value:.24}},transparent:true,depthWrite:false,
    vertexShader:`uniform float t;varying float A;varying vec3 rp;${coverGLSL}
       void main(){vec3 p=position;float wind=sin(t*.53)*.36;
       p.y=mod(p.y-t*6.6,12.);p.x=mod(p.x+t*.80+wind+18.,36.)-18.;p.z=mod(p.z+t*.65+14.,31.)-14.;
       A=(1.-shelter(p.xz)*(1.-smoothstep(2.12,2.52,p.y)))*smoothstep(0.,.22,p.y)*(1.-smoothstep(8.5,11.,p.y));
       rp=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader:`uniform float opacity;varying float A;varying vec3 rp;
       void main(){
       vec3 rainLit=vec3(.61,.72,.78);
       float lamp=exp(-dot(rp-vec3(1.1,2.37,1.94),rp-vec3(1.1,2.37,1.94))*.64)+
         exp(-dot(rp-vec3(-4.9,2.36,1.95),rp-vec3(-4.9,2.36,1.95))*.58);
       gl_FragColor=vec4(mix(rainLit,vec3(1.,.72,.44),min(1.,lamp)),A*opacity*(.71+lamp*.60));
       }`});
  const rain=new THREE.LineSegments(geo,rMat);rain.frustumCulled=false;world.add(rain);
  function update(t,dt,state={}){
    time=t;wx.value=t;dressing.update(t,state);
    const sky=state.sky==='clear'?0:state.sky==='storm'?1:.58;
    const opened=Boolean(state.flooded||state.gateOpen||state.gateOpened);
    seaMat.uniforms.uTime.value=t;
    const gateGoal=opened?1.63:.39;
    floodDoor.position.y=lerp(floodDoor.position.y,gateGoal,1-Math.exp(-Math.min(.05,dt||.016)*2.4));
    const seaGoal=opened?-.56:-.76;
    sea.position.y=lerp(sea.position.y,seaGoal,1-Math.exp(-Math.min(.05,dt||.016)*.85));
    floodedMat.opacity=lerp(floodedMat.opacity,opened?.68:0,1-Math.exp(-Math.min(.05,dt||.016)*1.9));
    marketFlood.visible=floodedMat.opacity>.006;
    rMat.uniforms.t.value=t;
    const dtS=Math.min(.05,dt||.016);
    const ease=1-Math.exp(-dtS*.70);
    cloudCover.value=lerp(cloudCover.value,.29+sky*.65,ease);
    rainAmount.value=lerp(rainAmount.value,sky,ease);
    const pulse=t%21.7;
    flash.value=sky>.85?.68*Math.exp(-Math.abs(pulse-13.2)*27)+.41*Math.exp(-Math.abs(pulse-13.41)*41):0;
    // Slow cloud gaps change the light directionality without a global CSS filter.
    const moving=state.reducedMotion?0:.65*Math.sin(t*.095)+.35*Math.sin(t*.213+.4);
    const bank=Math.max(0,Math.min(1,cloudCover.value*.82-moving*.15));
    sun.color.lerpColors(gold,storm,bank*.59);
    sun.intensity=1.82+(.28+.22*moving)*(1-sky*.6)+flash.value*2.15;
    hemi.intensity=1.19+bank*.14+flash.value*.33;
    seaBounce.intensity=.24+bank*.11;
    scene.fog.color.lerpColors(fogBase,fogDark,bank*.72);
    scene.fog.density=.0141+.0032*bank;

    rMat.uniforms.opacity.value=.22*rainAmount.value;
    // Fabric reacts to the same direction as drop drift; normals are recomputed 12 times/s.
    if(Math.floor(t*12)!==Math.floor((t-dtS)*12))for(const item of sailcloth){
      const {p,geo,base,w,d,x}=item;
      for(let j=0;j<p.count;j++){
        const x0=base[j*3],z0=base[j*3+2],edge=Math.min(1,Math.abs(x0/w)*.53+Math.abs(z0/d)*1.95);
        p.array[j*3+1]=base[j*3+1]+Math.sin(t*2.9-z0*4.1-x0*1.7+x*.37)*edge*(.022+.051*rainAmount.value);
      }
      p.needsUpdate=true;geo.computeVertexNormals();
    }
    rain.visible=rainAmount.value>.06&&!state.interior&&!state.reducedMotion;
    practicals.forEach((p,i)=>{p.intensity=([20,17,12,18,7,10,5][i]||9)*(.9+.065*Math.sin(t*2.63+i)+.027*Math.sin(t*7.54+i*.47));});
  }
  return {root:world,sea,rain,marketFlood,quay,ready,setContacts,lamps:practicals,floodDoor,update,
    landmarks:{spawn:[0,0,0],mira:[-3,0,-1],market:[-8,0,-7],gate:[10.15,0,.56],pier:[3,.08,7],gangway:[5,.35,10.27],ferry:[7.3,.55,10.35]},
    groundY(x,z){
      if(z<2.85)return 0;
      if(x>=1.78&&x<=4.25&&z<11.4)return .08;
      if(x>=4.12&&x<6.05&&Math.abs(z-10.27)<.5)return .135+(x-4.12)*.2;
      if(z>3.94&&z<13.31&&Math.abs(x-8)<boatWidth(z-8.6))return .55;
      return null;
    }};
}
