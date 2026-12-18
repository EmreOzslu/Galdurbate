(function(){
 const LOC={
  quay:{title:"Kırık İskele", art:"quay", label:"İskele"},
  market:{title:"Çatlak Pazar",art:"market",label:"Pazar"},
  gate:{title:"Set Kapısı",art:"quay",label:"Set"},
  ship:{title:"Kayıp Vapur",art:"quay",label:"Vapur"},
  camp:{title:"Yel İzi Kampı",art:"camp",label:"Kamp"}
 };
 const PROF={setci:{name:"Set Muhafızı",desc:"Vinç ve su kapaklarında uzman. Çatışmada ön safta.",trait:"Rıhtım Emeği"},katip:{name:"Tuz Kâtibi",desc:"Defterleri ve tanıkları iyi okur. Çatışmada mesafesini korur.",trait:"Soğuk Mürekkep"}};
 const EV={bell:["Çan sürçmesi","Vapurun çanı derine vurmuyor. Sesi, karaya yakın bir boşlukta asılı kalıyor."],ribbon:["Kaptanın bağı","Kurtarılan çocuk, Mira’nın bir yolcuya taktığı açık mavi bağı hatırlıyor."],cargo:["Ters yüz edilmiş yük defteri","Bir rota silinmiş. Kâğıda bastırılmış eski isim: Kırlık, gece geçişi."],seal:["Çifte mühür","Karantina evrakındaki mühür, resmî kalıptan bir diş eksik. Emri imzalayan belli değil."],chain:["Kuru zincir","Vapur açık denizde olsaydı su hattındaki zincir ıslak olurdu. Biri onu yakında saklıyor."],witness:["Kayıttan silinen tanık","Hafızası alınan yolcu bir isim söyleyemiyor; fiziksel bağı ve defterdeki çentiği hâlâ taşıyor."],whisper:["Erel’in itirafı","Çan yükseldiğinde şehri koruyor. Erel, bir insanın isminin de aynı anda kısaldığını duydu."]};
 const RESULT={
  accord:{name:"Sessiz dönüş",cost:"Kaptanın güveni kaldı. Delilleri Meclis’e açmadan yolcuları korudun; hukuki kanıtın eksik.",quay:"Söndürülmüş fenerin yeniden yandığını görüyorsun. İskelenin altında ıslak bir battaniye, üstünde bakır bir tas var.",camp:"Mira tası sana doğru iter. “Kâğıtta yokuz diye hayatta olmadığımızı sanırlarsa yanılırlar.”",ep:"Rıhtımın altında yeni bir ocak yanıyor. Meclis hâlâ boş bir manifestoya bakıyor."},
  tunnel:{name:"Görünmeyen geçiş",cost:"Yolcular görünmeden kurtuldu. Kanıt olarak güzergâhı biliyorsun; giriş suya gömüldü.",quay:"Eski kanal zincirlerle kapatılmış. Rıhtım taşının altına biri yeni bir ok oymuş: su düzeyinin üstüne doğru.",camp:"Erel sessizce kulağını toprağa dayar. “O geçit yarın olmayacak. Ama geçenler olacak.”",ep:"Kapalı kanalın yanında biri kuru ayakkabılar bırakmış. Bir ismin hatırlanması böyle başlıyor."},
  gate:{name:"Su hattı",cost:"Vanayı kullanarak vapuru kıyıya çektin; tahliye görünür oldu ama alt satıcıların tezgâhları su aldı.",quay:"Su çekilirken Pazar’ın alt raflarından kopan tahta parçaları burada sürükleniyor. Kurtarılanlar battaniyeleri sırılsıklam tezgâh sahiplerine veriyor.",camp:"Mira kıyıya bakar. “Onları karaya çıkardık. Şimdi kimin evine dönebildiğini say.”",ep:"Vapur iskelede. Pazar taşında yeni bir su çizgisi var ve gece pazarı bu kez daha yukarıda."},
  combat:{name:"Açık hesap",cost:"Muhafız hattı kırıldı, kaptan seni duydu. Meclis ihbarı ve tanıklar bunun gizli kalmayacağını söylüyor.",quay:"Karantina levhası çatlamış. Nöbet kulübesi mühürlü; insanlar üstünden geçerken yere bakıyor.",camp:"Erel kırık tokasını ateşten uzakta tutar. “Bir kapıyı tuttun. Şimdi bütün şehir onun kırıldığını biliyor.”",ep:"Kıyı açıktır ama meydan sessiz. Bu gecenin adı artık söylenti değil, tutanaktır."},
  retain:{name:"Gece nöbeti",cost:"Manifestoyu sakladın. Gündüz vereceğin kararı bekleyen insanlar bu gece yer değiştirdi.",quay:"Meclis’in nöbeti yaklaşırken küçük tekne izleri tersaneye dönüyor.",camp:"Mira sana mühürlü zarfa dokunmadan bakar. “Kâğıdın kapalı kalması da bir seçim.”",ep:"Vapurun davulu sustu. Açılmayan zarfın ağırlığı, direnmenin başka bir biçimi."}
 };
 function seed(v){return (v>>>0)||197867;}
 function fresh(name,prof,startSeed=197867){return {version:1,name:String(name||"Adsız Yolcu").trim().slice(0,24)||"Adsız Yolcu",prof:PROF[prof]?prof:"setci",rng:seed(startSeed),loc:"quay",quest:"rescue",e:{},team:{mira:0,erel:0},flags:{},log:[],mode:"story",combat:null,result:null,pendingRoute:null,roll:null,savedAt:0};}
 function rand(s){let a=s.rng>>>0;a^=a<<13;a^=a>>>17;a^=a<<5;s.rng=a>>>0;return s.rng/4294967296;}
 function add(s,key){if(!s.e[key]){s.e[key]=true;push(s,EV[key][0]);}}
 function push(s,n){s.log.push(n);if(s.log.length>36)s.log.shift();}
 function canMove(s){return s.quest!=="rescue"&&s.quest!=="intro"&&s.mode==="story";}
 function rows(s){
  const O=(id,label,sub,tag="")=>({id,label,sub,tag});
  if(s.quest==="rescue")return [
   O("rope","Halatı su hizasından çöz","Şiddete başvurmadan sandala in.","Merhamet"),
   O("crane","Vinç kolunu aç; sandalı rıhtıma al","Emek gerektirir, bakım hattını da açar.","Zanaat"),
   O("watch","Muhafızı çağır","En görünür yol. Kentin kayıtlarına girersin.","Otorite")];
  if(s.quest==="intro")return [O("mira","Mira’ya çocuğun sözünü aktar","Vapurun adını ilk kez duy."),O("listen","Çanı dinle. Önce biraz düşün.","Çanın sesinden farklı bir bilgi edin.")];
  if(s.quest==="ended"){
   if(s.loc==="quay"&&!s.flags.epilogue)return [O("epilogue","Ertesi sabah rıhtıma dön","Kararının fiziksel sonucuna bak.")];
   if(s.loc==="camp"&&!s.flags.debrief)return [O("debrief","Ateşin başına otur","Yoldaşlar kararını kendi dilleriyle anlatır.")];
   return [];
  }
  if(s.loc==="quay")return [
   !s.e.chain&&O("inspect","Vapur zincirini ve su çizgisini incele","Gemi nerede olabilir?","Delil"),
   O("toMarket","Pazara yürü","Yük ve mühür izlerini araştır."),
   O("toShip","Vapura giden servis yoluna çık","Kaptanla görüş ya da alttan dolaş.")].filter(Boolean);
  if(s.loc==="market")return [
   !s.e.cargo&&O("ledger","Su basmış defteri yana yatır","Mürekkep döküldüğü iki rota bırakmış.","Delil"),
   !s.e.seal&&O("seal","Damgacıdan resmî kalıbı iste","Karantina emrindeki küçük hatayı ara.","Delil"),
   !s.flags.erel&&O("erel","Çancı Erel’i dinle ve yanına al","Bir devlet görevlisi niçin ismini gizliyor?","Yoldaş"),
   O("toShip","Delillerle vapura dön","Mira, konuşmaya hâlâ açık.")].filter(Boolean);
  if(s.loc==="gate")return [
   O("gate","Su kapağını çevir; vapuru yana al",s.prof==="setci"?"Kolun ağırlığını biliyorsun. Tahliye açıkta, pazar alt sırası ıslanacak.":"Mira kolu tutar, sen kilidi açarsın. Pazar alt sırası ıslanacak.","Çevre"),
   O("fight","Set muhafızının önünü kes","Sıra tabanlı mücadele. Vana koluna da ulaşabilirsin.","Çatışma"),
   O("toMarket","Seti geçmeden geri çekil","Önce tanık ve belge topla.")];
  if(s.loc==="ship"&&s.pendingRoute)return [
   O("protect","Yolcuları açığa çıkarmadan tahliye et","Manifestoyu kapalı tut; rıhtımdaki insanlar senin tanığın olsun."),
   O("disclose","Manifestoyu açıkça yayımla","Kanıt korunur, yolcuların kimliği açığa çıkar."),
   O("retain","Bunun kararını gece ver","Manifestoyu şimdilik yanında tut.")];
  if(s.loc==="ship")return [
   (s.e.cargo&&s.e.seal)&&O("accord","İki bağımsız delili Mira’ya göster","Sahte emri kanıtlayan iki parça birleşiyor. Zar gerekmiyor.","Kanıt"),
   !(s.e.cargo&&s.e.seal)&&!s.flags.tried&&O("roll","Kaptanın güvenini kazanmayı dene",oddsText(s),"2Z6"),
   O("tunnel","Bakım kanalına gir","Tanık konuşamazsa fiziksel bir iz ara. Kanal yalnız bir kez açık kalacak.","Gizlilik"),
   O("toGate","Vapurun kıyıdaki vinç hattına çık","Kıyı vanasını veya muhafızı kullan.")].filter(Boolean);
  if(s.loc==="camp")return [
   !s.e.whisper&&O("whisper","Erel’in ateşin başındaki sözünü dinle","Çanın nasıl çalıştığını anlatmasını bekle.","Lore"),
   O("toShip","Ateşi söndürüp vapura dön","Geçitler seni hâlâ bekliyor.")].filter(Boolean);
  return [];
 }
 function scoreRoll(a,b,bonus){const n=a+b+bonus;return n>=10?"full":n>=7?"cost":"fail";}
 function bonus(s){return (s.prof==="katip"?2:0)+(s.e.ribbon?1:0)+(s.e.chain?1:0)+(s.team.mira>=2?1:0);}
 function odds(s){let d={full:0,cost:0,fail:0};for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)d[scoreRoll(a,b,bonus(s))]++;return d;}
 function oddsText(s){let d=odds(s);return "2Z6 + "+bonus(s)+" · "+Math.round(d.full*100/36)+"% tam, "+Math.round(d.cost*100/36)+"% bedelli başarı.";}
 function begin(s,r,why){s.pendingRoute=r;s.loc="ship";s.quest="resolve";add(s,"witness");s.flags[why]=true;push(s,"Vapura ulaşıldı: "+RESULT[r].name);}
 function end(s,r){s.result=r;s.pendingRoute=null;s.quest="ended";s.loc="quay";push(s,RESULT[r].name);}
 function act(s,id){
  if(!rows(s).some(x=>x.id===id))return false;
  if(["rope","crane","watch"].includes(id)){s.flags.rescue=id;s.quest="intro";s.team.mira+=id==="watch"?0:1;if(id==="rope")add(s,"ribbon");if(id==="crane")add(s,"chain");push(s,"Sandal rıhtıma alındı.");}
  else if(id==="mira"||id==="listen"){s.quest="open";s.flags.mira=true;if(id==="listen")add(s,"bell");else s.team.mira++;push(s,"Mira ekibe katıldı.");}
  else if(id==="inspect"){add(s,"chain");}
  else if(id==="ledger"){add(s,"cargo");}
  else if(id==="seal"){add(s,"seal");}
  else if(id==="whisper"){add(s,"whisper");s.flags.erel=true;s.team.erel++;}
  else if(id==="erel"){s.flags.erel=true;s.team.erel++;push(s,"Erel ekibe katıldı.");}
  else if(id==="toMarket"||id==="toShip"||id==="toGate")s.loc={toMarket:"market",toShip:"ship",toGate:"gate"}[id];
  else if(id==="accord"){s.team.mira+=2;begin(s,"accord","proof");}
  else if(id==="tunnel"){s.team.erel++;begin(s,"tunnel","channelFlooded");}
  else if(id==="gate"){s.team.erel--;begin(s,"gate","marketFlooded");}
  else if(id==="roll"){
   s.flags.tried=true;const b=bonus(s),xs=[1+Math.floor(rand(s)*6),1+Math.floor(rand(s)*6)],kind=scoreRoll(...xs,b);s.roll={xs,b,kind};
   if(kind==="full"){s.team.mira++;begin(s,"accord","talk");}
   else if(kind==="cost"){s.team.mira--;add(s,"chain");begin(s,"accord","promisedSilence");}
   else {add(s,"chain");s.team.mira--;push(s,"Mira seni geri çevirdi, ama gizli bağlama zincirini ele verdi.");}
  }
  else if(id==="fight"){s.flags.fought=true;s.mode="combat";s.combat=null;}
  else if(id==="protect"){s.team.mira++;end(s,s.pendingRoute);}
  else if(id==="disclose"){s.flags.disclosed=true;s.team.mira--;s.team.erel++;end(s,s.pendingRoute);}
  else if(id==="retain")end(s,"retain");
  else if(id==="epilogue")s.flags.epilogue=true;
  else if(id==="debrief"){s.flags.debrief=true;push(s,"Kamp: bu geceyi hatırlayacaklar.");}
  return true;
 }
 function combatDone(s,status,reason){
  s.mode="story";s.combat=null;
  if(status==="win"){begin(s,reason==="lever"?"gate":"combat","setDone");s.team.erel-=reason==="lever"?0:1;}
  else{s.loc="gate";s.flags.retreat=status;add(s,"chain");push(s,status==="loss"?"Ekip geri sürüldü. Bakım kanalı ve konuşma hâlâ açık.":"Ekip geri çekildi. Diğer yollar duruyor.");}
 }
 function locationText(s){
  if(s.quest==="rescue")return {k:"VEYR · GELGİT ÖNCESİ",title:"Sandal kopmak üzere.",p:"Taşların arasından çekilen su, paslı zinciri her vuruşta biraz daha geriyor. Sandalın içinde bir çocuk var. Sana bakıyor ama bağırmıyor.",npc:"mira",line:"“Bir şey yapacaksan şimdi yap. Çan üçüncü kez çalmadan.”"};
  if(s.quest==="intro")return {k:"KURTARILAN ÇOCUK",title:"Kırlık, dedi.",p:"Çocuk kuru bir yere çıkar çıkmaz vapurun adını söyledi. Veyr’de o isimde bir vapur olmadığını herkes biliyor. En azından herkes öyle hatırlıyor.",npc:"mira",line:"“Ben de o vapuru tanıyorum. Ama bunu pazarda söylediğimi duyarsan inkâr ederim.”"};
  if(s.quest==="ended"){
   const r=RESULT[s.result],dis=s.flags.disclosed?" Açık listeyi gören Meclis, yolcuların isimlerini de öğrendi.":"";
   if(s.loc==="camp")return {k:"YOLDAŞLAR · GECE",title:"Ateşin başı",p:s.flags.debrief?r.camp:"Kuru tahta gecenin boyunca ateşi tutuyor. Yoldaşların senden emir değil, birkaç kelime bekliyor."};
   if(s.flags.epilogue)return {k:"BÖLÜM SONU",title:r.name,p:r.ep+dis};
   return {k:"KARARIN İZLERİ",title:r.name,p:(s.loc==="market"&&s.flags.marketFlooded?"Alt sıranın tezgâhları kapanmış. Kimse kimin suyu açtığını sormuyor; herkes biliyor.":r.quay)+dis};
  }
  if(s.loc==="market")return {k:"MAHALLE · PAZAR",title:"Çatlak Pazar",p:"Tuz torbaları ve boş kayıt kutuları çadırların altında birbirine dayanmış. Biri Pazar’ın bütün kalemlerini kuru tutuyor; mürekkebin Veyr’de kıyıdan eski bir işi var.",npc:"erel",line:"“Yazılmış her isme güvenme. Silinmiş bir isme ise dikkatle bak.”"};
  if(s.loc==="gate")return {k:"SET · KONTROL NOKTASI",title:"Karantina Emri",p:s.flags.retreat?"Korkulukta bıraktığın iz açık. Muhafızlar kapıyı tutuyor; su kapağına ulaşabilirsen hâlâ rota var.":"Set, suyu olduğu kadar insanı da tutuyor. İki muhafız ağır zincirin başında, vana kolu hemen arkalarında."};
  if(s.loc==="camp")return {k:"KAMP · AKŞAM",title:"Yel İzi Kampı",p:"Yama yapılmış bir ceket ateşin yanında kurumaya bırakılmış. Çan uzakta vurduğunda Erel’in eli kısa bir an duruyor.",npc:"erel",line:s.e.whisper?"“Bunun bir dua olduğunu sanırdım. Şimdi bana bir hesap defteri gibi geliyor.”":"“Bir sesi kimse hatırlamıyorsa onun hiç çıkmadığını nasıl kanıtlayacaksın?”"};
  if(s.loc==="ship")return {k:s.pendingRoute?"SON KARAR · MANİFESTO":"İSİMSİZ VAPUR",title:s.pendingRoute?"Zarfın İçindeki İsimler":"Vapur Burada",p:s.pendingRoute?"Vapur bir an rıhtımdan uzaklaşıp tekrar yanaşıyor. Zarfın içinde korumaya çalıştığın insanların isimleri var. Delili paylaşmak gerçeği yaşatır; isimleri de başkalarının eline verir.":"Gövdedeki harfler kazınmış. Su çizgisinin üstündeki çentikler eski ismi ele veriyor. Kaptan sana bakıyor; önce kimin adına geldiğini sormuyor.",npc:"mira",line:s.pendingRoute?"“Sırf onları görsünler diye korumaya çalışmadım.”":"“Kâğıtta yolcu yok. Kâğıda inanacaksan, burada ne işin var?”"};
  return {k:"İSKELE · ALÇAK SU",title:"Boş Bir Rıhtım Değil",p:"Su çekilince tuzlu bir zincir ortaya çıktı. Vapura giden yol yalnız meydandan geçmiyor. Bu gece kentin kayıtlarında olmayan birileri evlerine dönmek istiyor."};
 }
 globalThis.KGStory={LOC,PROF,EV,RESULT,fresh,rows,act,canMove,locationText,combatDone,odds,scoreRoll};
})();
