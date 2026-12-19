# Mira geometry acceptance

Frozen input: V27 Mira, SHA-256 `0ab5133b222f78175540ce562feb521b4824bed3730d01ebf2c4871a5a7bccfe`.
Actual game GLB and runtime finger/eyelid functions. No reference image is a test target.
The grip excitation is deliberately synthetic for Mira, not a claim that her native gameplay triggers gripping.

## Reproduce

1. Materialize model and install project dependencies; keep a read-only V27 source copy.
2. Run `node tools/anatomy/mira-acceptance.mjs web3d/assets/mira-veyrliman.glb web3d /tmp/mira-benchmark`. For exact frozen-source replay set `MIRA_EXPECT_SHA` to the digest above.
3. Run `blender -b -t 4 -P tools/anatomy/mira-clay.py -- /tmp/mira-benchmark /tmp/mira-clay`. Script renders frozen exposed neutral in four directions, both open/gripped hands, and open/blink eyes. Hand cameras derive naturally from sampled knuckles and are shared between open and grip. Light is unchanged across poses.
4. Generate a second report from the candidate, using its actual runtime modules. Run `node tools/anatomy/mira-compare.mjs baseline/report.json candidate/report.json` for regression checks. Report pathological shape changes even with a technically completed build. `--strict-grip` knowingly rejects V27 because grip .82 is an identified stress failure.
5. For stress sweep, set `MIRA_ONLY_GRIP=1 MIRA_GRIP_TEST=.40` etc.; do not compare different grip inputs as if they were geometry revisions.

## Acceptance checks

- Skin actual Three.js sample bases, count inversions against a transported rest triangle normal and area collapse against its own original area. Excludes degenerate source faces from scoring. One triangle can trigger both flags; counts are flags, not necessarily distinct triangles.
- Measured cuff join from nearest matching palm/cuff anchor pairs (max 26 mm rest search) with report on 95th-percentile opening vs rest. Flags large cracks, not triangle-to-triangle collision completeness.
- Check weld mismatches within hand-selected regions of each primitive, and independently verify both eyelids resolve and modify actual facial vertices.
- Screenshots are exact posed geometry baked to Blender clay, not proof of WebGL material fidelity. Color, weather and character eye texture response are separate acceptance tasks.
- V27 stress grip flags 4 normal reversals and 12 tiny projected areas, while tested gameplay-like samples pass. No replacement asset or runtime production change is delivered by this benchmark.
