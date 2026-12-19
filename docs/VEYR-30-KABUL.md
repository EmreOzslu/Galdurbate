# Veyr · Üretim ve doğrulama için 30 taahhüt

Başlangıç sürümü: V27, kaynak `7111e4e834acae71c444a1e010c9f7632aab05b1`. Kayıp Gelgit’in haritası, ana kayıtları, diyalog kamerası, iskelet ve ana GLB dosyaları bu kontrolle değiştirilmez. “Açık” etiketli kontrollerin tamamlandığı iddia edilmez.

| # | Somut karşılık |
|--:|---|
| 1 | Astra kullanımını bir Blender dosyasına yapılan denetlenebilir işlem ve gerçek oynatma olarak ayırıyoruz. |
| 2 | V27 Mira model SHA256 `0ab5133b222f78175540ce562feb521b4824bed3730d01ebf2c4871a5a7bccfe`; 25 kemik, 8 klip. Gerçek Blender ve GLTFLoader kontrolü var. |
| 3 | Model, kaplama, iskelet/poz, klip ve oyun kabulü ayrı adımlar; Blender aday dosyası üretime otomatik geçmez. |
| 4 | Mesh ve hareket için sabit kamera eşlemesi, adlandırılmış ölçüm dosyası ve revizyon listesi tutulur. |
| 5 | Kaynak Mira mevcut V27 oyun varlığı. El işareti özgün Blender keyframe, yeni mocap veya üretici model sonucu değil. |
| 6 | İzlenen fal akışına eş olan üretim yolu: Blender referans, GLB dışa alma, gerçek Three.js prova. fal’daki dış üretici kullanılmadı. |
| 7 | Mira’nın dört açılı kil tablosu başlangıç referansı; modelden alınan tablodur, bağımsız model sayılmaz. |
| 8 | Kafa, ense ve el çıplak malzemeyle ayrı kadrajda incelenir. |
| 9 | Taban ve aday aynı lens/ışıkla kıyaslanır; ışık ve doku hatalı profili örtemez. |
| 10 | Göz kapağının hareketi, ense/yaka çevresi ve manşet eşleşme noktaları ayrı kontrol edilir. |
| 11 | Oyun GLB’si ve deformasyon kontrolü dosya sayısından ve reklam görselinden bağımsız; yeni ağır ağ üretime alınmadı. |
| 12 | Ön görünüş yeterli sayılmaz; Mira’nın ense/kulak çizgisi profil ve arkadan da kabul görür. |
| 13 | Mevcut 25 kemikli iskelet ve animasyonlar sabit. |
| 14 | Nötr, yürüyüş, konuşma, göz kırpma ve sentetik kavrama ayrı örneklenir. Sentetik stres normal oynanışla karıştırılmaz. |
| 15 | Ağırlık/eklem kusuru ölçülmeden genel düzeltici eklenmez. Uç kavrama bulgusu (Mira’da oyunda kullanılmıyor) açık tutulur. |
| 16 | Gözler, üst kapak, çene ve dudaklar ayrı mevcut hatlar; seslendirme/ses eşleme hâlâ açık. |
| 17 | Açık el ve zorlu kavrama aynı lensle karşılaştırılır; uç stres geçmezse o poz ana oyuna yayılmaz. |
| 18 | El işaretinde sağ üst kol, önkol ve elin keyframe eğrileri ayrı ve düzenlenebilir; konuşma klibi değişmez. |
| 19 | Referans olarak mevcut yetkili oyun hareketi kullanılır. Yeni el işareti Blender’da elle anahtarlanır, mocap diye etiketlenmez. |
| 20 | Yürüme/durma/dönmede ayak ve gövde kontrolü, yüz hareketinden ayrı ölçülür. |
| 21 | Tarayıcıda Yürü, Dur ve Dön ayrı tetiklenir; hareket döngüsü sonuçları bunların yerine sayılmaz. |
| 22 | El işareti tek render yerine tekrar düzenlenebilir Blender işlemi, GLB/JSON dönüşleri ve tarayıcı kabulü içerir. |
| 23 | Bu kabul sahnesi dövüş animasyonu üretmez; kılıç hamleleri ancak ayrı özgün klip, yük/temas/toparlanma ölçümüyle ele alınacak. |
| 24 | Mira’nın el işaretinde yükselme, tutuş ve başlangıca dönüş ölçülür; YorusDevs örneğindeki yöntem fikri kullanılır, klibi kopyalanmaz. |
| 25 | Blender içe/dışarı aktarım ve gerçek tarayıcı GLTFLoader aynı sekiz klibi bulur. QA dışa aktarımı oyundaki dosyanın üstüne yazılmaz. |
| 26 | Sabit karakter açısı, gerçek izometrik sahne ve dar dokunmatik Chromium ayrı kanıt; onaylı kamera yönü değiştirilmez. |
| 27 | Chromium WebGL ve yazılım render’ı fiziksel iPad, oyun FPS’i ya da donanımsal gölge ölçümü yerine geçmez. |
| 28 | Kayıttan yalıtılmış gerçek prova: yürü, dur, dön, Mira’yla konuş. |
| 29 | Önceki ayak IK adayı uzun rotada 49,6 mm sapmaya çıktığı için tutulmadı. Yeni dar aday ayrı tam rota kabulünü geçmeden yayına girmez. |
| 30 | Mira ilk kabul; İzci aynı oyun provasında mevcut gerçek yürüme/durma/dönme rolüyle çalışır. Her NPC için bağımsız yeni model/animasyon kabulü açık. |

