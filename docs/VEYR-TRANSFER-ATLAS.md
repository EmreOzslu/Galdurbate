# Kayıp Gelgit · Stüdyo birikimini aktarma atlası

V32 tabanlıdır. Kaynak projeler [Ashbelow](https://github.com/EmreOzslu/K-l-Mahzeni) ve [A Keelful of Weather](https://github.com/EmreOzslu/A1). Kaynak kodlarını birleştirmedik; Veyr'in izometrik öykü oyunu yapısını, diyalog tutanağını ve kayıt biçimini koruduk.

| Aktarılan ilke | Veyr uygulaması ve kabulü |
| --- | --- |
| Ashbelow: mobilde az kontrol, okunabilir birincil eylem | V31 tutanağı korunur. Rota listesinde Enter yakındaki NPC'yi açmaz, Escape listeyi kapatır. Dokunmatik rota davranışı değişmedi. |
| Ashbelow: hareketi rakamdan önce sahnede göster | Set kapısının ilk İlerle komutu 2,50 m geri sıçratıyordu. Şimdi karşılaşma temaslı yürüyüşle sahneleniyor, seçenekler sonra açılıyor. İlk hamle +0,65 m. Azaltılmış hareket modu hazırlığı atlıyor. |
| Ashbelow: adım sesi gerçek zemin ve temasla gelsin | Var olan ayak-teması tetikleri ile taş/tahta ayrımı korundu. Yeni ortam sesi katmanı ayak seslerini yeniden zamanlamıyor. |
| Ashbelow: seçici kontrast ve ölçüm | Mevcut V31 kadrajı ve V32 hareketi korunuyor. Küresel parlatma veya HUD genişlemesi yok. Kaynak, tarayıcı, dağıtım ve donanım bulguları ayrı. |
| A Keelful of Weather: yansımanın gerçek kaynağı olsun | Beş gerçek kıyı fenerinin yeri suya bağlı. Bakış açısı ve dalga normali yansımayı biçimlendirir. Yeni geometri, doku veya çizim yok. |
| A Keelful of Weather: kıyı ile kamara farklı duyulsun | Kıyı/iskele/güverte koordinatına göre ses yakınlığı, kameraya göre stereo yön ve hafif vapur gövdesi sesi. Diyalog, kamara, sessiz ve mono durumları korunur. |
| A Keelful of Weather: mikro parıltı ile ana dalgayı ayır | V30'un iki ayrı hareket ölçeği korunur. Yeni kıyı yansıması aynı dünya, iki kamera ve gerçek tuval karesiyle karşılaştırıldı. |
| Ortak ders: benzer koşullarda kabul | Klavye rotası ve normal/azaltılmış hareket modu; tam rıhtımdan kampa rota; WebAudio kazancı ve mono fallback. Donanım FPS'i veya dinleme kalitesi iddiası yok. |

## Buraya taşınmayanlar

Ashbelow'un ganimeti, kademeleri, kombat HUD'u ve sunucu kaydı; deniz oyununun sandık yarışı, gemi kademeleri, geniş haritası ve çok oyunculu altyapısı. Bunlar başka oyunların kimliği. Kayıp Gelgit'teki yüz/karakter üretimi de ayrı bir çalışma; çevre, ses ve arayüz güncellemesi onu bitirmiş sayılmaz.

## Karakter kalitesi için sonraki kapı

Yayındaki İzci GLB: 45.732 üçgen, 16 parça, 0 doku ve 0 glTF deformasyon hedefi. Mira: 39.740 üçgen, 19 parça, 2 renk dokusu ve 0 glTF deformasyon hedefi. Bu, çalışma zamanında göz veya ağız hareketi olmadığı anlamına gelmez; yüzün tüm anatomisinin birlikte deforme edilmediğini gösterir.

Önce tek karakter: yüz çevresinde düzgün deformasyon, cilt/saç/kumaş/metal için ayrı malzeme, asimetrik göz kırpma, dudak kapanışı ve tek taraflı gülümseme. Bütününü sabit ışık altında, sonra oyun kamerasında aynı karakterle karşılaştır. AI video çıktısı sanat referansı olabilir ama tarayıcıda çalışan varlığın yerine geçmez.
