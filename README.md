# Galdurbate · Kayıp Gelgit

**[İnsan Yüzü sürümünü oyna](https://kayip-gelgit.emreco.chatgpt.site/)** · **[Karakterleri önce/sonra karşılaştır](https://kayip-gelgit.emreco.chatgpt.site/?karakter=1)**  
Bağlantılar hesap sahibine açık; ChatGPT oturumu gerekebilir.

Mira ve İzci, ayrı insan anatomisi ağlarıyla yeniden modellendi. Açılışta **Karakterleri karşılaştır** bölümünden aynı ışık ve lensle **Yüz**, **Profil** ve **Yürüyüş** görünümlerini seç. Karşılaştırma görev ve kayıt durumunu değiştirmez.

- [50 teknik öneri ve alternatif araç](docs/50-KARAKTER-TEKNIGI.md)
- [Varlık kaynakları, uygulananlar ve ölçüm sınırları](docs/INSAN-YUZU.md)
- [Önceki 3B sürüm](https://github.com/EmreOzslu/Galdurbate/tree/01f02d35b9ad60fbab137a17f98a470a36f12072)

## Yerelde
```sh
npm ci
npm test
npm run dev
# Dağıtım: npm run build → dist/
```

İstemci Three.js/WebGL 2. Üretim adımı yeni sıkıştırılmış ağları yerel GLB olarak açar; tarayıcıya normal GLB gönderilir. Yerel kayıt anahtarı ve görev rotaları korunur.
