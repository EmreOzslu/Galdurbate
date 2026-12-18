# İzci — continuous adult anatomy

Base topology, UV layout and eye/lingual helper meshes: MakeHuman hm08.
Source repository: [makehumancommunity/makehuman](https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482); license [CC0 1.0, section C](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/LICENSE.md#c-the-license-for-the-bundled-assets).
Original dataset assets credit Data Collection AB, Joel Palmius and Jonas Hauquier (2020); the morph file headers additionally credit original contributor Manuel Bastioni (2014). No MakeHuman application code or external skin texture was incorporated.

| Path relative to MakeHuman root | SHA-256 | Use |
| --- | --- | --- |
| makehuman/data/3dobjs/base.obj | 8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c | Cropped closed anatomical surface from the adult head/neck region, eyes and original UVs |
| makehuman/data/targets/macrodetails/caucasian-male-young.target | 70e228ba7164737dae664454394536fc5935fa48d333c1a97d77e2dc6eacc5f5 | Adult male morph delta, 70% |
| makehuman/data/targets/macrodetails/african-male-young.target | 894abc1fbb3d28543a51fef16f89d5d4bdf9aa2e1534413339811a3d47818b7d | Adult male morph delta, 30% |

Derived model retains the existing Galdurbate Scout's costume and animation concepts, with recoloring, adapted collar, authored fascia, procedural skin-pigment vertex colors, authored eyebrows and iris meshes, scalp hair and normalized Head/Neck/Jaw vertex weights. Materials were authored as scene data, using no photographic facial reference or image generation. Retained clip identifiers: Idle, Walk, Talk, Gesture, Guard. GLB is Y-up and faces +Z. FBX is available for downstream Unreal import experiments (no actual Unreal execution verified here).

To reproduce, download the three originals above to `sources/`, preserve their original names, and run `blender -b --python build_player.py` (tested in Blender 4.3.2). `player.blend` contains the editable authored output and the source mix, so browser players need neither originals nor Blender. `proof.py` reimports the actual exported GLB then renders a close-up.

## Fener Vardiyası oilskin derivation
The garment/texture are original and are built by `tools/blender-proof/tailor_izci.py`.
To reproduce, put the source script in a working folder next to the previous
`izci-human.glb` as `prior.glb`; use the version from Galdurbate commit
`2ebb01a545100c81d7fb17e4e174c6df1d63f0fb` (gunzip its asset). Run Blender
headless on that script; it saves the packed authoring file and exported GLB.
The prior anatomical license above continues to apply.