## Yeniden üretim komutları

Prova üreticisi kaynak çalışma ağacını değiştirmez. Geçici dizinde inşa edilen özel çalışma için:

    node tools/acceptance/prepare-gold.mjs /path/to/V27 /path/to/site-static/prova/kabul

Site ağacında ayrı `/prova/mocap-rig/data/` mevcut insan hareketi verisi kalmalıdır. Prova ana kaydı **okumaz veya yazmaz**; gerçek ana oyun değişmez. En az bir dar ekran hareket azaltma kontrolü ve bir normal tarayıcı kontrolü gerekir.

    PLAYWRIGHT_PATH=playwright CHROMIUM_PATH=/path/to/chromium node tools/acceptance/check-gold.cjs http://127.0.0.1:8890/prova/kabul/

Tam yerel testler veya tarayıcı ölçümleri cihaz performansı yerine geçmez.

Düzenlenebilir el işareti kaynak üretimi:

    blender -b -P tools/acceptance/gold/author-mira-signal.py -- web3d/assets/mira-veyrliman.glb /tmp/mira-signal
    node tools/acceptance/gold/derive-signal.mjs /tmp/mira-signal.glb web3d/assets/mira-veyrliman.glb /tmp/mira-signal.json

Ölçümde el yaklaşık 53,4 cm yükseldi ve 23,7 cm öne geldi; tutuş başlangıcı/bitişi 5 mm içinde, tam dönüş pozu başlangıçla aynı toleransta. GLB yalnız özgün üç kollu dönüş eğrisi gösterimini içerir; tam üretim karakteri ayrı dosyada kalır. Bu içerik saklanan ana karakter modelini yeniden yazmaz.

### Bu kabulden çıkan iki dar aday

- **Mira kırpma:** aynı 3B lensle eski en kapalı örnekte iki gözde 56+30 görünür pupil örneği, Mira’ya özgü kalibrasyonda 0+0. İnce alt göz akı kalıyor; göz küresi, ağırlık ve GLB değişmedi. Kuvvetli sentetik el stresini düzenlemek için oyunun bütün rig’ine bir ağırlık kısıtı konmadı.
- **Varış/fren teması:** yalıtılmış Chromium A/B’de kısa durakta yatay sapma 44,045→2,055 mm, rampa varışında destek ayağı pozitif yükseklik en kötü +98,899→+1,009 mm. Ayağın havadaki en düşük rampa varış örneği −23,554→−2,604 mm. Tam varış ölçümü **yeniden kalkış** anlamına gelmez: rampanın üstünde erken yeni adımda −55,982 mm ve düz ilk adımda 45,503 mm ayrı açık. Tam rota kabul eşiği değiştirilmedi, kayıt ve mevcut hareket fazı korundu.
