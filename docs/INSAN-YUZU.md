# İnsan Yüzü · uygulama notları

- Kayıp Vapur hâlâ Three.js/WebGL 2. Unreal Editor, MetaHuman, Daz ve iClone bu yayında kullanılmadı. Bunlar 50 maddelik metinde alternatif üretim yolları; birlikte eklenmeleri gerekmiyor.
- Önceki yapıştırılmış yanak, çene ve burun yüzeyleri, sürdürülebilir bir insan topolojisi üstünde yeniden kuruldu. Ağırlıklandırılmış Blender varlıkları aynı isimli görev kliplerini koruyor. Vücut ve kostüm hâlâ stilize; sinema taraması, yeni mocap, tam ayak IK veya gerçek yüz ses senkronu yok.
- Aynı renderer içinde iki modele aynı ışık ve lens veriliyor. Yüz, profil, yürüyüş ve iki karakter iPad’e uygun dokunmatik düğmelerden seçiliyor. Bu kontrol eski oyuncu kayıtlarını yazmaz.
- [Mira anatomisi ve CC0 kaynakları](../tools/anatomy/mira/ASSET-NOTICES.md) · [İzci anatomisi ve CC0 kaynakları](../tools/anatomy/izci/ASSET-NOTICES.md).
- Üretim akışı: Blender'dan GLB → gerekirse albedo sıkıştırması → gzip ile depo varlığı → npm ön adımında normal GLB → Vite. Abartılı telefon FPS iddiası yok.
- Tarayıcı kontrolü: iki karakterin aynı ışıkta yüz, profil ve hareket kıyası, turun kapanması, diyalog → vana → rampa → vapur → kamp → kayıt. Dokunmatik kontrol emülasyonla sınandı; fiziksel iPad değil.
