# ZERO PROJECT — Unity 6 Main Menu UI

A playable Unity 6 (`6000.6.1f1`, URP 17.6.0) recreation of the **ZERO PROJECT** main menu UI from [Bilibili BV1Gf1xzZE5r](https://www.bilibili.com/video/BV1Gf1xzZE5r/), including the reference video at `Reference/BV1Gf1xzZE5r.mp4`.

## Features

- **Intro Transition**: Volumetric radial rays around a centered 3D octahedron crystal, diagonal crystalline slash wipe (`IntroOverlay.shader`), and smooth crystal glide to the menu rail.
- **Dynamic Mist Backdrop**: Procedural multi-octave FBM cloud layer (`MistBackground.shader`) with floating motes, mouse parallax, and `PURGE ARMED` warm atmospheric shift.
- **3D Crystal Studios (URP HLSL)**: Faceted glass shell (`CrystalFacet.shader`), glowing core (`CrystalCore.shader`), 3D edge wireframe (`CrystalWireframe.shader`), orbital ring, and satellites rendered via off-screen RenderTextures.
- **Vector uGUI Components**:
  - `SlantedPanel`: Parallelogram cards with gradients, offset shadows, borders, and clipped argyle diamond lattice.
  - `WaveformGraphic`: Live dual-wave resonance oscilloscope (`SYNC 100%`, `NO SIGNAL`, `PURGE ARMED`).
  - `CornerBracketsGraphic`, `VectorIconGraphic`, and 17-bar `SpectrumVisualizer`.
- **Interactive Screens**:
  - **Main Menu**: `NEW GAME`, `LOAD`, `SETTINGS`, `EXIT`, `CONTINUE` with synced right-side description banner.
  - **Load Memory**: 3 save slots (`向日葵花田`, `测试庭院`, `空槽位`), two-tier slot/action focus, live `PURGE ARMED` state on `DELETE`, and slot deletion.
  - **Options**: **General** tab (4×10-segment perceptual volume bars, language toggle `简体中文`/`English`, camera feedback, character outline) & **Keybindings** tab (11 scrollable bindings, live keyboard rebinding, gamepad glyphs, reset defaults).

## Opening & Running

1. Clone the repository (uses standard Git — `HeitiSCMedium.ttf` is subsetted to GB2312 Level-1 + UI symbols so the whole repo stays lightweight without requiring Git LFS):
   ```bash
   git clone https://github.com/1206660/game-ui.git
   ```
2. Open the folder in **Unity `6000.6.1f1`**.
3. Open `Assets/ZeroProject/Scenes/MainMenu.unity` (recommended Game view aspect: `1920x1080` / `16:9`) and press **Play**.
4. Optional: Rebuild the scene programmatically via `ZeroProject -> Build Main Menu Scene`.

## Controls

- `W/S` or `↑/↓` / Mouse Hover: Navigate items
- `Enter` / `Space` / Click: Confirm / Rebind key
- `A/D` or `←/→`: Switch Load/Delete actions or adjust settings
- `Q` / `Tab`: Switch Options tabs (`General` / `Keybindings`)
- `Esc`: Return / Cancel
