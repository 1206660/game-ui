# ZERO PROJECT — Game UI (Unity 6 & Cocos Creator 3.8.8)

Dual-engine recreation of the **ZERO PROJECT** main menu UI from [Bilibili BV1Gf1xzZE5r](https://www.bilibili.com/video/BV1Gf1xzZE5r/), organized into three parallel directories:

```text
game-ui/
├── unity/    # Unity 6 (6000.6.1f1, URP 17.6.0) project
├── cocos/    # Cocos Creator 3.8.8 TypeScript + GLSL project
└── docs/     # Reference video (BV1Gf1xzZE5r.mp4) & architecture docs
```

## Quick Start

### Unity (`unity/`)
1. Clone with standard Git (no Git LFS required):
   ```bash
   git clone https://github.com/1206660/game-ui.git
   ```
2. Open `unity/` in **Unity `6000.6.1f1`**.
3. Open `unity/Assets/ZeroProject/Scenes/MainMenu.unity` (recommended Game view: `1920×1080` / `16:9`) and press **Play**.

### Cocos Creator (`cocos/`)
1. Open `cocos/` in **Cocos Creator `3.8.8`**.
2. Open `cocos/assets/scenes/MainMenu.scene` and click **Preview** (or build `web-desktop` via CLI).

## Documentation & Reference
- Architecture & cross-engine mapping: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- Reference video: [`docs/reference/BV1Gf1xzZE5r.mp4`](docs/reference/BV1Gf1xzZE5r.mp4)

## Controls
- `W/S` or `↑/↓` / Mouse Hover: Navigate items
- `Enter` / `Space` / Click: Confirm / Rebind key
- `A/D` or `←/→`: Switch Load/Delete actions or adjust settings
- `Q` / `Tab`: Switch Options tabs (`General` / `Keybindings`)
- `Esc`: Return / Cancel
