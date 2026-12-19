# Rıhtım işçiliği · sahne, karakter, ses
Mevcut Veyr rıhtımı ve rota uzunluğu korunur. Oyun ve kayıt anahtarı değişmedi.

- **Kumaş:** İzci’nin yağlı bez ceketinde Blender ile dirsek/manşet ve yüzey dokusu düzenlendi. PBR kumaşta mat lif parıltısı ve geniş yağlı yüzey yansıması ayrıldı. Palto eteği hıza ve rüzgâra gecikmeli hareketle tepki verir. Kalça–diz çizgilerindeki iki anatomik kapsül, etek gövdeye gömüldüğünde belli verteksleri geri iter; aynı düzeltme derinlik/gölge çiziminde de çalışır. Tüm parçaları çözebilen kumaş simülasyonu veya sıfır kesişme iddiası yok. Rapier varil, su ve temel oyun fiziğinde yerinde.
- **Eller:** İki orijinal eldiven ağında el başına 5 kök eklem ve ağırlık dağıtımı; eski kemikler, klip adları ve dinlenme yüzeyi korunur. Yürüyüş, konuşma ve boşta farklı küçük kıvrılma. Tam üç boğumlu profesyonel el rig’i değildir.
- **Oyunculuk:** Mira ile İzci artık aynı konuşma kaydını alamıyor; konuşan ve dinleyen ayrı diziler. Mira konuşma vurgusu, dudak/çene ve kırpış; İzci gecikmeli dinleme baş hareketleri. Zamanlama yazılı sahneye aittir; gerçek dublaj/lip-sync değil.
- **Işık / sahne:** Bulutla yavaş değişen sıcaklık, denizden soğuk dolgu, oyuncu üstüne lokal ayrıştırma ışığı. Kumaş, metal ve taş farklı yansıma taşır; görüntüye genel renk filtresi yok. Çatı saçakları, eski bağlantılar, iskele tamir keresteleri iki küçük flama ve üç tamir ağı aynı bölgede. Süslemeye ait en çok altı görünür ek çizim çağrısı; yeni rota, NPC ve çarpışma engeli eklenmedi.
- **Arayüz:** Logoyu oyun esnasında tekrar etmez; amaç metni ve oyun kontrolleri sade. Sağ üstte küçük tam ekran simgesi ve 44 px görünmez dokunma alanı. Tam ekran API’si yoksa geri alınabilir sahne odağı; tarayıcı çubuğu saklanmış gibi gösterilmez.
- **Ses:** Özgün seyrek telli ezgi, konuşmada yumuşak alçalma, sundurma altı boğuk yağmur ve iki yüzeyli ayak sesi. Tarayıcının ses başlatma kuralı ve mevcut sessiz mod korunur.

## Teknik kaynaklar
- [Three.js MeshPhysicalMaterial](https://github.com/mrdoob/three.js/blob/dev/docs/pages/MeshPhysicalMaterial.html.md): mevcut Three.js bağımlılığının fiziksel malzemesi ve sheen. Yeni grafik motoru indirilmedi.
- [Müller ve arkadaşları, Position Based Dynamics](https://diglib.eg.org/items/deb0a7a1-2ddf-496f-889a-fe0df1feeb73): temas sınırına geri itme ilkesi; referans makalenin tam simülatörü entegre edilmedi.
- [Dimforge Rapier](https://github.com/dimforge/rapier) mevcut fizik bağımlılığı; yeni bağımlılık veya dış oyun varlığı eklenmedi.
- [Khronos glTF](https://github.com/KhronosGroup/glTF) ve [Three.js glTF Loader](https://threejs.org/docs/pages/GLTFLoader.html): glTF bind yüzeyini koruyarak süren iskelet ölçümü. Ofset kollarda ve eski kliplerde A/B kontrol edildi.

Uygulama: `npm test; npm run build`, ardından `tools/mocap/main-walk-browser.cjs` ve `tools/visual-proof/harbor-polish.cjs` ile ana sahne. Fiziksel cihaz FPS/dinleme kanıtı yoktur.
