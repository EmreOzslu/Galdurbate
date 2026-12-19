# Veyr · Mira ve İzci, ikinci kabul paketi

Taban: V28 özel oyun sürümünün kaynak dalı, `b0ec6b98fa6119e0cfc854f69a83581b75c9ab8e`. Harita, diyalog kamerası, karakter modelleri, kayıt ve görev akışı değişmez.

## Üretim farkı

- **Mira’nın eli:** Eldivenin başparmağı, avucu ve dört parmağı, ağın birbirine bağlı bileşenlerine göre ayrı tanınır. Kapalı poza etkisi yalnızca Mira profiline uygulanır; özgün GLB ve klipler değiştirilmez. En zorlu testte 4 ters dönen ve 12 aşırı daralan üçgen 0’a indi. 0–100% arasında 21 sentetik pozda eşik altı üçgen yok. Bu, bugün oyunda kullanılmayan güçlü bir kavrama için rig testidir; tam fiziksel temas iddiası değildir.
- **İzci’nin kıyafeti:** Yalnızca lacivert mumlu yelken bezi ceketin etek payı ayarlandı. Kaynak kliplerin 240 örneğinde, boşta duran İzci’nin pantolonuyla kesişen görünür etek üçgenleri 35’ten 14’e düştü. Dört diğer klipte ve Mira’da sonuç değişmedi; yürüme veya bütün kumaşı çözme iddiası yok. Renk ve gölge aynı yarıçapı kullanır.
- **İzci’nin uzanışı:** Mevcut 3B modelde özgün Blender anahtar kareleriyle 10 eklem eğrisi. El 42,9 cm yukarı, 53,4 cm öne uzanır; tutuş sabit ve başlangıca geri döner. Kayıttan yalıtılmış oyunda **İzci’nin uzanışı** olarak tetiklenir. Sadece görsel prova; fiziksel kola bağlanmadı. Hareket azaltmada kapalı.

## Doğrulama

- `npm test`: 53 test.
- `node tools/anatomy/mira-grip-acceptance.mjs web3d/assets/mira-veyrliman.glb web3d /tmp/mira-acceptance`: GLB hazırsa farklı pozlarda ölçer; çıktı JSON’dur.
- `tools/acceptance/check-gold.cjs`: gerçek Three.js sahnesinde iki ekran boyutu, yürü/dur/dön, Mira diyaloğu, iki bağımsız jest ve ana kayıt/mute koruması.
- `tools/acceptance/gold/author-scout-brace.py`: özgün Blender hareketi; temassız poz provası.
- Fiziksel iPad, sesli oyunculuk/lip sync, bütün karakterler için ayrı rig kabulü ve her pozda kumaş teması tamamlanmış sayılmaz.

## İlk adım ve rampada yeniden kalkış

Düz zeminde normal ilk adımda ölçülen destek ayağı kayması 45,503 mm’den sayısal ölçüm hassasiyeti içinde sıfıra indi. Rampada yeniden kalkışta yatay kayma 71,364 mm’den ölçüm hassasiyeti içinde sıfıra, destek ayağının referans yüzey sapması −55,982…+76,031 mm’den yaklaşık 0…+1,033 mm’ye indi. Yürüyüş kaydı, temas dizisinin devamı, yol bitişleri ve kamera korunur.

26 cm’lik ayrı mikro adımda yatay kayma 45,503→5,842 mm; artçı ayağın tek karede zeminden açılması ayrı bir uç vakadır. Bu sonuç tüm kısa/adım yönlerini kapsamaz. Ayrıntı: [aynı sahne ve sabit saat A/B](yuruyus-ilk-adim-metrikleri.json).
