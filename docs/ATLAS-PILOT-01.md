# Atlas Pilot 01 · Fener Provası

## Karar
350 madde, birbirine alternatif uygulamalar ve eklentiler de içerir; 350 bağımlılık kurulumu değildir. Buradaki kabul alanı üç parçadır: Mira’nın palto/omuz silueti, yağmurun rıhtım taşına farklı etkisi ve aynı kadrajda doğrulanabilen oynanabilir sonuç. Kayıt şeması ve vana/vapur rotası bu görsel adımın dışında.

## Karşılaştırma
- **Fener**: gerçek rıhtım ve karakter aynı planda.
- **Palto**: kamera yakayı, omuzları ve dikişleri gösterir.
- **Islak taş**: düşük açıyla taşın mat sırtı ve ıslak cepleri.
- **Önce / Sonra**: kamera, Mira’nın konumu, durağan animasyon anı, hava girdisi ve pozlama değişmez. Her iki sürüm gerçek zamanlı çizilir, görsel/video kullanılmaz. Önceki model ve dünya kodu Git geçmişinden tutulur. İkinci sahne yalnız kıyas içinde hazırlanır; aynı anda tek sahne çizilir.
- Kıyas okuma amaçlıdır; oyuncu kaydına yazmaz, oyuna dönüş ana menüden olur.

## Kabul ve sınır
- Mira: 25 kemik ve sekiz mevcut klip korunmalı; kafa ve el anatomisi yeniden değiştirilmemeli. Yakın plan yaka/omuz ve oyuncu rotası, rig varsa gerçek kaynak üzerinden kontrol edilmeli.
- Üç görüş eşli A/B, vana → vapur → kamp → kayıt yenileme ve dar dokunmatik arayüz test edilir.
- Donanım FPS’i, Unreal Engine veya ray tracing iddiası yok. Gerçek iPad ölçümü yapılmadı; dokunmatik emülasyonundan performans sonucu çıkarılmaz.

## Sonraki yüksek etki
Vapur içi ve dışını gerçek mimari mantıkla birleştir; geçişte sıcak kamara ışığını, zeminin tahtaya dönüşünü ve ortam sesini aynı anda çöz. Bu adım ayrı kapsamda.

## Kaynaklar ve yeniden üretim

Islak taşın albedo, OpenGL normal ve pürüzlülük haritaları: [Poly Haven – Cobblestone Floor 04](https://polyhaven.com/a/cobblestone_floor_04), Rob Tuytel, [CC0](https://polyhaven.com/license). Haritalar WebP çıkartımıdır; özgün renk/veri kanalı ayrımı korunur. Fenerin su üzerindeki görsel yansıması yerel bir yaklaşım, ışın izleme değildir. Ortam kaplamasının üç web dosyası toplam yaklaşık 340 KiB; bağlantı sorunu halinde prosedürel taban korunur.

Palto Blender kaynağından yeniden üretmek için: `node tools/materialize-models.mjs`, ardından `web3d/assets/mira-human.glb` dosyasını `tools/anatomy/mira/prior.glb` adıyla kopyalayıp `blender -b --python tools/anatomy/mira/tailor_mira.py` çalıştır. `mira-glass-coat.glb` tarayıcı katmanına; kaynak anatomisi ve kaynak lisansları [Mira notuna](../tools/anatomy/mira/ASSET-NOTICES.md) bağlıdır.

Düzenlenebilir Blender dosyası: [Mira Atlas Palto Kaynağı](../art-source/Mira-Atlas-Tailoring-Source.zip). Ayrıntılı taş lisansı ve kanalları: [Taş atlası kaynak notu](STONE-ATLAS-PROVENANCE.md).
