# Fener Altında · Üretim ve doğrulama

## Bugünkü değişiklik
- 01, 02, 05, 07, 09: aynısını oynanabilir sahnede kullanan üç zamanlı kamera planı, iki ayrı karakter, tepki animasyonu ve sıcak/soğuk ayrık portre ışığı. Seslendirme veya Türkçe dudak senkronu uygulanmadı.
- 03, 04, 11, 12: Mira’nın 25 kemikli yüz/beden rig’i ve 8 klibi, İzci’nin 21 kemikli rig’i ve 5 klibi; iki düzenlenebilir Blender dosyası. Yürüyüş temposu ve zemin yüksekliği geçişi değişti. Ayak kilidi/IK ve yüksek çözünürlüklü yüz taraması yok.
- 06, 08, 14: taşın ıslaklığı, parçalı birikintiler, rüzgâr yağmur ilişkisi, fener konumundan ve gökyüzü yönünden hesaplanan yansıma. Oyun içi prosedürel malzemeler; Substance ve KTX2 aşaması uygulanmadı.
- 13: klipler Blender’da elle yazılan pozlardan üretildi. Mocap kaydedilmedi.
- 15, 16: iki ayrı FBX ve Editor içe aktarma betiği hazır; UE5 kurulumu olmadığı için render, Control Rig, Lumen, Nanite veya Sequencer doğrulanmadı. [Epic’in Lumen teknik belgesi](https://dev.epicgames.com/documentation/en-us/unreal-engine/lumen-technical-details-in-unreal-engine) UE hedefini seçerken kullanılmalı.
- 17, 18, 19, 20: Three.js/WebGL 2, mevcut sabit adımlı Rapier korunuyor. Ayrı rüzgâr/dalga/yağmur ve malzemeye bağlı adım sesi üretimi var. Tarayıcı testleri fiziksel cihaz FPS’inin yerine geçmez.
- 10: önceki ve bu sahne, oyun içi kareler olarak ayrı incelendi. Bu tur ücretsiz içerik, stilize rig ve tarayıcı sınırları içindeki kalite geçişidir.

## Blender ve Unreal aktarımı
1. `art-source/Mira-Fener-Altinda.zip` ve `art-source/Izci-Fener-Altinda.zip` arşivlerini ayrı aç. Düzenlenebilir `.blend` ve FBX’ler temiz Blender oturumlarında açıldı; Mira/İzci için iskelet ve klip sayıları korundu.
2. FBX’leri UE5’te Skeletal Mesh ve Import Animations işaretli biçimde aktar. Python Editor Script Plugin açıksa, FBX’leri `art-source/` altına açıp `tools/ue5_import_benchmark.py` betiğini editör içinde çalıştır. Betik kendi klasörlerine içe aktarır ve mevcut varlıkları değiştirmez; burada yalnız Python sözdizimi denetlendi.
3. Varlık adlarını/kemik kökünü ve birim ölçeğini açıp doğrula. Animasyon yığınları editör içe aktarım ayarına göre ayrıca seçilebilir. Test edemediğimiz UE5 adımlarını yapılmış sayma.
