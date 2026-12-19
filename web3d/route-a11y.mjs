// Keep a focused route key on the route itself, not the 3D nearby NPC.
const trail=document.getElementById('trail'),toggle=document.getElementById('routeToggle'),list=document.getElementById('routeList');
if(trail&&toggle&&list){
 trail.addEventListener('keydown',e=>{
  if(trail.hidden||e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
  const button=e.target?.closest?.('button');
  if(button!==toggle&&(!button||list.hidden||!list.contains(button)))return;
  if(e.key==='Enter')e.stopPropagation();
  else if(e.key==='Escape'&&!list.hidden){e.preventDefault();e.stopPropagation();toggle.click();toggle.focus({preventScroll:true});}
 });
 list.addEventListener('click',e=>{
  if(e.detail!==0||list.hidden)return;
  const selected=e.target?.closest?.('button');
  if(!selected||!list.contains(selected))return;
  queueMicrotask(()=>{if(!trail.hidden&&list.hidden&&(document.activeElement===selected||document.activeElement===document.body))toggle.focus({preventScroll:true});});
 },true);
}
