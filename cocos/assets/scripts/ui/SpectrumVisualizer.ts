import { _decorator, Color, Component, Graphics } from 'cc';
import { lerpColor, rgba } from './SlantedPanel';

const { ccclass } = _decorator;

const BASE_CURVE = [
    0.18, 0.22, 0.28, 0.42, 0.68, 0.54, 0.82, 0.95,
    0.78, 0.62, 0.46, 0.32, 0.25, 0.20, 0.18, 0.16, 0.16,
];

@ccclass('SpectrumVisualizer')
export class SpectrumVisualizer extends Component {
    public gainScale = 0.84;

    private readonly lowColor: Color = rgba(0.28, 0.35, 0.42, 0.85);
    private readonly midColor: Color = rgba(0.45, 0.65, 0.74, 0.92);
    private readonly peakCrimson: Color = rgba(0.82, 0.24, 0.29, 0.95);

    private readonly smoothed: number[] = [...BASE_CURVE];
    private elapsed = 0.35;
    private gfx: Graphics | null = null;

    protected update(dt: number): void {
        this.elapsed += dt;
        const gain = Math.max(0.18, this.gainScale);
        for (let i = 0; i < BASE_CURVE.length; i++) {
            const wave = 0.55 + 0.45 * Math.abs(Math.sin(this.elapsed * (2.2 + i * 0.27) + i * 0.7));
            const target = Math.min(1, BASE_CURVE[i] * wave * (0.55 + 0.55 * gain));
            this.smoothed[i] += (target - this.smoothed[i]) * Math.min(1, dt * 14);
        }
        this.redraw();
    }

    public applySnapshot(phaseOffset = 0.55): void {
        this.elapsed = phaseOffset;
        for (let i = 0; i < BASE_CURVE.length; i++) {
            this.smoothed[i] = Math.min(1, BASE_CURVE[i] * (0.72 + 0.28 * Math.sin(phaseOffset + i * 0.85)));
        }
        this.redraw();
    }

    public redraw(): void {
        if (!this.gfx) {
            this.gfx = this.getComponent(Graphics) || this.addComponent(Graphics);
        }
        const g = this.gfx;
        g.clear();

        const barW = 5;
        const step = 9;
        const startX = -72;

        for (let i = 0; i < this.smoothed.length; i++) {
            const norm = Math.max(0, Math.min(1, this.smoothed[i]));
            const h = 3 + (18 - 3) * norm;
            let col = this.lowColor;
            if (i >= 5 && i <= 9 && norm > 0.72) {
                col = lerpColor(this.midColor, this.peakCrimson, (norm - 0.72) / 0.28);
            } else if (norm > 0.45) {
                col = lerpColor(this.lowColor, this.midColor, (norm - 0.45) / 0.55);
            }
            g.fillColor = col;
            g.rect(startX + i * step - barW * 0.5, -h * 0.5, barW, h);
            g.fill();
        }
    }
}
