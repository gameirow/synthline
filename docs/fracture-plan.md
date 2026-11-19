# ⚡ Fracture: research and plan

Level 2 of Synthline. Energy builds until the 2D world cracks, a white flash goes off, and the
game becomes 3D. The track then turns diagonally and finally runs *into* the screen. It is
still a one-button game, and the music still drives every change.

Status: plan only (19 Nov 2026). No code yet.

---

## 1. Where the game is today (what we build on)

- `index.html` is the whole game (~390 lines): Canvas 2D rendering, music synthesized in WebAudio,
  and three painted backdrops (`assets/bg-*.jpg`, made in Canva).
- **1 world unit = one 16th note.** `SECS` gives each section a tempo, and `Tof(x)` / `Xof(t)`
  convert between track position and song time. Because of this, **anything placed at an x is
  already in sync with the music.** We don't need a separate timestamp system for the
  transition: an event at `x = 512` *is* the downbeat of bar 33.
- The sim (`sub()`, between the `//<sim>` markers) is deterministic at 240 Hz and works in
  `(x, y)` only: progress along the track and height above the floor.
- Most of the FX we need already exist in some form. `flash`, `shake`, `glitch`, `burst`, `rings`,
  `riser()`, the snare roll into a section and the crash + sub drop on its downbeat are all in
  `note()`.

## 2. The core idea: the track is a path, and the sim never knows about 3D

The sim keeps working in `(x, y)`. Each level gives a **path function**:

```
path(x) -> { pos: Vec3, tangent: Vec3, up: Vec3 }
orb world position = path(x).pos + path(x).up * y
```

- Level 1's path is a straight line along +X, so its rendering stays exactly as it is.
- Fracture's path is straight and flat in the 2D acts. After the flash it bends diagonally
  into depth, and in the last act it points straight away from the camera.
- Collisions, judging, checkpoints and scoring stay unchanged, because they all run in `(x, y)`.
- The same abstraction gives us **Quake** (the path turns downward) and **Tornado** (the path
  zig-zags upward) almost for free later. That covers the "direction/gravity system" item
  under "Tech to figure out".

## 3. Rendering approach (recommended: hybrid)

| Option | What it is | Verdict |
| --- | --- | --- |
| **A. Hybrid** | The 2D acts keep the current Canvas 2D renderer. At the flash, the 2D frame is captured as a texture, **shattered into 3D shards** in Three.js, and the WebGL scene takes over. | ✅ **Recommended.** Level 1 stays untouched, the white flash hides the renderer swap, and the shatter is the most dramatic reveal. |
| B. Full Three.js | Rewrite the whole renderer in Three.js. The 2D acts use a side camera that looks flat, then the camera moves into 3D. | Best continuity, but it means rewriting everything that works today. Worth it only if many future levels go 3D. |
| C. Fake 2.5D | Stay in Canvas 2D and fake depth with scaling and parallax. | Cheapest, but "the game becomes 3D" wouldn't feel real. Fails the "out of the box" pillar. |

**Making the 2D→3D camera move feel seamless.** Three.js can't smoothly animate between an
orthographic and a perspective camera. The usual workarounds are a custom projection matrix
that blends between the two, or starting a perspective camera at a **very narrow FOV from far
away**, which looks flat, then dolly-zooming to a wide FOV. We use the narrow-FOV dolly zoom
(the "Jaws/Vertigo" effect): it is one camera, there's no switch, and the flash covers any
leftover seam.

**The shatter.** On the flash downbeat we copy the 2D canvas into a `THREE.CanvasTexture`. A
full-screen grid of Voronoi shards samples that texture, so at first it looks identical to the
2D frame. The shards then crack along the lightning lines and fly *toward and past the camera*
while the 3D track fades in behind them. We write our own Voronoi shard mesh (a few dozen
cells, no physics). Libraries like three-pinata are built for fracturing 3D meshes, not
overlays, so they're overkill here.

## 4. Level structure and beat map

Grid: 16 units = 1 bar. The tempo crossfades between sections exactly like Level 1 (`XW`).

