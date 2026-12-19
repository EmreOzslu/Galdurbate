# Kararın Bedeli · BG3 ile 20 maddelik üretim kıyası

## Sınır ve karar

**Bölge, görev sayısı ve hedef oynanış süresi sabit:** Veyr rıhtımı → Mira → set kapısı → vapur/kamara → kamp. Dört mevcut kaçış yolu korunur. Yeni bölge, görev, parti, temel kurallar, zar sistemi veya zorunlu uzun diyalog eklenmez. BG3’ten dosya, yazı, tetik verisi, karakter ya da arayüz kopyalanmaz.

### Ne kadar gerideyiz?

| Boyut | BG3’te referans | Kayıp Gelgit’te gözlenen | Karar |
|---|---|---|---|
| Seçimlerin okunması | Bağlam, niyet ve dünyanın oyuncuya tepkisi aynı sahnede | Dört yol var ama önceki panel niyeti ve gerekliliği kısa yazıda birbirine karıştırıyordu | Fark büyük; aynı dört yol güçlendirilebilir |
| Karşılaşma | Eylem, konum ve çevre birbirine bağlı | Set savaşı beş konumlu ve üç sonuçlu; kol dünya objesi olmakla birlikte savaşın ilk görüntüsü durumu doğru temsil etmiyordu | Derinlik farkı çok büyük; bunun küçük karşılığı okunur zemin ve savunma karşılığı |
| Dünya tepkisi | Olayın izini sahne, karakter ve diyalogda tekrar görebiliyorsun | Su baskını fiziksel ama kapağın hangi konumda olduğu ve kamptaki geçmiş bağlantısı silik | Aynı sahnede kapak ve sonuç geri bildirimi |
| Kamera ve oyunculuk | Yüz, beden, kurgu, bakış ve ışık ayrı çalışılmış katmanlar | Mira’nın yakın planı var; yüz, saç, deformasyon ve oyunculuk fazları daha kaba | Büyük fark; kaynak varlık ve çekim düzeyinde sonraki pilot |
| Çevre sanat yönetimi | Ön/orta/arka plan, yönlü ışık ve malzeme dili güçlü | Veyr’in iyi bir gemi silueti var; ıslak zemin tekrarı ve eşit aydınlığı dikkat dağıtıyor | Geometri alanı değil, kadrajdaki öncelik sorunu |
| Kapsam | Parti, sınıf reaktivitesi, geniş hikâye ağı | Tek Scout ve tek bölüm | Bilinçli olarak kıyasın dışında; büyütmeyeceğiz |

