# Veyr · İnsan hareketi atölyesi

[CMU Graphics Lab Motion Capture Database](https://mocap.cs.cmu.edu/) kaynaklı gerçek insan çekimleri; [Bruce Hahne BVH dönüşümü](https://mocap.cs.cmu.edu/resources.php). Kaynak ve yeniden dağıtım koşulları: [NOTICE](../tools/mocap/NOTICE.md). Ham BVH arşivi bu depoya veya prova sayfasına kopyalanmaz. Prova hareketi göstermekte; bağımsız hareket paketi değildir.

## Sonuç
114 benzersiz kaynak BVH indirildi ve bildirilen Git dosya iziyle doğrulandı. 113 kayıt iki ayrı oyun iskeletine aktarıldı (226 klip/iskelet eşlemesi); 141_19 yüksek kareler arası eklem sıçraması yüzünden ayrıldı. Kabul edilenler 29 ayrı kaynak dinlenme iskeleti geometrisinden geliyor, **29 ayrı insan veya 100 yeni oyun iskeleti anlamına gelmez**. Son kontrol 47.676 yeniden örneklenmiş kare ve 905.844 normalize yönelim ölçtü. 19 kemik kanalı eşlendi; el parmağı, göz, dudak, ses veya gerçek zamanlı takip eklenmedi.

Bronz/yeşil kostümler değil, iki mevcut oyun karakteri kullanılıyor. Hareket yatayda yerinde oynuyor; ölçülen yön dönüşleri ve diz/omuz hareketi korunuyor. Yürüme ve yerde temas aranan kategorilerde basit taban yüksekliği dengelemesi var; nesne tutuşunun veya oturma yüzeyinin oyundaki bir eşyayla eşleşmesi garanti değil. Uzun kayıtlarda ilk 12 saniye, 24 Hz önizleme. Başlangıç kalibrasyon karesi oynatılmıyor. Arşiv, mevcut rıhtımın oynanış animasyonlarını değiştirmez. Yürüme, dönüş, taşıma, oturma/kalkma ve sohbet örnekleri tarayıcıda gözle kontrol edildi; 113 seçeneğin tamamı yüklenme açısından sınandı. iPad donanım testi yok.

## Üretim
```sh
npm ci
node tools/materialize-models.mjs
node tools/mocap/fetch.mjs /tmp/veyr-bvh
node tools/mocap/bake.mjs tools/mocap/sources.json /tmp/veyr-bvh /tmp/veyr-mocap
node tools/mocap/verify.mjs /tmp/veyr-mocap
npx vite build --config vite.mocap.config.js
mkdir -p dist-mocap/data
cp /tmp/veyr-mocap/{index.json,pack-*.bin} dist-mocap/data/
```
Geliştirme yerel statik HTTP üzerinden `mocap.html` ve `data/` ile yapılır. Beklenen tarayıcı kanıtı `tools/mocap/browser.cjs`: telefon boyutunda 113 seçenek, 15 tembel yüklenen paket, oynatma/duraklatma, zaman sürgüsü, bakış açısı ve az hareket varsayılanı.
