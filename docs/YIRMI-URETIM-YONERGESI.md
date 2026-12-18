# Kayıp Vapur | AAA görsel üretim yönergesi

**Görev:** Kayıp Vapur’un oynanabilirliğini koru. GTA 6’yı kopyalama; görsel tutarlılığı, beden ağırlığını ve mekânın gerçekliğini ölçüt al. Önce Mira’nın fener altında konuştuğu, oyuncunun ona yürüyüp devam edebildiği 20–30 saniyelik bir sahnede bu standardı kanıtla. Fragman, render ve oynanabilir sürümü üç ayrı çıktı olarak etiketle.

## 10 üretim promptu

**01 · Önce görüntüyü yönet.** Aynı sahne için keşif kamerası, omuz üstü karşı plan ve yüz yakın planı kur. Göz hattı, oyuncu silueti ve fener her üç planda da okunmuyorsa yeni detay ekleme; kompozisyonu düzelt.

**02 · Mira’yı ve oyuncuyu ayır.** Ayrı saç çizgileri, yüz oranları, beden siluetleri ve kostümler üret. Aynı yüzün ceket rengini değiştirip ikinci karakter sayma. Portreyi nötr, yan ve sert ışıkta karşılaştır.

**03 · Yüzü hareket edebilir biçimde modelle.** Göz ve ağız çevresine deformasyona uygun halka topoloji kur; ayrı göz küresi, göz kapağı, diş ve dil kullan. Güven, tereddüt ve öfkeyi önce sessiz yakın planla sınayıp sonra sese bağla.

**04 · Zemine basan bir beden yarat.** Ağırlık önce kalça ve gövdede yön değiştirsin; ayak yerinde sabit kaldığı anda gövde onun üzerinden geçsin. Merdiven, dönüş ve duruşta aynı sahneyi önden ve yandan kaydet; ayak kayması ve diz kırılması kabul edilmesin.

**05 · Diyaloğu oynat, döngüye bağlama.** Türkçe ses kaydını ağız şekillerine hizala; düşünme, nefes alma ve bakış kaçırmayı repliğe özel zamanla. Mira cümlesini bitirince yüzü ve elleri nötre aynı anda düşmesin. Onaylı kayıt yoksa sahneyi sessiz provadan öte diye sunma.

**06 · Malzemeyi yağmura göre değiştir.** Islak taşta su çukurlara otursun, demirde kenar yansımaları kalsın, kumaş koyulaşsın ama plastiğe dönmesin. Aynı zemin ıslakken ve kuruyken, aynı ışık altında farklı görünmeli. Mikro detayı dokuyla, silueti geometriyle çöz.

**07 · Üç ışık kaynağıyla planı kur.** Gökyüzünden soğuk dolgu, fenerden sıcak ana ışık, sudan zayıf yansıyan ışık kullan. Burnun ve çenenin gölgesi yüzün hacmini göstersin; dumanla, parlama efektiyle veya aşırı kontrastla kusuru örtme.

**08 · Hava dünya üzerinde iz bıraksın.** Yağmur, rüzgâr, su yüzeyi ve pelerin birbirinden bağımsız süsler gibi hareket etmesin. Rüzgâr dalgalandığında önce hafif bez tepki versin, sonra halat salınsın; yağmur saçak altında kesilsin. Feneri, köpüğü ve uzak vapuru aynı anın fiziksel parçaları gibi göster.

**09 · Oyuncunun eline kontrolü geri ver.** Yakın plan, tetikleyen gerçek 3B sahneden açılsın; konuşma bittiğinde aynı konuma ve yürüyüşe dönsün. Vana, fiziksel varil, açık/kapalı geçit ve kayıt durumu test rotalarında çalışmaya devam etsin. Dekor değişikliği eski görevleri bozmamalı.

