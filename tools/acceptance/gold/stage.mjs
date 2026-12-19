const game=document.querySelector('#game'), el=id=>document.getElementById(id);
const clipNames={Walk:'Yürüyüş',Idle:'Bekleme',Listen:'Dinliyor',Talk:'Konuşuyor',Concern:'Düşünüyor'};
const buttons=[...document.querySelectorAll('[data-step]')];
for(const button of buttons){button.disabled=true;button.onclick=()=>game.contentWindow.postMessage({kind:'veyr-gold-command',step:button.dataset.step},location.origin);}
el('reset').onclick=()=>{for(const button of buttons)button.disabled=true;game.src='oyun/?adim=1';el('scout').textContent=el('mira').textContent='Bekliyor';el('contact').textContent='Ölçüm yok';};
window.addEventListener('message',ev=>{
 if(ev.source!==game.contentWindow||ev.origin!==location.origin||ev.data?.kind!=='veyr-gold-status')return;
 const d=ev.data;for(const button of buttons)button.disabled=!d.ready||(['signal','brace'].includes(button.dataset.step)&&d.reduced);
 el('scout').textContent=d.brace?'Uzanıyor':d.phase==='pivot'?'Dönüyor':(clipNames[d.actorClip]??'Bekleme');
 el('mira').textContent=d.signal?'El işareti':d.mode==='mira'?(clipNames[d.otherClip]??'Dinliyor'):'Bekleme';
 el('contact').textContent=typeof d.slip==='number'?(d.slip*1000).toFixed(1)+' mm anlık sapma':'Ölçüm yok';
 el('camera').textContent='İzometrik'+(d.mode==='mira'?' · %15 yakın':'');
 window.goldProof=d;
});
