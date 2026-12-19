import {battleStep} from './rules.mjs';
const options=Object.freeze([
 ['kanıt','Kanıtı göster','İkna','Seti zorlamadan aç. Alt pazara su indirme.'],
 ['vana','Vanayı aç','Çevre','Vapuru yana indir. Alt pazarı su basabilir.'],
 ['kanal','Bakım kanalına gir','Gizlice','Nöbetçinin yanından geçmeden güverteye çık.'],
 ['çatışma','Muhafızla yüzleş','Taktik','Yalnızca dövüşmek zorunda değilsin; işaret kolu da yolu açar.'],
]);
export function gateCards(state){
 const missing=[!state.manifest?'Yolcu listesi':null,!state.seal?'Sahte mühür':null].filter(Boolean);
 return options.map(([key,label,kind,hint])=>({key,label,kind,hint:key==='kanıt'&&missing.length?'Eksik: '+missing.join(' ve ')+'.':hint,
  blocked:key==='kanıt'&&missing.length>0}));
}
const outcomes=Object.freeze({
 kanıt:['Kanıtla açtın','Pazar kuru kaldı. Yolcular kıyıya çıktı.'],
 vana:['Vanayla açtın','Yolcular çıktı. Alt pazar su altında kaldı.'],
 kanal:['Kanaldan geçtin','Bazı yolcuları güvertede buldun.'],
 çatışma:['Muhafızın hattını geçtin','Bazı yolcuları güvertede buldun.']
});
export function ferryMemory(route){return outcomes[route]??null;}
export const closingCards=Object.freeze([
 ['koru','Yolcuların adlarını koru','Mahremiyet','İsimleri sakla. Olanı bilenler az kalacak.'],
 ['yayımla','Defteri meydanda oku','Şeffaflık','Aileler gerçeği öğrensin. İsimler de ortaya çıkacak.']
]);
const ACTS=Object.freeze([
 ['move','İlerle','Konum'],['attack','Vur','Saldırı'],['block','Savun','Tepki'],
 ['lever','Kolu çek','Çevre'],['retreat','Geri çekil','Çıkış']
]);
export function battleCards(b){
 if(!b||b.done)return [];
 return ACTS.map(([key,label,kind])=>{
  const copy={...b},ok=battleStep(copy,key);
  let hint='';
  if(!ok)hint=key==='lever'?'İşaret koluna kadar ilerle.':key==='attack'?'Menzil: bitişik adım.':'Muhafızın önüne daha fazla ilerleyemezsin.';
  else if(key==='retreat')hint='Bu çatışma biter; diğer yollar kapanmaz.';
  else if(copy.win)hint=key==='lever'?'Muhafızı düşürmeden geçidi aç.':'Bu hamle karşılaşmayı bitirir.';
  else if(key==='block')hint=copy.riposte?'Darbeyi karşıla; sonraki vuruşuna karşılık fırsatı aç.':'Bekle; muhafız menzile yaklaşır.';
  else {const bits=[];
   if(copy.enemy<b.enemy)bits.push('Muhafız −'+(b.enemy-copy.enemy)+' can');
   if(copy.hp<b.hp)bits.push('İzci −'+(b.hp-copy.hp)+' can');
   if(copy.guard!==b.guard)bits.push('Muhafız yaklaşır');
   hint=bits.length?bits.join(' · ')+'.':'Kolu erişilebilir hâle getir.';
  }
  return {key,label,kind,hint,blocked:!ok};
 });
}
export function tacticalSlots(b){
 return Array.from({length:5},(_,i)=>({i,hero:b.hero===i,guard:b.guard===i,lever:i===2}));
}
