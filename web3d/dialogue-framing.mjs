// Keep the camera angle and world position stable. The off-axis projection
// centers the cast in the visible stage rather than behind the conversation.
export function dialogueProjection(w,h,box){
 if(!(w>0&&h>0&&box?.width>0&&box?.height>0))return {x:0,y:0};
 const fillsRight=box.left>w*.36&&box.right>=w*.88&&box.height>=h*.42;
 if(fillsRight)return {x:Math.min(w*.24,(w-box.left)*.50),y:0};
 const fillsBottom=box.top>h*.30&&box.bottom>=h*.86&&box.width>=w*.55;
 if(fillsBottom)return {x:0,y:Math.min(h*.20,(h-box.top)*.44)};
 return {x:0,y:0};
}
export function approachProjection(value,target,dt,reduced=false){
 return reduced?target:value+(target-value)*(1-Math.exp(-Math.max(0,dt)*9));
}
