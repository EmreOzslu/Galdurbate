// Observe the existing dialogue controller; no additional dialogue/save state.
const panel=document.getElementById('panel');
const speaker=document.getElementById('speaker');
const title=document.getElementById('dialog-title');
const line=document.getElementById('dialog');
const choices=document.getElementById('choices');
const trace=panel?.querySelector('.ledger-trace');
if(panel&&speaker&&title&&line&&choices&&trace){
 let prior=null,entry=[];
 const sync=()=>{
  if(panel.hidden){prior=null;entry=[];trace.replaceChildren();trace.hidden=true;return;}
  const text=line.textContent.trim(),name=speaker.textContent.trim();
  if(!text||!name)return;
  if(prior&&(prior.text!==text||prior.name!==name)){
   entry.push(prior);entry=entry.slice(-3);
   trace.replaceChildren(...entry.map(({text,name})=>{
    const item=document.createElement('li'),who=document.createElement('strong');who.textContent=name;item.append(who,document.createTextNode(text));return item;
   }));
   trace.hidden=!entry.length;
  }
  prior={text,name};
  panel.dataset.ledgerSpeaker=name.toLocaleLowerCase('tr').startsWith('mira')?'mira':'port';
  [...choices.querySelectorAll('button')].forEach((b,i)=>{if(i<9&&!b.disabled)b.setAttribute('aria-keyshortcuts',String(i+1));});
 };
 const watch=new MutationObserver(sync);
 watch.observe(panel,{attributes:true,attributeFilter:['hidden']});
 for(const n of [speaker,title,line,choices])watch.observe(n,{childList:true,subtree:true});
 document.addEventListener('keydown',e=>{
  if(panel.hidden||e.repeat||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||!/^[1-9]$/.test(e.key))return;
  if(e.target?.closest?.('input,textarea,select,[contenteditable=true]'))return;
  const choice=choices.querySelectorAll('button')[Number(e.key)-1];
  if(!choice||choice.disabled)return;
  e.preventDefault();choice.click();
 });
 sync();
}
