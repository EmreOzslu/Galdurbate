# Galdurbate 3B üretim hattı

- Çalışan web istemcisi: Three.js / WebGL 2, Rapier WASM. UE5 çalıştıran bir tarayıcı veya yayın sunucusu değildir.
- `web3d/assets/mira.glb`: oyun istemcisinin okuduğu model. Blender kaynak ve FBX: `art-source/Mira-Blender-UE5.zip`.
- Düzenlenebilir Blender dosyası ve `tools/build_mira.py` model/rig kaynağıdır. Klipler: Idle, Walk, Talk, Gesture, Guard. GLB'de 21 joint ve 5 klip doğrulandı. FBX, ayrı Blender oturumunda tekrar içe alındı; 21 kemik ve 5 hareket eylemi korundu.
- UE5: arşivi aç, FBX'i Skeletal Mesh + Import Animations seçili biçimde aktar veya Python Editor Script Plugin açıksa `tools/ue5_import_mira.py` çalıştır. Dosyayı `art-source/mira.fbx` konumunda açılmış halde bırak. Unreal Editor bu ortamda yoktu; otomatik import betiği Unreal içinde çalıştırılmadı. Animasyon yığınları içe aktarma ayarına göre ayrı seçilebilir.
- Kullanımdaki versiyonda karakterler aynı rig ve gövdenin farklı tonlarını kullanır. Kamera yakın planı var; yüz taraması, mocap, seslendirme ve dudak eşleme henüz yok. Fizik ve cihaz performansı iddialarını bu sınırların ötesine taşımayın.
