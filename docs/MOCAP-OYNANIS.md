# Kayıp Gelgit · İnsan hareketi oynanış provası

Önceki prova yalnız atölyede oynatıyordu. Burada [CMU'nun gerçek stüdyo kayıtları](https://mocap.cs.cmu.edu/) aynı mevcut rıhtım, set, vapur, diyalog ve kampta bağlama göre seçiliyor. Kaynak koşulları [NOTICE](../tools/mocap/NOTICE.md). Ham BVH dosyaları ve üçüncü taraf dokular oyuna aktarılmadı.

| Bağlam | Mevcut seçki | Oynatılan bölüm |
| --- | ---: | --- |
| Yürüyüş | 23 | Doğal gövde, omuz ve kol ritmi |
| Yan / geri yer değiştirme | 6 | Hızlı yön değiştirmede düşük etkili ağırlık aktarımı |
| Dönüş | 22 | Yön değişiminde omuz hareketi; uygun sağ/sol örneği işaretlenir |
| Rampa / merdiven | 14 | Eğimde üst gövde; ayak konumunu ham kayıt belirlemez |
| Başlama / durma | 5 | Hareket girişinde ve durduktan hemen sonra |
| Boşta | 3 | Alternatif nötr duruş / ağırlık kaydırma |
| Sohbet | 11 | Mevcut diyalog sırasında Mira ve İzci’nin küçük beden jestleri |
| **Oynanış havuzu** | **84** | **İki mevcut rig, özgün kök ve alt beden sistemini korur** |

Arşivin **113/113** kaydı atölyede kalır. 29 kayıt yalnız orada kaldı: yük/sandalye teması veya bu anlatıya uymayan hareket. Adaylar bağlama girildikçe rotasyona girer; her geçiş eski animasyonun üzerine kontrollü ve küçük bir üst gövde katmanı uygular. Aynı dolaşma rotasında 84’ünün birden görülmesi beklenmez. Yük/sandalye animasyonuna haritada hayali eşya veya mobilya eklenmedi.

- Poz sönümleme yalnız omurga, göğüs, boyun, baş, köprücük ve kollara uygulanır. Kök hareketi, kalça, ayaklar, zemin temas çözümü, rota ve fizik önceden nasılsa öyle çalışır.
- Paket yüklenemezse var olan animasyon kalır. Az hareket veya çatışma modunda kayıt katmanı kapalıdır. Ana kayıt ve eski provalar farklı anahtar/sürümdedir.
- 68 otomatik test ve Chromium gerçek WebGL rıhtım/konuşma ile dört mevcut rota ayrı kontrol edildi. Fiziksel cihaz, yeni yüz mocap veya bütün kayıtların tek tek sanat kabulü yapılmadı.
