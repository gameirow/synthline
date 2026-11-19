# Credits

Every third-party asset and library in Synthline, with its source and license. Add a row in the
same commit that brings something in. Skip anything whose license is unclear.

## Libraries (`vendor/`)

| Thing | Version | Used for | License |
| --- | --- | --- | --- |
| [three.js](https://threejs.org) | 0.187.0 | 3D renderer for Fracture's 3D acts. `three.module.js`, `three.core.js` and the addons `GLTFLoader`, `HDRLoader`, `BufferGeometryUtils`, `SkeletonUtils` | MIT (`vendor/three/LICENSE`) |
| [postprocessing](https://github.com/pmndrs/postprocessing) (pmndrs) | 6.39.6 | Bloom, shock wave, chromatic aberration, glitch, noise, vignette | Zlib (`vendor/postprocessing/LICENSE.md`) |

## Visual FX (`assets/fx/`)

| Thing | Files | Used for | License |
| --- | --- | --- | --- |
| [Particle Pack 1.1](https://kenney.nl/assets/particle-pack) by Kenney | `assets/fx/kenney/*.png` (55 of 80: circles, flares, lights, magic, scorch, scratch, smoke, sparks, stars, traces, twirls, dirt) | Sparks, flares, shock rings, smoke and debris. Converted to 256 px grayscale; tint and blend additively in code | CC0 |
| [Lightning](https://opengameart.org/content/lightning) by wreaderror (OpenGameArt) | `assets/fx/lightning/*.png` (8 seamless strips, cyan and violet, resized to 1024×256) | Arcs between pylons, electrified wires, 3D lightning ribbons | CC0 |

## 3D models (`assets/models/`)

| Thing | Files | Used for | License |
| --- | --- | --- | --- |
| [Transmission Tower](https://poly.pizza/m/m7914yKYkk) ×5 variants by iPoly3D (Poly Pizza; also [TYK3rPu7E5](https://poly.pizza/m/TYK3rPu7E5), [Xfb0lAPvnh](https://poly.pizza/m/Xfb0lAPvnh), [WZhSdczNJW](https://poly.pizza/m/WZhSdczNJW), [U2UQoR0jlR](https://poly.pizza/m/U2UQoR0jlR)) | `towers/transmission-a…e.glb` | Pylons along the 3D track; can be rendered as glowing neon edges | CC0 |
| [TV Tower](https://poly.pizza/m/R8DtfW6Nx5) by Quaternius (Poly Pizza) | `towers/tv-tower.glb` | Landmark on the 3D horizon | CC0 |
| [City Kit (Industrial)](https://kenney.nl/assets/city-kit-industrial) by Kenney | `industrial/*.glb` + `industrial/Textures/colormap.png` (chimneys, tanks, 6 buildings, water tower, windmill) | Power-station skyline in the 3D acts | CC0 |

## Environment maps (`assets/hdri/`)

| Thing | Files | Used for | License |
| --- | --- | --- | --- |
| [Kloppenheim 02](https://polyhaven.com/a/kloppenheim_02) (Poly Haven) | `kloppenheim_02_1k.hdr` | Night reflections on glass shards and metal | CC0 |
| [Satara Night](https://polyhaven.com/a/satara_night) (Poly Haven) | `satara_night_1k.hdr` | Alternative with warm artificial lights | CC0 |
| [Moonless Golf](https://polyhaven.com/a/moonless_golf) (Poly Haven) | `moonless_golf_1k.hdr` | Alternative, darkest | CC0 |

## Backdrops (`assets/bg-*.jpg`)

Painted in Canva (AI image generation) for this project: `bg-field`, `bg-jungle`, `bg-beach`
(Level 1). Fracture: Act I "power grid at night" is generated (Canva media `MAHbT7XCZbw`) but
not exported yet (Canva credit quota). Act II "overload storm" is still to do.

## Fonts

| Thing | Used for | License |
| --- | --- | --- |
| [Sora](https://fonts.google.com/specimen/Sora) and [Michroma](https://fonts.google.com/specimen/Michroma) (Google Fonts) | UI and display text | SIL OFL 1.1 |

## Rejected

- Poly Pizza "Power Pylon" (Google Data Arts Team), "Power Lines" and "Generator": CC-BY 3.0. They
  would be fine with attribution, but we kept everything CC0 for now.
- OpenGameArt pixel-art lightning packs: their pixel-art style doesn't match the neon line look.
