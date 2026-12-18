# Kayıp Vapur | Karakterleri kurtarmak için 50 teknik öneri

**Teşhis:** Sorun motor adından önce modelde. Küre gibi omuzlar, parçalı yanaklar, tekdüze cilt ve yüzün boyna oturmaması yakın planda hemen belli oluyor. Önce gerçek insan oranlarına sahip bir Mira ve İzci’yi aynı kamerada kanıtlayacağım. Bu ikisi oturmadan daha çok efekt, karakter ya da kemik sayısı çözüm sayılmaz.

**Geometri ve sanat**
1. **Lisansı açık anatomi tabanı kullan.** MakeHuman veya Blender Studio’nun uygun insan ağından başla; kafayı küre birleştirerek kurma.
2. **İki ayrı kimlik çıkar.** Mira ve İzci’nin çene, kaş, burun, göz derinliği ve boyun oranları farklı olsun.
3. **Baş-boyun birleşimini tek deformasyon yüzeyi yap.** Çeneyi, yanağı ve boynu ayrı toplar olarak gösterme.
4. **Omzu küre değil anatomiyle kur.** Köprücük kemiği, trapez ve koltuk altı aynı siluette birleşsin.
5. **Ölçeği kalibre et.** Boy, el ve baş oranlarını insan referansına ve oyundaki kapı/korkuluk ölçeğine bağla.
6. **Ön, yan ve üç çeyrek kontrolü yap.** Bir açıda güzel görünen ama profilde dağılan yüzü reddet.
7. **Yüzde bilinçli asimetri kullan.** Çok küçük kaş, ağız köşesi ve saç çizgisi farkı ekle.
8. **Gözleri kafaya doğru göm.** Göz küresi, göz kapağı ve iris ayrı çalışsın; gözler yüzde yapışık durmasın.
9. **Saçı kütle ve tel katmanlarına ayır.** Yakın planda yönlü birkaç katman, uzakta net siluet kullan.
10. **Kostümü kalıptan çıkar.** Yaka, dikiş ve kumaş kalınlığını gerçek kıyafet mantığıyla oluştur.

**Model üretimi ve malzeme**
11. **Blender Sculpt/ZBrush’ta önce büyük kütleleri düzelt.** Cilt gözenekleri ancak oranlar geçtikten sonra gelsin.
12. **Retopolojiyi hareket merkezlerine göre kur.** Ağız, göz, omuz, dirsek ve dizde yeterli kenar döngüsü olsun.
13. **Wrap veya Blender Shrinkwrap’i kıyasla.** İzinli taramayı ortak topolojiye geçirirken profil ve dudak çizgisini koru.
14. **Cilt tonunu bölgelerle boya.** Burun, göz altı ve sakal bölgesi tek renge düşmesin.
15. **Ciltte pürüzlülüğü ayrı yönet.** Alın, dudak ve göz kenarı farklı yansıtsın; yüz plastik gibi olmasın.
16. **Gözenek ve kumaş dokusunu haritalara taşı.** Siluet değişmiyorsa geometriyi artırma.
17. **Neutral ışıkta malzemeyi onayla.** Feneri kapatınca yüz ve giysi hâlâ inandırıcı olmalı.
18. **Painter/Blender/Krita ile aşınmayı elle yerleştir.** Kemer yuvası, dirsek, yaka ve bot gerçekten aşınan bölgeler olsun.
19. **Kumaş, deri ve metal davranışını ayır.** Islak keten yağlanmış çelik gibi parlamasın.
20. **Mira için işlevsel bir kıyafet dili kur.** İskelede çalışan birinin ağır kumaşı, ıslak eteği ve kullanılmış tokaları olsun.

**Rig ve oyunculuk**
21. **Rigify veya özel deformasyon iskeleti kur.** Animatör kontrollerini, oyuna aktarılan kemiklerden ayır.
22. **Ağırlıkları omuz, boyun ve el bileğinde elle temizle.** Otomatik ağırlığı üretim sonucu kabul etme.
23. **Önkol ve omuzda burulmayı dağıt.** Tek kemikte çökme görürsen twist veya düzeltici şekil kullan.
24. **Ayak için iki kemikli IK kullan.** Ayağı rampaya oturt, zemine dikilmeden diz yönünü koru.
25. **Taban temasını animasyon olayına bağla.** Adım sesinin ve ayak kilidinin aynı anda geldiğini kontrol et.
26. **Baş, göz ve boynun dönüşünü paylaş.** İnsan önce bakar, sonra başını ve bedenini toplar.
27. **Dudak ve çeneyi ayır.** Çene açılması konuşmanın tamamı değil; dudak için ayrı şekiller yaz.
28. **Göz kırpma, tereddüt ve nefesi ayrı katman yap.** Hiçbirini her replikte aynı sırada döndürme.
29. **Kendi çekimimizden mocap dene.** Telefon videosundan gövdeyi çıkar, Blender’da ayak ve el temasını temizle.
30. **Hareketi üç hızda test et.** Yürüyüş, koşu ve ani duruş tek klibin hızlandırılması olmasın.

