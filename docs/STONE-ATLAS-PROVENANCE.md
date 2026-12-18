# Veyr rıhtım döşemesi — ıslak taş atlası

Photo-based PBR material from [Cobblestone Floor 04 by Rob Tuytel](https://polyhaven.com/a/cobblestone_floor_04), [Poly Haven CC0 asset license](https://polyhaven.com/license). The asset page reports approximately 6.8 pixels per centimetre at 1K (about 1.5 m width). The atlas uses 768² color (sRGB), 736² GL normals and 512² roughness (linear data). The three original 1K JPG files were resized with Lanczos and converted to WebP; the originals were verified against the official asset JSON MD5 values before conversion. No original map was assumed to represent a wet surface; our world shader separately controls wet darkness, shelter drying, roughness and pooling.

| Runtime file | Source API key | Role |
|---|---|---|
| quay-diffuse.webp | Diffuse / 1k / jpg | photograph-derived albedo |
| quay-normal.webp | nor_gl / 1k / jpg | chipped edge and recessed joint lighting |
| quay-rough.webp | Rough / 1k / jpg | dry base roughness |

Runtime uses only local vendored files. The loading promise settles false on fail or time budget; lower-detail existing pavers stay available as fallback. With the atlas available, the old paver instancing batch is hidden. Strongly patchy areas receive a thin animated water film; those are not full scene mirror or SSR. Local lamp reflections use physically positioned emitters and the sky model, while small ripple normals disturb reflected light. The rain shader suppresses streaks below covered market stalls and lights them near actual fixture positions. Authored contact shadows for props/actors are deliberately bounded to ground contact and do not stand in for the directional key’s shadows.

Reproduce asset retrieval URI from [the official file API](https://api.polyhaven.com/files/cobblestone_floor_04). Verify the original MD5 listed in API before resizing. Render is browser-verifiable; no native-device frame rate is implied.
6f505648e7b8da6b62f6590c0fd5916fd3d671cc7cfa1cb07519424e5607c4b2  assets/atlas/quay-diffuse.webp
8210a85e5c75c7cfac931e723c0db8d207f0b065a09c4a0d22c2cfeafbb17750  assets/atlas/quay-normal.webp
fce3406b8f35d64d738915926ed748c80a46fc1ab5c8b579a9611cd4674d858c  assets/atlas/quay-rough.webp
