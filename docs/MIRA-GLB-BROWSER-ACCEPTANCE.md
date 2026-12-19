# Kayıp Gelgit · V27 · 25–27 kabul denetimi

- Baz: 7111e4e için materyalleştirilmiş V27 çalışma kopyası. Üretim kamera kodu değişmedi; yerel Playwright uygulaması yalnız read-only görünüm/klip tanılama alanları ekler.
- Gerçek Mira GLB, SHA256 `0ab5133b222f78175540ce562feb521b4824bed3730d01ebf2c4871a5a7bccfe`: Idle, Walk, Talk, Gesture, Guard, Listen, Blink, Concern; her klip 75 kanal. Gerçek Three GLTFLoader sekiz adı ve kanal sayılarını doğruladı. Blender 4.3.2 ile aracı dışa aktarım, 25 kemiği, sekiz klibi, kanalları ve klip sürelerini korudu. Test dışa aktarımı oyun dosyasına kopyalanmadı.
- Sabit kamera: mevcut Yüz karşılaştırması Idle klibini iki Mira GLB'sinde, aynı lens ve ışıkla çalıştırır. Oyun içi karşılaştırma aynı temel Idle ve normal konuşma Talk koşullarını ayrı kaydeder; Idle katmanları ve ortam ışıkları değiştiği için ekran görüntüsü piksel eşdeğerliği iddia edilmez.
- Kabul: gerçek giriş → Yer işaretleri → Mira'ya yaklaşma → etkileşim → konuşma/karar → hedef güncelleme; izometrik hesapta portre FOV 52, yatay 42; konuşma mesafesi ×.85, aynı doğrultu. Native sahne, sabit karşılaştırma ve mobil emülasyon kanıtları ayrı tutulur.
- Ekran görüntüsü altyapısındaki timeout, görsel QA'yı tek başına tamamlamaz. Fiziksel iPad'de görsel görünüm, giriş gecikmesi, FPS veya GPU davranışı ölçülmedi. Bu çalışmada deploy/merge yapılmadı.
