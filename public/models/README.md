# Adding licensed 3D anatomy models

1. Export a small region (under ~5–10 MB) as `.glb` (Blender: File → Export → glTF 2.0).
2. Save it here, e.g. `skeleton.glb`, next to `skeleton.json`:

```json
{
  "layers": [{ "id": "bones", "label": "Bones", "color": "#e5d6b7", "offset": [0, -0.2, 0] }],
  "structures": {
    "Femur_R": { "name": "Right femur", "layer": "bones", "ta": "Femur",
                 "course": "...", "supply": "...", "clinical": "..." }
  }
}
```
The key is the mesh name inside the .glb. Meshes without an entry are not shown.
3. Register it in `src/anatomy/regions.js`.

Keep credit lines for CC BY / CC BY-SA models (e.g. Z-Anatomy: CC BY-SA 4.0) on the Anatomy Lab page.