| Act | x range | Bars | BPM | View | What happens |
| --- | --- | --- | --- | --- | --- |
| **I · CHARGE** | 0–256 | 1–16 | 140 | 2D | A night power grid under a storm. Arcs jump between pylons on the snares. The first hairline cracks appear on the floor line. Jumps teach the "zap gate" (a gate that is live on beats 2 and 4 only). |
| **II · OVERLOAD** | 256–512 | 17–32 | 140→160 | 2D | Every crash adds a crack across the screen (procedural, branching). Shake and glitch grow, and the orb glows. Bars 31–32: riser and snare roll. The last beat is a **silence zone**: the music cuts out before the flash. |
| **FLASH** | 512 | 33 ↓ | | | White flashbang (see the audio section). The 2D frame **shatters** and the camera dolly-zooms from flat to 3D. |
| **III · FRACTURE** | 512–768 | 33–48 | 170 | 3D, diagonal | Halftime drop. The track runs diagonally into depth, with a 3/4 camera behind and above. Shard debris floats around and pulses on the kick. |
| **IV · DEPTH** | 768–1024 | 49–64 | 170 | 3D, into the screen | Camera directly behind the orb, track running into the screen. Obstacles come at you. Hardest section. |
| **V · 4TH WALL** | 1024–1088 | 65–68 | 170 | 3D | The track loops back toward the camera. The orb flies **out of the screen**, the screen cracks from *your* side, and the end card appears. |

About 1:50 in total, versus about 1:10 for Level 1. Checkpoints at roughly 0, 128, 256, 400,
512 (right after the flash), 640, 768, 896 and 1024. **Respawning inside the 3D acts skips the
shatter**: the game starts straight in 3D with a short white fade.

### New obstacles (one button only)

- **Zap gate** (2D and 3D): two posts with an arc between them that is only live on certain
  beats. You either jump it or run through it on an off-beat. It rewards listening.
- **Fault line** (2D): a crack that opens into a pit on the downbeat. A cousin of the `v` pit.
- **Rising shard** (3D): a slab that rises from the track on the beat. Its timing reads from
  the music, not just from what you see.
- **Depth gap** (3D): a pit seen in perspective. Judging it is the new skill in the 3D acts.

### Keeping 3D readable (the hard part)

Judging jumps in depth is much harder than side-on. To keep it fair:

- A **beat line** across the track on every beat. Obstacles always sit on lines, so you count
  lines instead of judging distance.
- A blob shadow under the orb and under hanging obstacles.
- Obstacles light up when they are one beat away.
- The camera only changes framing **on bar lines**, never during a jump pattern.
- Act III is easier than Act II, so the player gets a grace period to adjust. Then Act IV gets hard.

## 5. Music and sound design (all synthesized, no audio files)

This is a new band for `note()`, built from the same `osc` / `noise` / `riser` helpers.

- **Charge (140):** dark electro. Muted four-on-the-floor kick, a sub bass pulse, and crackle
  noise (short high-passed noise bursts at random 16ths) that sounds like live wires. A square-wave
  arp in a minor key.
- **Overload (140→160):** a detuned saw bass whose filter opens bar by bar, and claps getting
  denser. **Each crack on screen comes from a crash in the music**, so the visuals obey the audio.
- **Flash:** one silent beat, then:
  1. a white-noise blast (a short burst, very loud and bright);
  2. **ringing:** a sine at about 3.5 kHz, quiet and decaying over 2 bars;
  3. the whole music bus goes through a low-pass that **drops to about 300 Hz** (muffled, like being
     stunned) and opens again over 2 bars into the drop. This is one `BiquadFilter` on `run.bus`.
- **Fracture/Depth (170):** a halftime drum & bass feel. Kick on 1, snare on 3, a Reese bass
  (two detuned saws through a low-pass) and a bright lead that only comes in with combo layers
  (the existing `drums` / `bass` / `lead` layer system).
- **SFX:** zap (FM square with a pitch drop), crack (high-pass noise and a click), thunder
  (low-passed noise with a slow decay), and glass (several high sine partials with random detune).

## 6. FX building blocks

| FX | How |
| --- | --- |
| Lightning arcs | Midpoint displacement: recursively split a line and push the midpoints sideways, branching sometimes. Drawn with the existing `glowLine()` (2D) or as a `Line` with an additive material (3D). A new shape every frame for flicker. |
| Cracks | The same algorithm, but **persistent**: each crack grows over ~150 ms from where it hits and stays. Each one is stored as a polyline. Later, the shatter uses these lines as shard borders. |
| Shatter | Voronoi cells (seeds clustered along the cracks), a CanvasTexture of the last 2D frame, then each shard gets a velocity toward the camera and a spin. ~40–80 shards. |
| Flash | The existing `flash`, tinted pure white and held for one beat with a bigger amount, plus a bloom spike in 3D. |
| Bloom (3D) | Three.js `EffectComposer` + `UnrealBloomPass` + `OutputPass`, at half resolution on phones. |
| Shake / glitch | Already exist; in 3D they shake the camera. |

