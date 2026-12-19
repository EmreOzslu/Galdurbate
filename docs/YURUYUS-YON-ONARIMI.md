# Yürüyüş: iskeletin yönü ile rota aynı
Önceki sürümün iskele → set kapısı oyun rotası, yerel WebGL’de normal telefon kadrajında kare kare kaydedildi. Sorun dönüş planı değil: 113_25 yürüyüş kaydının ortalama kalça yönü aktörün ileri ekseninin yaklaşık 180° tersiydi. Ayaklar oyun hedeflerine uzanırken kaydın üst bedeni başka yöne bakıyordu. Eski dönüş testleri destek tabanını kontrol ediyordu ama bu ters yöne bakma durumunu yakalamıyordu.

- Kaydın yalnız ortalama yatay yönü kaldırıldı. Kalçanın, belin, omuzların ve kolların her adımda yaptığı ileri/geri salınım, gerçek iskelet verisinden gelmeye devam eder. Topuk teması düzeltmeden **sonra** eşleştirilir.
- Oyun hızı ve adım boyu birlikte düzeltildi: ölçülen azami hız 2,45 → 1,47 m/s; temas adımı 0,46 → 0,62 m. Adım temposunun üst sınırı yaklaşık 5,33 → 2,37 adım/sn. Düz zeminde kalça taban indirmesi 11,2 → 4,2 cm; rampa iniş/yükselişinde ikincil esneme yalnız temas gerçekten gerektirirse artar.
- Birbiriyle aynı fazda olmayan üst beden kayıtları normal yürüyüşe artık eklenmez. Konuşma ve dönüş davranışı ayrı kalır. Azaltılmış hareket tercihi düzeltilmiş yürüyüşü eski yürüyüşe döndürmez.
- Araçlar: Three.js iskeletlerini gerçek game rig’iyle sınayan Node testi; Chromium normal telefona benzer kadrajda önce/sonra; çekirdekte ayak yerleşimi, rampa ve kayıt kontrolleri. Fiziksel iPad/FPS ölçümü değildir.