**10 · Kaliteyi yan yana kanıtla.** Aynı ışık, kamera ve replikte önce/sonra görüntü al. Ayrı ayrı yüz oyunculuğu, beden teması, malzeme, ışık, kadraj ve kare zamanı ölç. Kusuru gösteremiyorsan giderildiğini yazma; seçili cihazda test yoksa FPS garantisi verme.

## 10 araç promptu

**11 · Blender / model.** Mira’nın yüksek ayrıntılı kaynağını ve oyun için sadeleşmiş ağını ayrı tut. Ölçek, normaller, UV ve oyuncunun gördüğü yerlerdeki yüzey ayrıntısını denetle. Düzenlenebilir dosyayla birlikte aynı kaynaktan gelen GLB/FBX üret.

**12 · Blender / rig.** Rigify veya düzenlenebilir özel bir rig ile kontrol ve deformasyon iskeletini ayır. Ayak IK, bağımsız bakış, omuz ağırlığı ve bilek burulmasını test pozlarıyla kontrol et. Tarayıcıya ve Unreal’a yalnız gereken kemikleri ve doğrulanmış klipleri ver.

**13 · Mocap / temizleme.** Lisanslı ya da kendi çektiğimiz kliplerden yürüyüş ve kısa hareket prova et. Blender’da ayak temasını sabitle, yanlış diz yönünü düzelt ve kök hareketini çıkar. Kendi pozlarından üretilen klibe ‘mocap’ deme.

**14 · Materyal / doku.** Blender veya Substance 3D Painter’da metal, keten, deri ve taş için PBR seti hazırla. Renk, normal ve pürüzlülük verisini doğru renk uzayında dışa aktar. Web’de KTX2 ve düşük cihaz profili; Unreal’da aynı görünümü taşıyan malzeme örnekleri kullan.

**15 · Unreal Engine 5 / sahne.** Uygun bir makinede ayrı UE5 benchmark projesine FBX’i Skeletal Mesh olarak aktar; kemik ve animasyonları editörde açıp denetle. Uygun masaüstü hedefinde Lumen ile ışığı, uyumlu statik çevrede Nanite ile geometriyi karşılaştır. UE çalışmıyorsa Three.js çıktısını Unreal render’ı diye gösterme.

**16 · Unreal / Control Rig ve Sequencer.** Ayak ve bakış düzeltmelerini Control Rig’de kur; aynı 20–30 saniyelik planı Sequencer’da düzenle. Movie Render Queue çıktısını oynanabilir görüntüden ayrı etiketle. UE kurulu değilse önce aktarım ve açık kabul listesi teslim et.

**17 · Three.js / tarayıcı.** Oynanabilir sürümü glTF, ışık, animasyon ve kayıt sistemleriyle ayrı geliştir. Masaüstü ve iPad’de görünümü aynı sanat yönünde tut, ancak gölge ve efekti cihaz bütçesine göre azalt. WebGL 2 yolunu doğrula; WebGPU veya Unreal yayını varmış gibi davranma.

**18 · Rapier / fizik.** Katı cisimleri sabit zaman adımında çalıştır ve görsel çizimle görev kararını birbirinden ayır. Varil, zemin ve basamak temasını farklı zaman adımlarında yeniden üret. Kumaş ve su için gerçekçi görsel yaklaşım yeterliyse tam simülasyon iddia etme.

**19 · Ses / miks.** Kayıt için izinli kaynak, Blender animasyonu için işaretli zaman kodları ve miks için bir ses düzenleyici kullan. Yağmur, adım ve konuşmayı ayrı kanallara ayır; sesin yönü ve mekân değişimini test et. Müzik kesilse bile mekân belli olsun.

**20 · Doğrulama / teslim.** Playwright ile aynı oynanış rotasını; Blender’da eklem, hareket ve dışa aktarımı; uygun cihazda kare zamanını doğrula. Yalnız açılışı değil konuşma, vana, vapur, kamp ve yeniden yüklemeyi doğrula. README’ye oynanabilir linki ve yapılmayanların kısa listesini koy.