## 7. Code plan (in order)

1. **Split `index.html` into ES modules** with no build step (works on static hosting):
   `js/sim.js`, `js/audio.js`, `js/render2d.js`, `js/levels/l1-field.js`,
   `js/levels/l2-fracture.js`, `js/render3d.js`, `js/main.js`. Level 1 must look and play
   exactly the same afterwards. This is the first commit.
2. **Make the level data swappable**: `SECS`, layout, palette, backdrops, `END`, `CPS` and the
   band's `note()` function move into a level object. Add a level select to the menu.
3. **Event timeline per level**: `EV = [{x:496, t:'riser'}, {x:511, t:'silence'}, {x:512, t:'flash'}, …]`,
   read by both the audio scheduler and the renderer. It stays in sync for free through `Tof(x)`.
4. **Fracture 2D acts**: the backdrop, the new band, arcs, growing cracks, the zap gate and the
   fault line. This is already playable as a 2D level.
5. **`path(x)` and the 3D renderer**: Three.js scene, track ribbon with beat lines, instanced
   obstacles, orb + trail, bloom. Test it on its own first (a debug key jumps to x = 512).
6. **The transition**: capture the frame, shatter, dolly zoom, the flashbang audio, and the
   checkpoint respawn that skips the shatter.
7. **Acts III–V**: obstacle layout, camera keys per bar, the 4th-wall ending.
8. **Tuning and performance**: an autoplay bot on the sim (it already has `//<sim>` markers) that
   checks every pattern can be cleared, then a phone performance pass (pixel ratio cap 1.5,
   half-res bloom, no shadow maps).

## 8. Assets

| Asset | Source | License | Notes |
| --- | --- | --- | --- |
| **Three.js 0.187.0** | `cdn.jsdelivr.net/npm/three@0.187.0` through an import map (core + `examples/jsm/postprocessing`) | MIT | Pinned version; released 30 Oct 2026. Only loaded for Fracture. |
| Backdrop for Acts I–II | One painting made in **Canva**, like Level 1: a night power grid with pylons under a storm and a dark sky, so the neon reads | Ours | `assets/bg-grid.jpg`. Cracks and arcs are drawn by code on top, not painted. |
| 3D world | **Procedural**: ribbon track, extruded bars, instanced shards, line arcs | Ours | Keeps the oscilloscope/neon look and needs no model downloads. |
| Optional hero props | Low-poly pylon or tesla coil from Kenney / Poly Pizza (CC0), or made in Blender and exported to glTF | CC0 / ours | Only if the procedural shapes look too bare. |
| Music and SFX | **Synthesized** in WebAudio (section 5) | Ours | No audio files, same as Level 1. |
| Font | Sora (already used) | OFL | No change. |

## 9. Open decisions

1. **Hybrid (A) vs full Three.js rewrite (B)?** The recommendation is A.
2. **Ending:** stay 3D and break the 4th wall (as planned), or snap back to 2D at the very end?
3. **Backdrop:** a Canva painting like Level 1, or pure dark/neon with no painting? Electricity
   reads best on dark.
4. **Fracture as Level 2:** unlocked by finishing Level 1, or open from the start?

## Research sources

- [14islands: using the "Jaws" effect to move between 2D and 3D](https://v3.14islands.com/blog/using-the-jaws-effect-to-transition-between-2d-and-3d)
- [three.js forum: switching between perspective and orthographic](https://discourse.threejs.org/t/switch-between-orthographic-and-perspective-camera/6502)
- [Reverse-perspective camera (blending projections with one parameter)](https://github.com/bntre/reverse-perspective-threejs)
- [html-in-canvas-cracks: shattering a CanvasTexture into 3D shards](https://html-in-canvas-cracks.pages.dev/)
- [three-pinata: Voronoi fracture for three.js meshes](https://cdn.jsdelivr.net/npm/@dgreenheck/three-pinata@2.0.1/README.md)
- [Godot shader: screen breaking into glass shards](https://godotshaders.com/shader/breakable-glass/)