Bunlar sayısal kalite puanı veya istatistiksel kullanıcı testi değil. Kullanılan başlıca birincil kaynaklar: [Larian’ın resmi Steam görsel galerisi](https://store.steampowered.com/app/1086940/Baldurs_Gate_3/), [Larian Combat & Stealth](https://forums.larian.com/ubbthreads.php?Number=670706&page=1&ubb=showflat), [Larian sürdürülen duygu oyunculuğu](https://forums.larian.com/ubbthreads.php?Board=86&main=100986&type=thread&ubb=printthread), [Forging Your Legacy](https://forums.larian.com/ubbthreads.php?Number=860776&an=&ubb=showflat), [GDC Larian Cinematics](https://gdcvault.com/play/1034616/Larian-Cinematics-A-Top-Down) ve [Larian Art Blast](https://magazine.artstation.com/2023/09/larian-studios-baldurs-gate-3-art-blast/). Fotoğraf veya video kareleri oyunda ve raporda dağıtılmaz.

## 20 üretim promptu ve çözüm

Her satır uygulanabilir bir talimat. **Uygulandı** ilgili dar yönergenin kodlandığını, **kısmi** dar pilotu, **açık** henüz yapılmadığını gösterir.

| No | Prompt | Çözüm ve kabul | Durum |
|---|---|---|---|
| 01 | Set kapısındaki dört yolu bilgi yığını gibi değil dört farklı niyet gibi sun. | Her kartın başında İkna/Çevre/Gizlice/Taktik, altında bir eylem ve doğrudan sonucu. Dört eski eylem aynı tuşlarla açılmalı. | Uygulandı |
| 02 | Kilitli ikna seçeneğine neden kapalı olduğunu Türkçe yaz. | Liste/mühür durumunu gerçek görev verisinden oku. Dört belge kombinasyonunda yalnız eksikler görünmeli; başka yol engellenmemeli. | Uygulandı |
| 03 | İlk taktik turunda mekânı kurallarla eşleştir; oyuncu kime baktığını ve kolunun nerede olduğunu görsün. | Beş dünya noktası, iki karakter doğru yönde; kolun erişilen adımı ayrı renk ve panelde metin. İlk açılış ve her hamlede konum eşliği. | Uygulandı |
| 04 | Eyleme basmadan bir adım sonrasını açıklayan kısa, güvenilir önbilgi ver. | Asıl koşul fonksiyonunu durumun kopyasında çalıştır; hasar/mesafe ve engel nedenini türet. Önizleme hiçbir kayıt veya geçici savaş değerini değiştirmemeli. | Uygulandı |
| 05 | Savunmayı bekleme tuşu olmaktan çıkar, ancak döngünün süresini uzatma. | Yakın darbeyi karşılayan tek savunma bir sonraki vuruşa bir defalık karşılık fırsatı verir. Saldırıdan sonra söner; kol ve geri çekilme aynen çalışır. | Uygulandı |
| 06 | Çevre çözümünün savaş tercihi olduğunu görünür yap; onu yeni mini oyuna çevirme. | İşaret kolunun konumu ve erişim durumu, 3B zemin ve seçim kartında aynı. İki adım + kol hâlâ barışçıl çıkış. | Uygulandı |
| 07 | Vananın sonucu panel kapandıktan sonra dünyada kalsın. | Fiziksel bronz ibre ve Açık/Kapalı levhası gerçek su kapağının eğrisiyle hareket etsin; aynı kapı fiziği ve rota korunsun. | Uygulandı |
| 08 | Açılışta aynı yağmur altında bir ön/orta/arka plan hiyerarşisi kur. | Uzak cephede daha yumuşak sis, ön direk silueti, yürüme hattında yerel lamba. Aynı kamerada yolu yıkamadan arkayı geriye it. | Kısmi: uzaklık sisi ayarlandı |
| 09 | Vapur fiziki sonucunu kampa taşı. | Kullanılan yolu ve bedelini güverte ve kampın kısa notunda mevcut durumdan üret. Dört rota tek tek doğrulanmalı; yeni kayıt alanı açma. | Uygulandı |
| 10 | Son iki seçimin ikisini de anlamlı kıl, doğru/yanlış dilinden kaçın. | Mahremiyet ve şeffaflık takasını birer cümleye indir. İki mevcut sonuç aynen kalır, yeni eylem gerekmez. | Uygulandı |
| 11 | Taktik paneli yatay telefonda oyunun yarısını okunmaz bırakmasın. | İki sütun, kart başına bir cümle, açıklama ayrı erişilebilir etiket. 390 kısa ekran ve 844×390 yatay emülasyonda taşma yok. | Uygulandı |
| 12 | Bir olayın farklı yollarını aynı tonda yazma. | Mira’nın kamp tepkisini dört mevcut route’tan doyurucu, kısa ve farklı bir duyguyla türet; toplam replik sayısı aynı. | Kısmi: rota izi ve mevcut metin korunuyor; dört ayrı oyunculuk yok |
| 13 | Diyalogta bedeni karakterin duygusundan ayrı çalışan robotik bir döngü olmaktan çıkar. | Mevcut 3 plana giriş/tereddüt/karar için ayrı kaş, nefes ve çene vurguları bağla. Ellerin ve ayakların önceki üretim pozunu koru. | Açık |
| 14 | Bir konuşma başladığında oyuncuyu fark edilmeden başka yere taşımaya çalışma. | Kadrajı karakteri olduğu yerden çeksin; konuşma ve kamera geçişi kontrollü bırak. Aynı giriş/çıkış koordinatını tarayıcı testine ekle. | Açık: önceki sistem var, bu karşılaştırma turunda yeni değişiklik yok |
| 15 | Mira’nın yüzünü daha parlak yapma; elmacık, çene ve gözde değer ayrımı kur. | Yönlü ana ve soğuk yansıma, kaynak fener açıklaması, ayrı yakın plan testi. Akşam ve yağmurda yüz sabit kamera normallerinde ölç. | Açık |
| 16 | Kamarada en parlak alan görev nesnesine hizmet etsin. | Soğuk pencereyi ve duvar dolgularını azalt; ışığı masada yoğunlaştır; fener kapandığında sahnenin hâlâ okunabildiğini doğrula. | Kısmi: ışık oranları uygulandı; göz takibi yok |
| 17 | Defter ve mühür bulunduğunda “menüye eşya eklendi” yerine maddi kanıt hissettir. | Mevcut iki durakta gerekçeli sabit yakın plan, kalıp tipi ve imza farkı. Yeni toplama görevi, ekstra yerdeş ve metin ekleme. | Açık |
| 18 | Rıhtım objelerini dekor değil işaret olarak kullan. | Halat, babalar, su izi ve durak levhası oyuncuyu sıradaki mevcut işleme doğru taşısın. Her sahnede en fazla bir güçlü yön işareti, UI oku eklenmez. | Kısmi: set göstergesi yerinde; tüm rıhtım geçişleri değil |
| 19 | Planı genişletmeden karşılaşma sesini eylem diline bağla. | Mevcut vuruş, savunma, kol ve geri çekilme için farklı kısa özgün ses/prosedür; ortam uğultusu ve kayıt davranışı aynı. | Açık |
| 20 | BG3 görünümüne kopya efekt seçerek değil, ölçülmüş tek bir kadrajla yaklaş. | Aynı lens, rota ve ışık altında eski/yeni oyunu kıyasla. Dört rota, iki kapanış ve fiziksel cihaz performansını ayrı kabul tablosuna yaz. | Kısmi: dört rota ve iki kapanış tarayıcıda; fiziksel cihaz yok |

## Deneme sınırı

Kayıt formatı genişletilmedi. Yeni savaş karşılığı yalnız etkin karşılaşma boyunca yaşar. Kontrol örneği aynı rota ve eski kayıt yapısıyla başlar; kullanıcı kaydı bu prova sayfasından okunmaz veya yazılmaz. Bu deneme BG3 eşdeğerliği veya fiziksel iPad performans ölçümü değildir.

## Gözlem kaydı

[Larian’ın Steam galerisi](https://store.steampowered.com/app/1086940/Baldurs_Gate_3/): 19 resmî ekran görüntüsü, 6 resmî videodan 106 örnek kare; logo, boş geçiş ve tekrarlar dâhil ham kare sayısıdır, 100 bağımsız oyun ekranı değildir. Bunlar Veyr'in 5 yerel kadrajıyla karşılaştırıldı. Fragmanlar yaklaşık 48, 105, 72, 181, 105 ve 137 saniye uzunluğunda; kare örneklemesi tam videoyu izlemek değildir. [Larian’ın GDC sunumundan](https://gdcvault.com/play/1034616/Larian-Cinematics-A-Top-Down) 00:13, 13:09, 25:45, 33:21 ve 38:10 incelendi. İstenen 10 × 3 dakika kesintisiz inceleme tamamlanmadı.

- Şehir videosu 00:33 ve 01:51: koyu ön siluet, orta planda geçit, arkada atmosferle ayrılan kent. Veyr’de su ve gemi silueti güçlü; tekrarlayan kaldırım ve zayıf dikey ön plan derinliği azaltıyor. İlk uyarlama sis; ön plan kadrajı hâlâ açık.
- Çıkış fragmanı 00:42 ve Game Awards videosu 01:15: ışığın kaynağı kadrajda okunuyor, yüzün ışığa bakmayan tarafında ton farkı kalıyor. Veyr’de Mira’nın yüzü ve kamara duvarı fazla eşit parlak. Dolgu azaltıldı; Mira yakın planının yeniden ışıklandırılması açık.
- Çıkış tarihi videosu 00:51–00:57 ve GDC 25:45: eylemin konumu sahneden kopmuyor; karakter okunurluğuna mekân ve ışık birlikte hizmet ediyor. Veyr’de beş zemin konumu, erişilebilir kol ve hamle önbilgisi aynı savaş durumuna bağlandı.
- GDC 13:09: beden performansı, dudak ve yüz düzeltmeleri ayrı üretim işleri. Veyr’de yürüyüşün doğallaşması bunu çözmüyor; üç yakın plan için ayrı oyunculuk hâlâ gerekli.

Ölçek yargısı: karar-sonuç, ışık hiyerarşisi ve yüz oyunculuğu arasında en büyük fark son ikisinde. Haritanın ve rota adımlarının sabit kalması, aynı mekânı farklı bir sonuçla yeniden okunur kılmayı daha değerli yapıyor.