**Alternatif araç ve motor yolları**
31. **Blender + MakeHuman/MPFB.** Açık anatomi tabanı, özgün kostüm, GLB ve düzenlenebilir Blender kaynağı için ilk yol.
32. **UE5 + MetaHuman Creator.** Ayrı yüz ve ses oyunculuğu denemesinde aynı Mira’yı yeniden kur; önce tek planla kıyasla.
33. **MetaHuman Animator.** İzinli görüntüden ifade çöz; dudak ve gözleri editörde incelemeden dışa aktarma.
34. **UE5 Control Rig ve Sequencer.** Ayak, bakış ve karşı planı tek kısa sahnede prova et.
35. **UE5 Lumen/Movie Render Queue.** Masaüstü benchmark’ını ayrı üret; render’ı iPad’de oynanan sürüm gibi gösterme.
36. **Reallusion Character Creator/iClone.** Hazır insan topolojisi, giysi ve yüz animasyonunu süre/lisans açısından dene; repo dağıtım hakkını ayrıca kontrol et.
37. **Daz Studio tabanlarını kıyasla.** Yüz oranlarını hızlandırabilir; etkileşimli kullanım hakkı net olmayan modeli oyuna koyma.
38. **Marvelous Designer veya Blender Cloth.** Kalıpla düşen kumaşı pişir; tarayıcıda tüm kumaşı canlı simüle etmeye çalışma.
39. **RealityCapture, RealityScan veya Meshroom.** İzinli fotoğraflarla gerçek yüzey çıkar; sonra düşük poligonlu oyun ağına aktar.
40. **Cascadeur veya Blender.** Kalça ağırlığı ve ayak temasını fizik referansıyla düzelt; otomatik sonucu elle incele.

**Tarayıcı ve yayın kabulü**
41. **Three.js karakter renderer’ını ayrı tut.** Modeli, malzemeyi ve klipleri kendi modülü olarak değiştir; kayıt/görev koduna dokunma.
42. **Yakın ve uzak model ayrımı yap.** Yakında yüz ve göz; uzak kamerada siluet öncelikli olsun.
43. **GLB’yi kemik ve animasyon bazında doğrula.** Açılıyor diye yetinme; doğru ağ gerçekten doğru kemiklerle hareket etmeli.
44. **KTX2/mesh sıkıştırmasını sonrasında uygula.** Önce görsel eşitliği, sonra bellek, ilk yükleme ve kare zamanını ölç.
45. **İkiz karakteri testte yakala.** Aynı kafa ve yalnız renk farkıyla geçen iki karakteri kabul etme.
46. **A/B çekimi sabitle.** Eski ve yeni yüzü aynı lens, ifade, ışık ve kadrajla yan yana koy.
47. **Çökme testi yap.** Eğim, omuz kaldırma, sert dönüş ve konuşmada açıklık/çakışma görürsen modeli durdur.
48. **iPad’de gerçek cihaz ölçümünü ayrı iste.** Emülasyonla yerleşimi kontrol et; FPS kanıtı gibi sunma.
49. **UE5 ve web kıyasına ayrı sütun aç.** Birinin render kalitesi, diğerinin erişilebilirliği veya tuş tepkisine kanıt değildir.
50. **Görsel kabul kapısı koy.** Yeni model eskiyle aynı lens altında belirgin üstün değilse onu canlıya alma. Hangi önerinin gerçekten uygulandığını repo notunda işaretle.

**İlk uygulama sıram:** 1–10’dan görünür insan oranları ve kıyafet, 14–19’dan yüz/malzeme, 21–23’ten mevcut rigle uyum, 41–47’den oyun içinde A/B. Unreal prototipi ayrı; Unreal kurulu değilse onu uygulanmış diye işaretlemeyeceğim.

Kaynaklar: [MakeHuman varlık lisansı](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md) · [Epic: Mesh to MetaHuman](https://dev.epicgames.com/documentation/en-us/metahuman/from-mesh) · [Epic: video ile MetaHuman animasyonu](https://dev.epicgames.com/documentation/metahuman/from-video-footage).
