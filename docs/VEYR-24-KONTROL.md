# Veyr: 24 maddelik iyileştirme ve kabul tablosu

Başlangıç: özel v26 ve kaynak `93304d6`. Mevcut bölge, görev, kayıt anahtarı ve diyalog izometrik kamera yönü değişmez. Yukarıdan genel kontrast filtresi uygulanmadı; seçilen geometriler ve malzemeler değişti. “%900” görsel puanı olarak ölçülmedi.

| No | İş | Kabul ve sınır |
|--:|---|---|
| 1 | Mira göz–kapak çevresi | Blender orbital yüzey düzeltmesi; aynı açı/ışık. Sclera/iris/ink temas çiftleri aynı. Yeni göz rig’i yok. |
| 2 | Dudak çevresi ve çene/yanak | Mira yanak, çene ve geçiş yüzeyi değişti; var olan sessiz dudak zamanlayıcısı korundu. Ses eşleme açık. |
| 3 | Saç/ense ayrımı | Mira’nın arkada açıkta kalan ense kenarı yeniden oturtuldu. Örgü korunuyor, yeni saç ağı veya tel fiziği yok. |
| 4 | Eldiven yumruğu | Gerçek sabit kamera eski/yeni: başparmak karşı koyuyor, orta ve uç eklemler kademeli kapanıyor. Kapamalar gerçek saldırı olayına bağlı, açık el değişmez. Yeni avuç ağı yok. |
| 5 | Omuz/yaka hacmi | Mira’nın cilt–yaka arka sınırı görünen çıkıntıyı azaltır. Dinamik omuz yeniden modellemesi kapsam dışı. |
| 6 | Kendi kendine kumaş teması | 260 yerleşik örnek ve 6.000 yakın ön etek kontrolünde yeni ölçülebilir katlanma hatası bulunmadı. 3/3 önceki temas testi geçti; genel katman çözücüsü yapılmadı. |
| 7 | Kalkış/duruş ve ayak | Yalıtılmış kalkış adayı geçti ama tüm rota topuk sapması eşiğini aştı. Yayıma alınmadı. |
| 8 | Kalça/omuz/baş dönüşü | Ters hedefe eski yönelimi sürdürmeyen dönüş ve ayrı baş eğrisi. Mevcut ayak çözücüsü korundu. |
| 9 | Rampada ayak ve diz | Yalıtılmış yaklaşımda diz/temas iyileşti ama uzun rota geriledi. Yayıma alınmadı. |
| 10 | NPC hareket tekrarı | #10: İki konuşmanın sonunda aynı bekleyiş yerine iki farklı poz izlendi; konuşma kayıtları korunur. |
| 11 | Dar ekranda NPC kadrajı | Onaylı %15 yaklaşma korunur; diyalog paneli ve sinema çubuklarının kapladığı alan azaltılır. |
| 12 | Çatı ve baca silueti | 7 evin çatı eğimleri ve baca profilleri farklı; rota/çarpışma yok. Aynı optik karşılaştırmada çizim çağrısı artmadı. |
| 13 | Ahşap/taş tekrarları | Mevcut iskele ve vapurda lif yönü/damar ve mat–ıslak farkı. Etki ahşap öncelikli; bütün taş dokuları değiştirilmedi. |
| 14 | Islak metal/plank | Vapur ve rıhtım ahşabına ayrı parlaklık; metalde daha dar yansıma. Yeni ray tracing yok. |
| 15 | Zemine oturan gölge | Var olan tek temas gölgesi çiziminde daha sıkı/kademeli profil, aynı geometri ve örnek sayısı. |
| 16 | Kıyı ve ufuk | Köpük sabit düz bir çizgi değil: farklı kırılan kısa geri çekilme parçaları; su–uzak sis rengi havaya bağlı, aynı çizim. |
| 17 | Diyalog yerleşimi | Dikey 390×620: 204→148 px; 640×360: 159→149; 568×320: 142→132. Tüm metin kalır, dar yatayda 17px dikey kaydırma. |
| 18 | Etkileşim ikonları | Rota/döndür küçük çizgi ikonları Inkscape’de doğrulandı, etiketler kalır, diyalog seçenekleri 44 px. |
| 19 | Ses/ayak malzemesi | Kamarada yürüdükçe ayrı ahşap katmanı duyulur; piyasa taşı/iskele adımı korunur. |
| 20 | Mekânlar arası akustik | Rıhtımdan kamaraya geçerken yüksek yağmur/rüzgâr kademeli kısılır, deniz uğultusu kalır. FFmpeg/Chromium adayında dışarı −40,58, içerisi −53,01 dB RMS; fiziksel dinleme değil. |
| 21 | Açılış verisi | Rapier ayrı parça ve zorunlu ilk sahne görevinden çıkarıldı. Toplam fizik verisi silinmedi; ilk JS 1,09 MB gzip → yaklaşık 0,27 MB gzip. Dokular ve iki karakter başlangıçta kalır. |
| 22 | Ağır kareler | 45 karelik örneğe, histerezise ve 1× sınıra sahip uyarlanır çizim ölçeği; gölge/su sanat yönü değiştirilmez. Kamara kamera matrisi sabit görünümde yeniden hesaplanmaz. Gerçek cihaz FPS garantisi yok. |
| 23 | Erişilebilirlik/tam ekran | Dikey/yatay ve indirgenmiş hareket denenir; tam ekran API’si yoksa sahne odağı mevcut. Fiziksel Safari/iPad doğrulanmadı. |
| 24 | Ana oyun ve kayıt | Dokunma ile Mira → set → rampa → vapur → kamara → kamp → tekrar açma; kayıt ve harita değiştirilmez. |

## Araç notları
Blender: gerçek Mira GLB formları/rig; Godot 4.8: aynı üretim modelinin 25 kemik ve 8 klipli bağımsız içe alma/poz kontrolü (motor taşınmadı). GIMP 3: sabit kameralı çatı karşılaştırmasını iki katmanlı XCF olarak üretme; ImageMagick: görsel karşılaştırma; Inkscape: iki ikon çıktısı; FFmpeg: ses ölçümü ve 12 saniyelik eş açılı kanıt derlemesi. Three.js ve Playwright gerçek üretim oyununun testini çalıştırır.
