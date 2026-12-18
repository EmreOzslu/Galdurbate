# Adımın Ağırlığı · 100 hareket denemesi

**Bu, 100 ayrı sanat tekniği veya insana birebir eşdeğerlik iddiası değil.** On hız denetleyicisi ile on yön yaklaşımının 100 eşleşmesi, her biri aynı on sentetik koşulda çalıştırıldı: düz taş, kısa adım, çok kısa tıklama, rampaya benzeyen kırıklı rota, S, geri dönüş, 12/30/120 kare örnekleme ve değişken kare süreleri. Toplam 1.000 simülasyon. Gerçek rıhtım/rampa ve dokunma ayrıca Chromium/SwiftShader ile oynatılır.

| Simülasyon ölçüsü | Önceki yöntem | Seçilen yöntem |
| --- | ---: | ---: |
| Hedefe varan rota | 10/10 | 10/10 |
| Ortalama rota süresi | 2,26 s | 2,78 s |
| Bitişteki ortalama hız | 0,322 m/s | 0,134 m/s |
| Senaryo içi Ivme değişimi p95 ortalaması | 117,17 | 92,92 |
| En keskin gövde dönüşü | 40,08 rad/s | 6,81 rad/s |
| Hareket yönünden toplam sapma göstergesi | 0,285 | 0,584 |

Bu değerler sentetik rota içindir, insana benzerlik puanı değildir. Yeni yumuşak dönüş daha yavaş tamamlanıyor ve kısa süre gövde gerçek yönden daha fazla ayrışabiliyor. Ani 180° dönmek yerine ağırlık aktarımı tercih edildi; tam duruşta hâlâ ayrı mocap pivotu yok.

[100 satırlık karşılaştırma](HAREKET-MATRISI.csv) · Yeniden üretim: `node tools/visual-proof/motion-grid.mjs`.

## Uygulananlar

- Hız ve yavaşlama kısa pencereye yayılır, keskin köşeden önce hız düşer, yön değişimi gövdeye tek karede aktarılmaz. Eski izlenecek rota, görev ve çarpışma kontrolleri korunur.
- İzci’nin kalça üstündeki ağırlığı hareket yönüne göre değişir. Göğüs ve omuzlar ayak fazına hafif karşılık verir. Mira ve İzci dururken nefes/gövde hareketi çok küçük; hareket azaltma ayarında yeni ek katman kapanır.
- Ayak kilidi ve sesler ayrı mekanik olarak korunur. Açılmış GLB’de kamera yanındaki gerçek poz görünür; insan mocap veya yüz performans yakalama yapılmış sayılmaz.
- Tasarım referansı: [Epic Lyra animasyon yöntemleri](https://dev.epicgames.com/documentation/unreal-engine/animation-in-lyra-sample-game-in-unreal-engine) ve [Pose Warping](https://dev.epicgames.com/documentation/unreal-engine/pose-warping-in-unreal-engine). Bu sürüm Unreal kullanmaz; uzaklık ve poz eşleme prensipleri Three.js’e özgün olarak uyarlanmıştır.
- İzci’nin bekleyişi için Blender’da özgün bir ağırlık kaydırma klibi yazıldı (yaklaşık 5,53 s). Kaynak bağ pozunda 120 örnekte ayak kemiklerinin çapa sapması 0,02 mm altında; bunu bot tabanı yüzeyinin veya fiziksel mocap kaydının kanıtı sayma. Ayrı boşta klip eklendiği için aynı anda ikinci bir gövde katmanı uygulanmaz.
- Kamarada İzci yavaşlar, eşyaya bakar, önce gövdesini döndürür, sonra mevcut el hedefiyle tutar. Vana ve defterin sonucu ancak temas safhasında tetiklenir. Baş hareketi ve çevre sesi korunur; hareket azaltma tercihi ayrı.
