(()=>{const root=document.documentElement,button=document.getElementById('fullScene'),note=document.getElementById('fullSceneMessage');
 const nativeOn=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
 let focus=false,timer=0,pending=false;
 function sync(){const on=nativeOn()||focus,label=nativeOn()?'Tam ekrandan çık':focus?'Sahne odağından çık':(document.fullscreenEnabled||document.webkitFullscreenEnabled)?'Tam ekrana geç':'Sahne odağı';
 root.classList.toggle('scene-focus',focus);button.setAttribute('aria-pressed',String(on));button.setAttribute('aria-label',label);button.title=label;}
 function say(s){clearTimeout(timer);note.textContent=s;timer=setTimeout(()=>note.textContent='',4800);}
 function fallback(){focus=true;sync();say('Sahne odağı açık. Tarayıcı çubuğu bu cihazda kalır.');}
 button.addEventListener('click',async()=>{
  if(pending)return;
  if(nativeOn()){try{await (document.exitFullscreen||document.webkitExitFullscreen)?.call(document);}catch{}sync();return;}
  if(focus){focus=false;note.textContent='';sync();return;}
  const request=(document.fullscreenEnabled&&root.requestFullscreen)||(document.webkitFullscreenEnabled&&root.webkitRequestFullscreen);
  if(!request){fallback();return;}
  pending=true;
  try{await request.call(root);if(!nativeOn()&&request===root.requestFullscreen)fallback();}
  catch{fallback();}
  finally{pending=false;sync();}
 });
 document.addEventListener('fullscreenchange',sync);document.addEventListener('webkitfullscreenchange',sync);
 addEventListener('keydown',e=>{if(e.key==='Escape'&&focus){focus=false;note.textContent='';sync();}});
 sync();
})();
