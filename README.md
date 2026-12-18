# Galdurbate · Kayıp Gelgit

**[Kayıp Vapur 3B bölümünü oyna](https://kayip-gelgit.emreco.chatgpt.site/)**  
Bu önizleme hesap sahibine açık; ChatGPT oturumu gerekebilir.

Veyr İskelesi'nde Mira'yla konuş, vapura ulaş ve yolcuların isimlerinin kime ait olduğuna karar ver. Bu, yeni 3B üretim hattını sınayan kısa bir bölüm; Baldur’s Gate 3 ölçeğinde tam oyun veya Unreal build’i değil.

- **3B sahne:** Islak taş rıhtım, tuz pazarı, hareketli set, dalgalı su, dinamik gölge, yağmur ve yanaşmış vapur. Yürümek için zemine ya da hedef işaretine tıkla/dokun.
- **Görev:** Kanıt, vana, bakım kanalı veya sıra tabanlı çatışma; ardından iki kamp sonu. Vana alt pazar rotasını değiştirir. Oturum bu tarayıcıda saklanır.
- **Rig:** Blender'da 21 kemik ve 5 hareket klibi; aynı iskeletle Three.js GLB. Şimdilik karakterler ortak gövde kullanır. Yakın konuşma kamerası ve stilize yüz var; dudak eşleme ve ham mocap yok.
- **Fizik:** Rapier ile 60 Hz sabit adımda vana yanında fırlayan varilin çarpışması. Görsel su, tam akışkan simülasyonu değildir.
- **Üretim:** [30 maddelik hedef](docs/UC-BOYUTLU-STANDART.md) · [Blender/Unreal aktarımı](docs/URETIM.md) · [Eski 2B sürümün kaynak arşivi](https://github.com/EmreOzslu/Galdurbate/tree/efdcfc4d77ba9d0fa96ce6fa69c4063e07aadc6f)

## Yerelde çalıştır
```sh
npm ci
npm test
npm run dev
# Yayın çıktısı: npm run build → dist/
```

Oynarken Kamera düğmesi veya Q ile açıyı değiştir; masaüstünde fare tekeri yakınlaştırır. E yakındaki noktayı açar.
