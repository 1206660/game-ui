import { _decorator, Color, Component, Graphics, UITransform } from 'cc';
import { rgba } from './SlantedPanel';

const { ccclass } = _decorator;

export enum VectorIconType {
    DiamondFilled = 0,
    DiamondHollow = 1,
    PointerArrow = 2,
    TriangleRight = 3,
    ArrowLeft = 4,
    ArrowRight = 5,
    ArrowUp = 6,
    ArrowDown = 7,
    EnterGlyph = 8,
    MusicNote = 9,
    ScreenDot = 10,
    SquareHollow = 11,
    DashedLine = 12,
    VerticalRailWithTicks = 13,
    GamepadStick = 14,
    GamepadDPad = 15,
}

@ccclass('VectorIcon')
export class VectorIcon extends Component {
    public iconType: VectorIconType = VectorIconType.DiamondFilled;
    public iconColor: Color = rgba(1, 1, 1, 1);
    public secondaryColor: Color = rgba(0.79, 0.16, 0.21, 1);
    public strokeWidth = 2.0;
    public tickCount = 5;
    public dpadHighlightDir = 0;

    private gfx: Graphics | null = null;

    public redraw(): void {
        if (!this.gfx) {
            this.gfx = this.getComponent(Graphics) || this.addComponent(Graphics);
        }
        const ut = this.getComponent(UITransform);
        if (!ut || ut.width <= 1 || ut.height <= 1) return;

        const g = this.gfx;
        g.clear();

        const w = ut.width;
        const h = ut.height;
        const xMin = -w * ut.anchorX;
        const xMax = xMin + w;
        const yMin = -h * ut.anchorY;
        const yMax = yMin + h;
        const cx = (xMin + xMax) * 0.5;
        const cy = (yMin + yMax) * 0.5;
        const rx = w * 0.5;
        const ry = h * 0.5;

        const c = this.iconColor;
        const sec = this.secondaryColor;

        switch (this.iconType) {
            case VectorIconType.DiamondFilled:
                this.fillDiamond(g, cx, cy, rx, ry, c);
                break;

            case VectorIconType.DiamondHollow:
                g.strokeColor = c;
                g.lineWidth = this.strokeWidth;
                g.moveTo(cx, cy + ry);
                g.lineTo(cx + rx, cy);
                g.lineTo(cx, cy - ry);
                g.lineTo(cx - rx, cy);
                g.close();
                g.stroke();
                break;

            case VectorIconType.SquareHollow:
                g.strokeColor = c;
                g.lineWidth = this.strokeWidth;
                g.rect(xMin + this.strokeWidth * 0.5, yMin + this.strokeWidth * 0.5, w - this.strokeWidth, h - this.strokeWidth);
                g.stroke();
                break;

            case VectorIconType.TriangleRight: {
                const s = Math.min(rx, ry) * 0.85;
                g.fillColor = c;
                g.moveTo(cx - s * 0.55, cy - s * 0.7);
                g.lineTo(cx - s * 0.55, cy + s * 0.7);
                g.lineTo(cx + s * 0.75, cy);
                g.close();
                g.fill();
                break;
            }

            case VectorIconType.PointerArrow: {
                const d = Math.min(ry * 0.55, 4.5);
                const tailX = xMin + d + 1;
                const tipX = xMax - 1;
                this.fillDiamond(g, tailX, cy, d, d, c);
                g.strokeColor = c;
                g.lineWidth = Math.max(1.8, this.strokeWidth);
                g.moveTo(tailX, cy);
                g.lineTo(tipX - 7, cy);
                g.stroke();
                g.fillColor = c;
                g.moveTo(tipX - 9, cy - 5);
                g.lineTo(tipX - 9, cy + 5);
                g.lineTo(tipX, cy);
                g.close();
                g.fill();
                break;
            }

            case VectorIconType.ArrowLeft:
                this.drawArrow(g, cx, cy, Math.min(rx, ry), -1, 0, c);
                break;
            case VectorIconType.ArrowRight:
                this.drawArrow(g, cx, cy, Math.min(rx, ry), 1, 0, c);
                break;
            case VectorIconType.ArrowUp:
                this.drawArrow(g, cx, cy, Math.min(rx, ry), 0, 1, c);
                break;
            case VectorIconType.ArrowDown:
                this.drawArrow(g, cx, cy, Math.min(rx, ry), 0, -1, c);
                break;

            case VectorIconType.EnterGlyph: {
                const s = Math.min(rx, ry) * 0.75;
                g.strokeColor = c;
                g.lineWidth = this.strokeWidth;
                g.moveTo(cx + s * 0.7, cy + s * 0.55);
                g.lineTo(cx + s * 0.7, cy - s * 0.25);
                g.lineTo(cx - s * 0.4, cy - s * 0.25);
                g.stroke();
                g.fillColor = c;
                g.moveTo(cx - s * 0.35, cy - s * 0.7);
                g.lineTo(cx - s * 0.35, cy + s * 0.2);
                g.lineTo(cx - s * 0.9, cy - s * 0.25);
                g.close();
                g.fill();
                break;
            }

            case VectorIconType.MusicNote: {
                const s = Math.min(rx, ry) * 0.85;
                const hx = cx - s * 0.35;
                const hy = cy - s * 0.45;
                this.fillDiamond(g, hx, hy, s * 0.36, s * 0.28, c);
                g.strokeColor = c;
                g.lineWidth = this.strokeWidth;
                const sx = hx + s * 0.28;
                const syTop = cy + s * 0.72;
                g.moveTo(sx, hy);
                g.lineTo(sx, syTop);
                g.lineTo(sx + s * 0.52, syTop - s * 0.28);
                g.stroke();
                break;
            }

            case VectorIconType.ScreenDot: {
                const bw = rx * 1.56;
                const bh = ry * 1.24;
                g.strokeColor = c;
                g.lineWidth = Math.max(1.5, this.strokeWidth);
                g.rect(cx - bw * 0.5, cy - bh * 0.5, bw, bh);
                g.stroke();
                const ds = Math.min(rx, ry) * 0.26;
                this.fillDiamond(g, cx, cy, ds, ds, sec);
                break;
            }

            case VectorIconType.DashedLine: {
                g.strokeColor = c;
                g.lineWidth = this.strokeWidth;
                let x = xMin;
                while (x < xMax) {
                    const xEnd = Math.min(xMax, x + 8);
                    g.moveTo(x, cy);
                    g.lineTo(xEnd, cy);
                    x += 14;
                }
                g.stroke();
                break;
            }

            case VectorIconType.VerticalRailWithTicks: {
                g.strokeColor = c;
                g.lineWidth = 1.4;
                g.moveTo(cx, yMin);
                g.lineTo(cx, yMax);
                const ticks = Math.max(2, this.tickCount);
                const tickHalf = Math.min(rx * 0.8, 6);
                for (let i = 0; i < ticks; i++) {
                    const t = ticks === 1 ? 0.5 : i / (ticks - 1);
                    const y = (yMax - 4) + ((yMin + 4) - (yMax - 4)) * t;
                    g.moveTo(cx - tickHalf, y);
                    g.lineTo(cx + tickHalf, y);
                }
                g.stroke();
                break;
            }

            case VectorIconType.GamepadStick: {
                const rad = Math.min(rx, ry) * 0.72;
                g.strokeColor = c;
                g.lineWidth = this.strokeWidth;
                g.circle(cx, cy, rad);
                g.stroke();
                g.fillColor = c;
                g.circle(cx, cy, rad * 0.42);
                g.fill();
                let tx = cx;
                let ty = cy;
                if (this.dpadHighlightDir === 0) tx -= rad * 0.95;
                else if (this.dpadHighlightDir === 1) tx += rad * 0.95;
                else if (this.dpadHighlightDir === 2) ty += rad * 0.95;
                else ty -= rad * 0.95;
                this.fillDiamond(g, tx, ty, rad * 0.26, rad * 0.26, c);
                break;
            }

            case VectorIconType.GamepadDPad: {
                const s = Math.min(rx, ry) * 0.85;
                const arm = s * 0.34;
                g.fillColor = c;
                g.rect(cx - arm, cy - arm, arm * 2, arm * 2);
                g.fill();

                const dirs: Array<[number, number, number, number, number]> = [
                    [0, cx - s, cy - arm, s - arm, arm * 2],
                    [1, cx + arm, cy - arm, s - arm, arm * 2],
                    [2, cx - arm, cy + arm, arm * 2, s - arm],
                    [3, cx - arm, cy - s, arm * 2, s - arm],
                ];
                for (const [id, rx0, ry0, rw, rh] of dirs) {
                    g.fillColor = this.dpadHighlightDir === id ? sec : c;
                    g.rect(rx0, ry0, rw, rh);
                    g.fill();
                }
                break;
            }
        }
    }

    private drawArrow(g: Graphics, cx: number, cy: number, s: number, dx: number, dy: number, c: Color): void {
        const px = -dy;
        const py = dx;
        const sx = cx - dx * s * 0.65;
        const sy = cy - dy * s * 0.65;
        const tipX = cx + dx * s * 0.72;
        const tipY = cy + dy * s * 0.72;
        const baseX = tipX - dx * s * 0.55;
        const baseY = tipY - dy * s * 0.55;

        g.strokeColor = c;
        g.lineWidth = this.strokeWidth;
        g.moveTo(sx, sy);
        g.lineTo(tipX - dx * s * 0.15, tipY - dy * s * 0.15);
        g.moveTo(baseX + px * s * 0.48, baseY + py * s * 0.48);
        g.lineTo(tipX, tipY);
        g.lineTo(baseX - px * s * 0.48, baseY - py * s * 0.48);
        g.stroke();
    }

    private fillDiamond(g: Graphics, cx: number, cy: number, rx: number, ry: number, c: Color): void {
        g.fillColor = c;
        g.moveTo(cx, cy + ry);
        g.lineTo(cx + rx, cy);
        g.lineTo(cx, cy - ry);
        g.lineTo(cx - rx, cy);
        g.close();
        g.fill();
    }
}
