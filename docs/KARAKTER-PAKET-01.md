# Karakter paketi 01 · 20 değişiklik

Kayıp Gelgit, 19 Aralık 2026. Yayımlanmış oyun süresi, senaryo/rotalar, karakter varlıkları ve ana kayıtlar aynı kaldı. Bu 20, 1.000 maddelik üretim kataloğundaki bütün alt kapıların kapandığı anlamına gelmez; bir uygulama paketindeki yirmi davranıştır.

| No | Uygulanan değişiklik | Kontrol |
|---:|---|---|
| 01 | Yürüyüş durunca ayak çözümü artık bir karede kesilmiyor. | Gerçek İzci rig’i, rıhtım→Mira. |
| 02 | Havadaki son adım 0,27 saniyelik yükselme ve iniş eğrisiyle tamamlanıyor. | Uçlar ve ara örnek, sabit hız. |
| 03 | Ağırlık alan ayağın geçerli temas noktası ilk oturuşta korunuyor. | Taş ve rampa, üç yürüyüş fazı. |
| 04 | Keskin yön değişiminde iki taban yeni konuma küçük bir adımla gidiyor; ufak dönmelerde yerinde kalıyor. | Açı sınırı ve Mira’ya gerçek dönüş. |
| 05 | Rampa boyunca taban yerel eğime dönüyor. | Zemin örnekleme, dik sınır ve seviye boşluğu. |
| 06 | Güverte kenarındaki havada kalan hedef en yakın geçerli örneğe geri çekiliyor. | Boşluk ve dar güverte örneği. |
| 07 | Kalça yürüyüşteki alçalmasından dinlenme yüksekliğine kademeli çıkıyor. | Gerçek rig’de uzun duruş ve son ayak yüksekliği. |
| 08 | Yürüyüş klibi duruşa 240 ms’de karışıyor; etkileşim başlaması gecikmiyor. | Rıhtım→Mira, set→vapur, kamp. |
| 09 | İkili taban tutuşu konuşma sırasında da etkin; savaş ya da uzak konum değişiminde iptal ediliyor. | 65 tarayıcı karesi; gerçek rig’de konum sıçraması; çatışma. |
| 10 | Az hareket ayarında son adım yayı kapalı; zemin teması devam ediyor. | Sabit temas ve azaltılmış hareket birim testi. |
| 11 | Göz hızlı kapanıp biraz daha yumuşak açılıyor. | Eski kapalı an, iki eğri yamacı. |
| 12 | Mira ve İzci boşta farklı, sakin aralıklarla göz kırpıyor. | İki gerçek GLB ve azaltılmış hareket. |
| 13 | İris baştan ayrı yukarı ve aşağı hareket ediyor. | İki GLB’de ölçülen tepe noktası yer değiştirmesi. |
| 14 | Yakın konuşmacıya gözler hafifçe yakınsıyor; mesafe artınca etkisi sönüyor. | Yakın/uzak sahne koşulu ve ters işaretli iris hareketi. |
| 15 | İzci’nin dinleme kaşı ve ağız köşesi Mira’nın tepkisini taklit etmiyor. | Farklı ağırlık anları, eski Mira davranışı. |
| 16 | Dar ekrana geçerken kamera görüş açısı atlamıyor. | Oran sınırında sürekli lens ölçümü. |
| 17 | Karar paneli yükselince kadraj yüzü yukarı taşıyor. | Ölçülen panel yüksekliği ve projeksiyon sınaması. |
| 18 | İkili plan gerçek karakter aralığına göre ortalanıp açılıyor. | Farklı oran ve aralıklarda iki omuzun projeksiyonu. |
| 19 | Ön ışık azaltıldı, serin dolgu korunuyor; yüzün tonu tek renge dönmüyor. | Aday ışık seviyeleri; gerçek oyun sahnesi açıldı. |
| 20 | Karşı planda ışık İzci’ye geçiyor, kamera konuşma eksenini aşmıyor. | Işık odağı, kamera tarafı ve oyunda Mira etkileşimi. |

**Toplam kabul:** 64 otomatik test. Dokunma emülasyonunda gerçek WebGL rıhtım→Mira→set→rampa→vapur→kamara→kamp→kayıt yükleme ve 4 seçim rotası geçti. 12 saniyelik sentetik duruş serileri düz ve eğimli zeminde gerçek İzci rig’iyle çalıştı. Fiziksel iPad testi veya mo-cap yok. Ham modellere yeni üçgen/doku eklenmedi.

**Sıradaki 20 için odak:** gözle en belirgin geometri kusurlarına, önce baş silueti, alın–kaş, elmacık–çene, kulak/ense ve göz kapağı temasına dön; sonra omuz koltuk hattı ve palto kıvrımları. Her seti aynı lens, aynı kadraj ve en az iki gerçek oyun pozunda karşılaştır. Kabulü yapılan işler dışında katalog satırlarını “bitti” diye işaretleme.
