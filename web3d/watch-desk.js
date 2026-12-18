// Authored in project: rihtim watch desk, an open-sided berth, not a new collider.
export function addWatchDesk(T, world){
  const g=new T.Group();g.name='Mira’nın vardiya yazıhanesi';g.position.set(-3.62,0,-3.83);g.rotation.y=.045;world.add(g);
  const box=new T.BoxGeometry(1,1,1), cyl=new T.CylinderGeometry(.5,.5,1,8);
  const colors={wood:[0x483d30,.9,.01], edge:[0x6e5740,.83,.02], stone:[0x4d5350,.91,.02], iron:[0x414742,.65,.58], rope:[0x8c7251,.95,0], ink:[0x252b27,.97,0], paper:[0xa38958,.95,0], brass:[0x896341,.56,.6], cloth:[0x4b665e,.84,0], glass:[0xffbd69,.43,0]};
  const mats={};for(const [k,[color,roughness,metalness]] of Object.entries(colors))mats[k]=new T.MeshStandardMaterial({color,roughness,metalness});
  mats.glass.emissive.setHex(0xb85317);mats.glass.emissiveIntensity=.7;mats.cloth.side=T.DoubleSide;
  const tmp=new T.Object3D(), list=new Map(), q=new T.Quaternion(), up=new T.Vector3(0,1,0);
  function row(type,mat,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,shade=1,rot=null){
    const key=mat+'-'+type;let l=list.get(key);if(!l){l={geo:type==='b'?box:cyl,mat,A:[]};list.set(key,l);}
    tmp.position.set(x,y,z);tmp.scale.set(sx,sy,sz);tmp.rotation.set(rx,ry,rz);if(rot)tmp.quaternion.copy(rot);tmp.updateMatrix();
    l.A.push([tmp.matrix.clone(),shade]);
  }
  const b=(...a)=>row('b',...a), c=(...a)=>row('c',...a);
  function beam(mat,p1,p2,w,d=w,round=false,shade=1){
    const a=new T.Vector3(...p1), bb=new T.Vector3(...p2), dlt=bb.clone().sub(a), n=dlt.length();
    q.setFromUnitVectors(up,dlt.normalize());a.add(bb).multiplyScalar(.5);row(round?'c':'b',mat,a.x,a.y,a.z,w,n,d,0,0,0,shade,q);
  }
  // Tapered open corner: rear posts and single front-side post, no enclosing walls.
  for(const x of [-.86,.84]){
    for(const z of [-.66,.56]){
      if(x<0&&z>0)continue;
      b('stone',x,.067,z,.235,.135,.24,0,.03,0,.89);
      beam('wood',[x,.135,z],[x+.024,2.37,z-.021],.109,.112,false,x>0?1:.83);
      b('iron',x,1.15,z,.131,.054,.133,0,.03,0,.71);
      b('iron',x,2.20,z,.132,.061,.130,0,.04,0,.78);
    }
  }
  for(const z of [-.69,.55])beam('wood',[-1.09,2.37,z],[1.08,2.35,z],.118,.113);
  beam('edge',[.83,1.94,.57],[.37,2.35,.57],.067,.061,false,.71);
  beam('wood',[.84,2.02,-.66],[.84,2.36,-.17],.067,.063);
  beam('wood',[-.87,2.01,-.67],[-.45,2.39,-.67],.054,.054);
  for(const x of [-.86,-.42,.02,.43,.84])beam('edge',[x,2.39,-.78],[x,2.60,-.14],.039,.040,false,.7);
  // Single asymmetric waxed cloth roof; baked vertex patina and mended seams.
  const V=[], I=[], C=[], X=20,Z=10;
  function roof(x,z){
    return 2.38+.255*(1-Math.pow(Math.abs(z+.18)/.95,1.24))-.051*Math.cos(x*2.9)*(1-Math.pow(Math.abs(z)/.9,.6))+.017*Math.sin(x*8+z*5);
  }
  for(let j=0;j<=Z;j++)for(let i=0;i<=X;i++){
    const x=-1.15+i/X*2.28,z=-.84+j/Z*1.63,pig=.80+.16*Math.sin(x*25+z*9)*Math.sin(x*4-z*11);
    V.push(x,roof(x,z),z);const worn=Math.min(1,Math.abs(x)*.30+Math.abs(z)*.56);
    C.push(pig+worn*.10,pig,worn*.11+pig*.92);
    if(j&&i){const a=j*(X+1)+i;I.push(a-X-2,a-1,a-X-1,a-X-1,a-1,a);}
  }
  const cg=new T.BufferGeometry();cg.setAttribute('position',new T.Float32BufferAttribute(V,3));cg.setAttribute('color',new T.Float32BufferAttribute(C,3));cg.setIndex(I);cg.computeVertexNormals();
  mats.cloth.vertexColors=true;
  const cover=new T.Mesh(cg,mats.cloth);cover.castShadow=true;cover.receiveShadow=true;g.add(cover);
  for(const x of [-.76,-.16,.57])for(let z=-.73;z<.71;z+=.20)beam('rope',[x,roof(x,z)+.008,z],[x,roof(x,z+.17)+.008,z+.17],.009,.009,true,.69);
  for(let x=-1.08;x<1.05;x+=.17)beam('rope',[x,roof(x,.79),.79],[x+.16,roof(x+.16,.79),.79],.024,.024,true,.78);
  // One working object, readable at shoulder height: tide ledger with seal beside a lit cage.
  b('wood',.55,.806,-.38,1.19,.092,.53,0,-.04,0,.86);
  for(const [x,z] of [[.06,-.53],[1.02,-.51],[.10,-.21],[.99,-.22]])beam('wood',[x,.053,z],[x-.018,.81,z],.058,.064,false,.84);
  b('edge',.23,.865,-.28,.38,.034,.27,0,.17,0,.85);b('paper',.23,.892,-.28,.33,.019,.23,0,.17,0,.93);
  beam('ink',[.21,.907,-.393],[.24,.901,-.168],.018,.007);
  for(const [x,z,dx] of [[.12,-.30,.068],[.12,-.264,.092],[.13,-.225,.055],[.26,-.33,.065],[.27,-.29,.069],[.27,-.257,.060]])beam('ink',[x,.905,z],[x+dx,.906,z+.002],.004,.005,false,.83);
  c('brass',.60,.912,-.32,.036,.12,.036,0,0,.13);c('brass',.60,.846,-.32,.083,.022,.083);c('ink',.60,.857,-.32,.064,.01,.063);
  c('glass',.90,1.02,-.39,.10,.187,.10);c('iron',.90,.902,-.39,.157,.041,.16);c('brass',.90,1.11,-.39,.153,.035,.153);
  for(const x of [.845,.955])for(const z of [-.435,-.345])beam('iron',[x,.915,z],[x,1.101,z],.012,.012,true,.82);
  // The desk lamp is a baked local bounce quad, not a light added to every shader.
  const spill=new T.Mesh(new T.PlaneGeometry(.45,.33),new T.ShaderMaterial({transparent:true,depthWrite:false,
    uniforms:{},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v;void main(){float d=length((v-.5)*2.);gl_FragColor=vec4(.90,.47,.19,.23*(1.-smoothstep(.05,1.,d)));}'}));
  spill.rotation.x=-Math.PI/2;spill.position.set(.788,.855,-.374);g.add(spill);
  // Copper-backed hanging nameboard. Generate this original text locally; no licensed asset.
  if(typeof document==='object'){
    const cv=document.createElement('canvas');cv.width=384;cv.height=96;const ctx=cv.getContext('2d');
    if(ctx){
      ctx.fillStyle='#3b3429';ctx.fillRect(0,0,384,96);ctx.strokeStyle='#84714e';ctx.lineWidth=2;ctx.strokeRect(9,9,366,78);
      ctx.strokeStyle='#51463a';for(let i=0;i<16;i++){const y=9+i*5;ctx.beginPath();ctx.moveTo(0,y);ctx.bezierCurveTo(130,y+3,240,y-4,384,y);ctx.stroke();}
      ctx.fillStyle='#dbc995';ctx.textAlign='center';ctx.font='bold 23px Georgia,serif';ctx.fillText('VEYR  /  RIHTIM',192,43);
      ctx.fillStyle='#b0a07d';ctx.font='12px Georgia,serif';ctx.fillText('VARDİYA YAZIHANESİ',192,67);
      const texture=new T.CanvasTexture(cv);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=2;
      const label=new T.Mesh(new T.PlaneGeometry(.82,.205),new T.MeshStandardMaterial({map:texture,roughness:.89}));
      label.position.set(.06,2.075,.593);label.rotation.z=-.019;label.receiveShadow=true;g.add(label);
      b('wood',.06,2.075,.575,.86,.235,.033,0,0,-.019);
      for(const x of [-.22,.34])beam('rope',[x,2.19,.59],[x-.029,2.34,.56],.019,.019,true);
    }
  }
  for(const {geo,mat,A} of list.values()){
    const mesh=new T.InstancedMesh(geo,mats[mat],A.length);
    for(let i=0;i<A.length;i++){const [matrix,s]=A[i];mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(s,s,s));}
    mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;
    mesh.castShadow=mat==='wood';mesh.receiveShadow=mat!=='glass';g.add(mesh);
  }
  return g;
}
