import { _decorator, Color, Component, Graphics, UITransform } from 'cc';
import { rgba } from './SlantedPanel';

const { ccclass } = _decorator;

export enum WaveMode {
    Sync = 0,
    NoSignal = 1,
    PurgeArmed = 2,
}

@ccclass('WaveformView')
export class WaveformView extends Component {
    public mode: WaveMode = WaveMode.Sync;
    public sampleCount = 96;
    public phase = 0.6;
    public animate = true;

    private readonly syncCyan: Color = rgba(0.49, 0.88, 0.93, 0.92);
    private readonly syncCrimson: Color = rgba(0.84, 0.22, 0.27, 0.95);
    private readonly noSignalCol: Color = rgba(0.65, 0.70, 0.75, 0.50);
    private readonly purgePrimary: Color = rgba(0.92, 0.22, 0.22, 0.96);
    private readonly purgeSecondary: Color = rgba(0.95, 0.48, 0.25, 0.88);

    private gfx: Graphics | null = null;

    public setModeAndPhase(newMode: WaveMode, newPhase?: number): void {
        this.mode = newMode;
        if (newPhase !== undefined) {
            this.phase = newPhase;
        }
        this.redraw();
    }

    protected update(dt: number): void {
        if (!this.animate) return;
        const speed = this.mode === WaveMode.PurgeArmed ? 4.2 : 1.8;
        this.phase += dt * speed;
        this.redraw();
    }

    public redraw(): void {
        if (!this.gfx) {
            this.gfx = this.getComponent(Graphics) || this.addComponent(Graphics);
        }
        const ut = this.getComponent(UITransform);
        if (!ut || ut.width <= 4 || ut.height <= 4) return;

        const g = this.gfx;
        g.clear();

        const w = ut.width;
        const h = ut.height;
        const xMin = -w * ut.anchorX;
        const xMax = xMin + w;
        const midY = (0.5 - ut.anchorY) * h;

        if (this.mode === WaveMode.NoSignal) {
            g.strokeColor = this.noSignalCol;
            g.lineWidth = 1.6;
            g.moveTo(xMin, midY);
            g.lineTo(xMax, midY);
            g.stroke();
            return;
        }

        const isPurge = this.mode === WaveMode.PurgeArmed;
        const ampMax = h * (isPurge ? 0.44 : 0.40);
        const freqA = isPurge ? 18.5 : 15.0;
        const freqB = isPurge ? 14.2 : 12.0;

        this.drawWave(g, xMin, w, midY, ampMax, freqA, this.phase, isPurge ? 3.4 : 3.0, isPurge ? this.purgePrimary : this.syncCrimson, false, isPurge);
        this.drawWave(g, xMin, w, midY, ampMax * 0.78, freqB, -this.phase * 0.85 + 1.4, isPurge ? 2.8 : 2.5, isPurge ? this.purgeSecondary : this.syncCyan, true, isPurge);
    }

    private drawWave(
        g: Graphics,
        xMin: number,
        width: number,
        midY: number,
        maxAmp: number,
        freq: number,
        ph: number,
        lineWidth: number,
        col: Color,
        secondary: boolean,
        isPurge: boolean
    ): void {
        const count = Math.max(24, this.sampleCount);
        g.strokeColor = col;
        g.lineWidth = lineWidth;

        for (let i = 0; i <= count; i++) {
            const u = i / count;
            const x = xMin + width * u;
            const env = Math.pow(Math.sin(u * Math.PI), 1.4);
            let carrier = Math.sin(u * freq + ph);
            const mod = secondary
                ? 0.65 + 0.35 * Math.cos(u * 6.0 - ph * 0.5)
                : 0.70 + 0.30 * Math.sin(u * 4.5 + ph * 0.4);
            if (isPurge) {
                carrier += 0.25 * Math.sin(u * 29.0 + ph * 2.1);
            }
            const y = midY + carrier * mod * env * maxAmp;
            if (i === 0) g.moveTo(x, y);
            else g.lineTo(x, y);
        }
        g.stroke();
    }
}
