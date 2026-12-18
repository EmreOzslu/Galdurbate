# Veyr Godot 4.8 kanıtı

Bu, Kayıp Gelgit oyunu değildir. Canlı Three.js oyunundan alınan aynı Mira atlas GLB’si, üç CC0 taş haritası ve yeniden hazırlanmış küçük bir ışık sahnesidir. Üretim GLB’si web sürümünde kullanılan gzip arşivinden açılır; eski karakter kullanılmaz.

```sh
project="$(node tools/godot-proof/prepare.mjs)"
godot --headless --path "$project" --editor --import --quit
godot --headless --path "$project"
godot --path "$project" --rendering-method gl_compatibility -- --capture
```

Headless adımlar kemik ve klipleri sınar. Son komut ekran sürücüsü gerektirir; gölge açık/kapalı ve portre için üç PNG üretir. İlk doğrulama Godot 4.8’de, Mesa yazılım OpenGL’de yapıldı; donanım FPS veya gerçek oyunun taşınabilirliği ölçülmedi. Varlık izinleri için [Rıhtım taşının kaynakları](../../docs/STONE-ATLAS-PROVENANCE.md) ve [Mira kaynakları](../anatomy/mira/ASSET-NOTICES.md).
