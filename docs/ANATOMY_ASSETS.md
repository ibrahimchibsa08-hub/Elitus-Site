# Whole-body anatomy assets (Z-Anatomy → ELITUS)

Source: Z-Anatomy (CC BY-SA 4.0), built on BodyParts3D. https://github.com/Z-Anatomy/The-blend
The repo's `Z-Anatomy.zip` contains `Startup.blend` (~300 MB, Blender 3.5 format, ~7,000 named structures such as
"Abductor pollicis brevis.l" / ".r" for left/right) and `TA2.csv` (Terminologia Anatomica names).

Goal: for each region in `src/anatomy/regions.js` produce `public/models/<id>.glb` (<= ~8 MB) and `<id>.json`
(format in public/models/README.md). Region ids: head-neck, thorax, abdomen, pelvis, upper-limb, lower-limb,
skeleton, muscles, nervous, vessels.

Steps (needs Blender, free, run on your own computer):
1. Open Startup.blend in Blender (File > Open). Inspect the Outliner to see how structures are grouped.
2. For each region: select its objects, apply a Decimate modifier (ratio ~0.2-0.4), then
   File > Export > glTF 2.0 (.glb), "Selected Objects" only, "Apply Modifiers" on.
3. Build the json: one entry per object name (layer = bones / muscles / arteries / veins / nerves / organs ...).
   Course, supply and clinical text are NOT in the atlas and must come from your textbooks/lecturers.
4. Keep the CC BY-SA credit on the Anatomy Lab page; share-alike applies to the converted models.
