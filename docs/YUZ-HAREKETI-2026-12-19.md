# Yüz hareketi • 19 Aralık 2026

Kapsam: mevcut Mira ve İzci GLB'leri, aynı konuşma ve oyun süresi. Geometri yeniden modellenmedi; aşağıdaki işler mevcut Three.js deformasyon katmanındadır. Değişiklikler kamera, kayıt veya rota işine dokunmaz.

| İş | Ne değişti | Kanıt |
| --- | --- | --- |
| YH-01 | Kırpış hızlı kapanıp biraz daha yumuşak açılıyor; var olan kapanış zamanı aynı. | Tepe, iki eş uzaklıktaki örnek ve açılış süresi sınanıyor. |
| YH-02 | Mira ve İzci oyun dünyasında konuşma açık değilken farklı sakin aralıklarla göz kırpabiliyor. | İki ayrı zaman çizelgesi; gerçek iki GLB'de bekleme kırpışı ve azaltılmış hareket kapısı. |
| YH-03 | İris, hedefin yükseklik farkına göre baş hareketinden bağımsız yukarı-aşağı kayıyor. | İki GLB'de yukarı/aşağı hedefe verilen işaret ile gerçek skinned vertex farkı. |
| YH-04 | Yalnız yakındaki bir konuşmacıda gözler çok hafif içe, uzakta tekrar nötre bakıyor. | İki gerçek modelde birbirine ters X işaretli morflar ve yakın/uzak hedef sınaması. |
| YH-05 | İzci, Mira'nın konuşma mimiklerini taklit etmek yerine ayrı dinleme kaşı ve ağız köşesi kullanıyor. | İzci GLB'sinde farklı anlarda pozitif/negatif gerçek ağırlık değerleri; mevcut Mira davranışı korunuyor. |

**Sınır:** Headless Node, Three.js GLTFLoader ve mevcut gerçek modellerde deformasyon/regresyon kontrolü. Yapılan, sanatsal aşinalık veya fiziksel cihazda performans onayı değildir; sabit kadrajlı gözle kabul ayrı tutulur. İnsan mocap değildir.
