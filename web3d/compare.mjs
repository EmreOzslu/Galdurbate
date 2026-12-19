export function splitView(w,h){const a=Math.floor(w/2);return [[0,0,a,h],[a,0,w-a,h]];}
export const poses={face:{fov:29,height:1.57,dist:.99},listen:{fov:34,height:1.38,dist:1.41},full:{fov:37,height:.93,dist:3.07},profile:{fov:31,height:1.54,dist:1.04}};
export function cameraPose(w,h,mode='face'){const p=poses[mode]||poses.face,aspect=w/Math.max(1,h);return {...p,aspect,fov:p.fov+(aspect<.60?7:0)};}
export function clipForMode(mode){return mode==='full'?'Walk':'Idle';}
