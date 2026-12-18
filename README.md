# Galdurbate · Kayıp Gelgit

**[Tarayıcıda oyna: Kayıp Vapur](https://kayip-gelgit.emreco.chatgpt.site)**  
Oyun bağlantısı bu önizlemenin sahibi için açıktır; ChatGPT oturumu gerekebilir. Kaynak bu depoda. Oyunun çevrimdışı HTML kopyası da ayrı çalışır.

Veyr kenti her gece Çan’a bir bedel ödüyor: hatıralar. İskeleye dönen yabancı olarak kayıp vapurun nerede olduğunu bul, yolcular için bir rota seç ve kararının izini ertesi gün rıhtımda gör.

## İlk oynanabilir bölüm
- İki meslek: **Set Muhafızı** ve **Tuz Kâtibi**.
- Mira ve Erel; deliller, 2Z6 konuşma kontrolleri, kamp ve değişen rıhtım.
- Kaptanı kanıtla ikna et, bakım kanalına gir, vanayla vapuru yana al veya muhafız hattını aş.
- **8 × 6** sıra tabanlı çatışma. Nöbetçileri etkisiz bırak veya iki işaret kolunu çek; kayıp ve geri çekilme hikâyeyi kilitlemez.
- Türkçe ve tek kişilik. Kayıtlar bu tarayıcıda durur. Bu sürüm 100 maddenin tamamını içeren tam oyun değil; onun ilk oynanabilir kesiti.

## Yerelde
```sh
python3 -m http.server 8000
```
Sonra tarayıcıda `http://localhost:8000` adresini aç. İstersen `oyna.html` dosyasını indirip tek başına açabilirsin. Düğmelere, savaşta parlayan komşu karelere dokun. Hikâye seçenekleri 1–6 ile de seçilebilir.

## Test
```sh
node tests/story.cjs
node tests/combat.cjs
```
Kaynak: `story.js` görev ve seçim kuralları; `combat.js` taktik motoru; `app.js` arayüzü ve kayıt; `assets/` özgün SVG çizimler. Dış API veya oyun hesabı gerekmez.
