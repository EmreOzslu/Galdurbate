export const fresh=()=>({met:false,manifest:false,seal:false,route:null,outcome:null,battle:null,epilogue:false,choice:null});
export function restore(data){const s=fresh();if(!data||typeof data!=='object')return s;for(const k of ['met','manifest','seal','epilogue']) s[k]=data[k]===true;s.route=['kanıt','vana','kanal','çatışma'].includes(data.route)?data.route:null;s.outcome=['kurtuldu','ulaşıldı'].includes(data.outcome)?data.outcome:null;s.choice=['koru','yayımla'].includes(data.choice)?data.choice:null;return s;}
export const objective=s=>s.epilogue?'Gece bitti · Veyr seni hatırlayacak':s.outcome?'Kampa dön · Mira ile konuş':s.route?'Vapurun güvertesine çık':!s.met?'Mira’yla iskelede konuş':s.manifest&&s.seal?'Sete git · Kanıtın hazır':'İskele ve pazarda iz sür · Sonra sete git';
export function route(s,method){if(!s.met||s.route)return false;if(method==='kanıt'&&!(s.manifest&&s.seal))return false;if(!['kanıt','vana','kanal','çatışma'].includes(method))return false;s.route=method;return true;}
export function resolve(s){if(!s.route||s.outcome)return false;s.outcome=s.route==='vana'||s.route==='kanıt'?'kurtuldu':'ulaşıldı';return true;}
export function reserveEnding(s,choice){if(!s.outcome||s.epilogue||!['koru','yayımla'].includes(choice))return false;s.choice=choice;s.epilogue=true;return true;}
export const battleStart=()=>({hero:0,guard:4,hp:5,enemy:3,turn:0,done:false,win:false,riposte:false});
export function battleStep(b,a){
 if(!b||b.done)return false;const v=b.guard-b.hero;
 if(a==='attack'&&(v>1||v<=0))return false;
 if(a==='move'&&(v<=1))return false;
 if(!['move','attack','block','lever','retreat'].includes(a))return false;
 if(a==='lever'&&b.hero<2)return false;
 if(a==='retreat'){b.done=true;b.riposte=false;return true;}
 const riposte=b.riposte===true;b.riposte=false;
 if(a==='move')b.hero++;
 if(a==='attack')b.enemy=Math.max(0,b.enemy-(riposte?2:1));
 if(a==='lever'||b.enemy<=0){b.done=true;b.win=true;return true;}
 b.turn++;
 if(b.guard-b.hero>1)b.guard--;
 else if(a==='block')b.riposte=true;
 else b.hp--;
 if(b.hp===0)b.done=true;
 return true;
}
