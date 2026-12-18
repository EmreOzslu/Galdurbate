// Real weathered planks, shared by the dock and cabin with metre-scaled UVs.
// Batching, geometry and collision remain owned by each scene.
const images=[
 ['map',new URL('./assets/wharf-diff.webp',import.meta.url).href,true],
 ['normalMap',new URL('./assets/wharf-normal.webp',import.meta.url).href,false],
 ['roughnessMap',new URL('./assets/wharf-rough.webp?no-inline',import.meta.url).href,false],
];
let loading;
export function wharfMaps(T){
 if(typeof document==='undefined')return Promise.resolve(null);
 if(!loading){
  let timeout;
  loading=Promise.race([Promise.all(images.map(([key,url,color])=>new T.TextureLoader().loadAsync(url).then(map=>{
    map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
    map.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;
    return [key,map];
  }))).then(Object.fromEntries),new Promise(res=>{timeout=setTimeout(()=>res(null),5300);})])
   .catch(()=>null).finally(()=>clearTimeout(timeout));
 }
 return loading;
}

export function installWharfWood(T,maps,m,{wet={value:0},interior=false,tint=0xf1e8d7}={}){
 if(!maps||!m?.isMeshStandardMaterial)return false;
 Object.assign(m,maps);m.color.setHex(tint);m.roughness=interior?.97:.89;
 m.normalScale.setScalar(interior?.67:.83);m.metalness=0;
 m.onBeforeCompile=s=>{
  s.uniforms.uWharfWet=wet;s.uniforms.uWharfInterior={value:interior?1:0};
  s.vertexShader='varying vec3 vWharfP; varying vec3 vWharfSide;\n'+s.vertexShader.replace('#include <project_vertex>',`
  vec4 wharfP=vec4(transformed,1.);
  vec3 wharfSide=normal;
  #ifdef USE_INSTANCING
   wharfP=instanceMatrix*wharfP;
   wharfSide=mat3(instanceMatrix)*wharfSide;
  #endif
  vWharfP=(modelMatrix*wharfP).xyz;
  vWharfSide=normalize(mat3(modelMatrix)*wharfSide);
  #include <project_vertex>`);
  const chunks=T.ShaderChunk;
  const swap=(name,ident)=>chunks[name].replace(new RegExp('\\b'+ident+'\\b','g'),'wharfUV');
  s.fragmentShader='varying vec3 vWharfP; varying vec3 vWharfSide; uniform float uWharfWet,uWharfInterior;\n'+s.fragmentShader
   .replace('#include <map_fragment>',`
    vec3 side=abs(vWharfSide);
    vec2 xy=vec2(vWharfP.y,vWharfP.x), yz=vWharfP.yz;
    vec2 vertical=side.z>side.x?xy:yz;
    vec2 acrossTop=(uWharfInterior>.5&&vWharfP.y<.23)?vWharfP.xz:vWharfP.zx;
    vec2 coords=side.y>.62?acrossTop:vertical;
    vec2 wharfUV=coords*vec2(.52,.38)+vec2(.11,.29);
    ${swap('map_fragment','vMapUv')}
    float grainPatina=.92+.10*sin(dot(vWharfP,vec3(.58,.24,.88)))+.06*cos(dot(vWharfP,vec3(1.39,.91,.73)));
    float exposedFilm=uWharfWet*(.47+.37*sin(dot(vWharfP,vec3(.62,.21,1.03)))*.5);
    float thresholdFilm=.24*smoothstep(.85,1.81,vWharfP.z)*(1.-smoothstep(.42,.94,abs(vWharfP.x)));
    float woodFilm=mix(exposedFilm,thresholdFilm,uWharfInterior);
    diffuseColor.rgb*=grainPatina*mix(vec3(1.14,1.12,1.08),vec3(.68,.79,.80),woodFilm);
    `)
   .replace('#include <roughnessmap_fragment>',`
    ${swap('roughnessmap_fragment','vRoughnessMapUv')}
    roughnessFactor=clamp(roughnessFactor-.27*woodFilm,.28,.98);
   `)
   .replace('#include <normal_fragment_begin>',swap('normal_fragment_begin','vNormalMapUv'))
   .replace('#include <normal_fragment_maps>',swap('normal_fragment_maps','vNormalMapUv'));
 };
 m.customProgramCacheKey=()=> 'veyr-wharf-grain-pbr-1';m.needsUpdate=true;
 return true;
}
