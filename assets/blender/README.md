# VocalSign — Blender 2D Studio Asset Pipeline

Folder ini berisi skrip generator **Blender (`bpy`)** untuk me-sculpt dan me-render aset **2D PNG transparan resolusi tinggi** (tanpa perlu Three.js 3D WebGL di browser sehingga aplikasi web tetap super ringan dan cepat!):

## Aset yang Dihasilkan
- `frontend/public/assets/vocalsign_bird_standby.png` (512×512 RGBA)
- `frontend/public/assets/vocalsign_bird_grooving.png` (512×512 RGBA)
- `frontend/public/assets/vocalsign_bird_mute.png` (512×512 RGBA)
- `frontend/public/assets/vocalsign_logo.png` (512×512 RGBA — ikon V-wing + nodus *Amber*)
- `assets/blender/exports/vocalsign_bird.blend` & `vocalsign_logo.blend`

## Cara Render Ulang di Blender
```bash
blender --background --python assets/blender/generate_vocalsign_assets.py
```

