# Karakter işçiliği · on uygulama
Galdurbate / Kayıp Gelgit. Hedef: karakteri yalnız yakın portrede değil, izometrik oyun kamerasında da tutarlı göstermek. Karakterler Veyr'e ait; başka oyundan geometri, doku veya yüz kopyalanmadı.

| # | Yöntem | Bu dilimdeki uygulama |
|---|---|---|
| 1 | Anatomik yüz düzlemleri | İzci burun köprüsü, şakak, çene ve elmacık; Mira göz çevresi, yanak ve çene. Susturulmuş ışık altında ön/profil kontrolü. |
| 2 | Derinliği oturan, ortak sürücülü göz | Mira göz akı, iris ve bebek aynı kafa kemiğinde kaldı; birlikte geri yerleştirildi. Ak/parlaklık ve iris malzemesi ayrıldı. |
| 3 | Göz kapağı derisini doğru kemiğe bağlama | Var olan fakat yüz ağında kullanılmayan kapak kemiklerine 300 kadar yeni ağırlık kaydı. Kaşlar kesik tekil geometri yerine yüzü izleyen ince bantla yeniden işlendi. |
| 4 | Kesintisiz ense ve yaka | İzci'de yaka üstü boyun profili; Mira'da ense ağırlıkları baş/ense boyunca kesintisiz, yaka önü alçaltıldı. |
| 5 | Saç kütlesi ve bağ noktaları | İzci'nin asimetrik tepesi; Mira'nın ayrı saç tutamı yüzü koruyor, örgü kuyruğunda kafa/ense ağırlık aktarımı var. Dinamik saç simülasyonu değildir. |
| 6 | Diz şekli ve ağırlık geçişi | Mira'nın pantolon diz halkasında uyluk/baldır payı kademeli. Gerçek oyun iskeletleriyle ikili IK ve öne diz bükme kontrolü. |
| 7 | Ayak bileği ile tabanı ayırma | Bilek bandı düşük doz ayak/baldır ağırlığı alıyor; tabanın rijit kemiği ve mevcut oyun temas çözücüsü aynı. |
| 8 | Bilek, manşet, el | İki iskeletin bekleme pozları farklı el/bilek açıları alıyor; Mira manşetinde yük elle paylaşılır. Bağımsız parmak kemikleri henüz yok. |
| 9 | Özgün malzeme ve yerel dikiş | Mira'nın 192×192 yelken bezi atlası, eldiven ve bot dikişi, Veyr dalga pusulası. İşaretler örnek alınan sanat çalışmalarından kopyalanmadı. |
| 10 | Aynı poz/ışık kabulü, skin ve GLB kontrolü | İki model önce/sonra, iki gerçek rig, hiyerarşi, poz sınırları ve oynanışa dönüş. Yalnız revize edilen dosyalar oyuna yüklenir; önceki A/B dosyaları karşılaştırma açılınca gelir. |

## Referans ve araç seçimi
- [Larian Art Blast](https://magazine.artstation.com/2023/09/larian-studios-baldurs-gate-3-art-blast/), [Luna De Groote · İnsan Tav](https://lunadegroote.artstation.com/projects/dKPW53), [Wayne Chu · Isobel](https://www.artstation.com/artwork/g03oE8), [Alena Dubrovina ve Koen Van Mierlo · Adobe söyleşisi](https://www.adobe.com/products/substance3d/magazine/bringing-life-to-legends-character-art-in-baldurs-gate-3.html): burun ve göz çevresinin düzlemleri, çizgileri nesnenin formuna oturtma, uzaktan siluet ile portre detayının farkı.
- [Maxon ZRemesher](https://help.maxon.net/zbr/en-us/Content/html/user-guide/3d-modeling/topology/zremesher/introduction/introduction.html) ve [Blender poz düzeltme](https://docs.blender.org/manual/en/latest/animation/drivers/workflow_examples.html) karşılaştırıldı. Blender 4.3'te mevcut topolojiyi koruyan cerrahi uyarlama seçildi; ZBrush, UE5, Unity veya Blender’da yapılmamış otomatik yeniden topoloji iddia edilmedi.
- [Blender glTF Exporter](https://github.com/KhronosGroup/glTF-Blender-IO), [Khronos örnek modelleri](https://github.com/KhronosGroup/glTF-Sample-Assets), [glTF Validator](https://github.com/KhronosGroup/glTF-Validator), [glTF Transform](https://github.com/donmccurdy/glTF-Transform), [meshoptimizer](https://github.com/zeux/meshoptimizer): ağırlık/bit düzeyi koruma, doğrulama ve indirme seçenekleri. Motion parity bu turda Three.js ve GLB yapısı üzerinde test edildi; Meshopt/Draco veya internetten hazır model içeri alınmadı.
- Yüzlerce deponun veya görselin tek tek incelendiği, Baldur’s Gate 3 üretim eşdeğerliği ya da fiziksel iPad performansı iddia edilmez.

## Tekrar üretim
- Scout: `blender -b -P tools/anatomy/izci/tailor_scout_form.py -- web3d/assets/izci-human.glb izci-form.glb`. Cilt/saç byte aralıkları dışında hiçbir şey değiştirilmez. `validate_scout_form.py` bu sözleşmeyi doğrular.
- Mira: Sanat adayındaki sürümlenmiş `mira-sculpt.glb.gz` ara yüzeyi kullanılır: `git show e8cdb40050208fb35840b3046b3f457de8756020:web3d/assets/mira-sculpt.glb.gz | gzip -dc > /tmp/mira-sculpt.glb`. Ardından `blender -b -P tools/anatomy/mira/refit_character.py -- /tmp/mira-sculpt.glb mira-veyrliman.glb`.
- `npm test`, `node tools/mocap/joint-audit.mjs .` ve tarayıcıdaki ana giriş ile `?karakter=1`. Ham üçüncü taraf reference görüntüleri depoya konmaz.
