# ZERO PROJECT — UI Architecture & Cross-Engine Mapping

Recreation of the **ZERO PROJECT** main menu UI from [Bilibili BV1Gf1xzZE5r](https://www.bilibili.com/video/BV1Gf1xzZE5r/) (`reference/BV1Gf1xzZE5r.mp4`) implemented in both **Unity 6 (`6000.6.1f1` URP)** and **Cocos Creator `3.8.8`**.

## 1. Visual Language & Layout (`1920×1080` Reference)

- **Atmosphere**: Procedural multi-octave FBM silver-blue mist backdrop (`#91A1B0` → `#D6E0E8`), drifting light motes (*First Light Particles*), subtle mouse parallax, and warm crimson shift when `PURGE ARMED` is active.
- **Typography**:
  - Display / English Serif: `GeorgiaSerif.ttf` & `GeorgiaBold.ttf` (`ZERO`, `PROJECT`, `LOAD MEMORY`, `OPTIONS`, `CONTINUE`, `SYNC 100%`)
  - Simplified Chinese UI: `HeitiSCMedium.ttf` (subsetted to ASCII, punctuation, arrows/symbols, and GB2312 Level-1 common characters)
- **Color Tokens**:
  - Charcoal Header / Selected Bar: `#242933`
  - Primary Crimson Accent: `#C92935`
  - Frosted Card Fill: `#E8ECF2` (alpha ~`0.88`)
  - Cyan Sync Accent: `#7CE0EE`
  - Purge Armed Orange-Red: `#E63838` / `#F27A40`

## 2. Screen Flow & Interactions

1. **Intro Sequence**:
   - Pitch-black backdrop + centered rotating 3D octahedron crystal + seamless periodic radial volumetric light rays.
   - Diagonal chromatic energy slash wipe (`IntroOverlay`) revealing the mist backdrop while the crystal shrinks and glides to the left rail (`CONTINUE`), fading in the main menu.
2. **Main Menu**:
   - Top-left `v0.1.1-dev1` badge, `ZERO / PROJECT` title, crimson/grey divider with diamond node, left vertical hairline rail with 5 ticks.
   - 5 slanted parallelogram buttons: `NEW GAME`, `LOAD`, `SETTINGS`, `EXIT`, and `CONTINUE` (crimson gradient + clipped argyle diamond lattice + drop shadow).
   - Right-side gliding dark description banner connected by dashed crimson ticks.
3. **Load Memory**:
   - 3 save slots (`SLOT 01 向日葵花田`, `SLOT 02 测试庭院`, `SLOT 03 空槽位`) + `← RETURN`.
   - Two-tier navigation (`Slot` selection → `LOAD` / `DELETE` action focus with crimson `CornerBrackets`).
   - Focusing `DELETE` arms `PURGE ARMED` across both crystals, telemetry border, agitated waveform, mist tint, and warning SFX.
4. **Options**:
   - **General (`通用`)**: 4×10-segment perceptual volume bars (`10/10 100%`, `8/10 84%`, `9/10 89%`, `9/10 89%`), language toggle (`简体中文` / `English`), camera feedback, character outline, and `← RETURN`.
   - **Keybindings (`按键绑定`)**: Scrollable 11-row action table with live keyboard rebinding, gamepad stick/directional D-pad/button glyphs, `← RETURN`, and `◇ RESET`.
5. **Persistent Bottom HUD**:
   - Bottom-left: `First Light Particles` + 17-bar spectrum visualizer.
   - Bottom-right: Dynamic contextual keycap hints per screen & focus state.

## 3. Cross-Engine Implementation Map

| Feature | Unity (`unity/Assets/ZeroProject/`) | Cocos Creator 3.8.8 (`cocos/assets/`) |
| :--- | :--- | :--- |
| **Main Scene** | `Scenes/MainMenu.unity` | `scenes/MainMenu.scene` |
| **Root Coordinator** | `Scripts/Screens/ZeroProjectMenuApp.cs` | `scripts/ZeroProjectApp.ts` |
| **Mist Backdrop Shader** | `Shaders/MistBackground.shader` | `resources/shaders/MistBackground.effect` |
| **Intro Slash Shader** | `Shaders/IntroOverlay.shader` | `resources/shaders/IntroOverlay.effect` |
| **3D Crystal Visual** | Offscreen URP studio cameras + `CrystalFacet/Core/Wireframe.shader` + `RenderTexture` | `scripts/ui/Crystal3DCanvas.ts` (3D perspective-projected octahedron + depth-sorted facets + split orbital ring on `cc.Graphics`) |
| **Slanted Lattice Cards** | `Scripts/UI/SlantedPanel.cs` (`MaskableGraphic`) | `scripts/ui/SlantedPanel.ts` (`cc.Graphics` + filled-quad clipped argyle lattice) |
| **Waveform & Icons** | `WaveformGraphic.cs`, `CornerBracketsGraphic.cs`, `VectorIconGraphic.cs` | `WaveformView.ts`, `CornerBrackets.ts`, `VectorIcon.ts` |
| **Data & Audio** | `MenuDataModels.cs`, `MenuAudioManager.cs` | `scripts/data/MenuDataModels.ts`, `scripts/audio/MenuAudioManager.ts` |
