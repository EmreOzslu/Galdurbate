// Frozen, deterministic inputs shared between the old and the new harbor.
export const atlasTime=36.875;
export const atlasState=Object.freeze({route:null,flooded:false,sky:'rain',reducedMotion:false});
export const miraMark=Object.freeze([-4.00,0,1.05]);
const presets={
 harbor:{position:[.55,3.32,7.25],focus:[-3.2,.56,.52],fov:39,exposure:1.10,pose:.43},
 coat:{position:[-2.52,1.64,3.77],focus:[-4.01,1.14,1.02],fov:31,exposure:1.09,pose:.43},
 paving:{position:[-3.20,1.14,3.42],focus:[-4.26,.015,.38],fov:46,exposure:1.10,pose:.43}
};
export function atlasShot(view,aspect){
 const s=presets[view]||presets.harbor;
 return {...s,position:[...s.position],focus:[...s.focus],fov:s.fov+(aspect<.79?13:0)};
}
