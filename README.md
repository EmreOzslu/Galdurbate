# Galdurbate · Kayıp Gelgit

**[Fener Altında sürümünü oyna](https://kayip-gelgit.emreco.chatgpt.site/)**  
Tarayıcı bağlantısı hesap sahibine açık; ChatGPT oturumu gerekebilir.

İskeleye in, **Mira’yla konuş** ve istersen diyaloğun üç farklı kamera planını görmek için birkaç saniye bekle. Bu sahne oynanan dünyada gerçek zamanlı çizilir. Sahnenin ardından kanıt, vana, bakım kanalı veya sıra tabanlı çatışma rotalarıyla vapura çıkılabilir.

- **Karakter:** Mira ve İzci ayrı yüz, saç ve kıyafet geometrisine sahip. Mira 25, İzci 21 kemik; sekiz ve beş animasyon klibi. Vücut yönü diyalogda diğer karakteri takip eder.
- **Dünya:** Islak taş derinliği, yerel fener ve gökyüzü yansımaları, rüzgâr, parçalı su birikintileri ve ayrıştırılmış fırtına/ortam sesi. Yansımalar yaklaşık; ışın izleme değildir.
- **Üretim:** [20 maddelik yönerge](docs/YIRMI-URETIM-YONERGESI.md) · [Uygulama durumu ve UE5 aktarımı](docs/URETIM.md). Önceki 3B sürüm [8f6296b](https://github.com/EmreOzslu/Galdurbate/tree/8f6296b7cd9a4db570f147353d3ce3ed83b911fb), 2B prototip [efdcfc4](https://github.com/EmreOzslu/Galdurbate/tree/efdcfc4d77ba9d0fa96ce6fa69c4063e07aadc6f) üzerinden erişilebilir.
- **Sınır:** Stilize gerçek zamanlı Three.js/WebGL 2 sürümü; Unreal build’i veya fotogerçekçi AAA oyun değil. Seslendirme, mocap, tam ayak IK ve fiziksel iPad performans ölçümü henüz yok.

## Yerelde çalıştır
```sh
npm ci
npm test
npm run dev
# Yayın çıktısı: npm run build → dist/
```

Zemine veya yer işaretine dokunarak yürü. Kamera düğmesi ve Q açıyı değiştirir; E yakındaki nesneyi açar. Kayıtlar aynı tarayıcıdaki önceki 3B sürümle uyumludur.
