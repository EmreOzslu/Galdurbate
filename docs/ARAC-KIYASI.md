# Kayıp Gelgit · Araç kıyası ve görsel kabul kapısı

## Ne kullanıldı?
| Araç | Rol | Durum |
|---|---|---|
| Blender | Model, rig, palto ve FBX alışverişi | Bu oyunun kaynak varlıklarında çalıştırıldı. |
| Three.js 0.179.1 | Tarayıcı oyunu, Three.js/WebGL 2, yerel kayıt | Mevcut canlı sürüm. Ashbelow sürümüyle aynı değil. |
| Khronos GLB Validator, glTF Transform | Palto GLB’sinin yapısı ve animasyon kliplerinin denetimi | Bir önceki pilotta çalıştırıldı, warning ve hata ayrı kaydedildi. |
| Playwright + Pillow | Aynı açıdan önce/sonra, gerçek görüntü farkı ve kayıt izolasyonu | Yerel tarayıcıdan çalıştırılabilir. Stil kalitesi puanı veya cihaz FPS’i değildir. |
| UE5, Unity, ZBrush | Uygun makinede ayrı pilot adayları | Kayıp Gelgit için çalıştırılmadı. |
| Context7 | Sürüme göre dokümantasyon getirme | Bu projeye MCP kurulmadı; aşağıda sürüme sabit birincil kaynaklar var. |
| Superpowers | Kanıt üretmeden bitmiş saymama yaklaşımı | Tam paket kurulmadı; aynı lensle ölçülü kanıt ilkesi bu küçük denetimde uygulandı. |

## Kanıtı yeniden üret
```sh
npm ci
npm run build
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
```
Ayrı terminalde Playwright (ve uygun Chromium) ile Python Pillow hazırken:
```sh
node tools/visual-proof/atlas.cjs http://127.0.0.1:4173/
```
Playwright oyun bağımlılığına eklenmez. Ayrı kurulumdaysa `PLAYWRIGHT_MODULE` ile yerini; özel tarayıcıysa `CHROMIUM_BIN` ile ikiliyi belirt. `VEYR_SOFTWARE_GL=1` seçeneği göreli, yerel kanıttır; donanım performansı sayılmaz.

Eski ve yeni görüntüler, başlık/düğme alanları dışında aynı kırpımda karşılaştırılır. Araç üç kamera, üç doku kanalı, tarayıcı hatası yokluğu ve kayıt değişmemesi koşulunu yalnız yerelde denetler. Piksel farkının yüksek çıkması “daha güzel” demek değildir; sanat kararı karelere bakarak verilir.

## Dayanaklar
- [Superpowers · sonuçtan önce doğrulama](https://github.com/obra/superpowers/tree/main/skills/verification-before-completion)
- [Context7 yaklaşımı](https://github.com/upstash/context7/blob/master/docs/overview.mdx)
- [Three.js r179 GLTFLoader kaynak kodu](https://github.com/mrdoob/three.js/blob/r179/examples/jsm/loaders/GLTFLoader.js), [Ashbelow için ayrı r147 kaynak kodu](https://github.com/mrdoob/three.js/tree/r147)

## Çalıştırılan motor karşılaştırması

- **Blender Cycles:** aynı üretim Mira GLB ve üç taş kanalıyla ayrı bir fener görünümü çizildi. Komut: `node tools/materialize-models.mjs && blender -b --python tools/blender-proof/fener.py -- /tmp/fener-proof.png`. Bu bir çevrimdışı referans, oyun içi grafik değil.
- **Godot 4.8:** canlı sürümün Mira atlası ve aynı üç taş haritası içe aktarıldı. 25 kemik, 3 skinned mesh ve 8 klip doğrulandı; OpenGL/Mesa yazılım çizicisinde gerçek viewport kareleri alındı. Godot örneği tam oyun veya cihaz FPS testi değildir.
- **Three.js:** iki dünyayı aynı lensle kıyaslayan otomasyon üç açıya ait pikselleri etiket dışı alanda ölçtü. Üç doku yüklendi, kayıt değişmedi. Değişen piksel oranı görsel kalite puanı değildir.
