import { _decorator, Color, Component, Graphics, UITransform, Vec2 } from 'cc';

const { ccclass } = _decorator;

export function rgba(r01: number, g01: number, b01: number, a01 = 1): Color {
    return new Color(
        Math.round(Math.max(0, Math.min(1, r01)) * 255),
        Math.round(Math.max(0, Math.min(1, g01)) * 255),
        Math.round(Math.max(0, Math.min(1, b01)) * 255),
        Math.round(Math.max(0, Math.min(1, a01)) * 255)
    );
}

export function lerpColor(a: Color, b: Color, t: number): Color {
    const k = Math.max(0, Math.min(1, t));
    return new Color(
        Math.round(a.r + (b.r - a.r) * k),
        Math.round(a.g + (b.g - a.g) * k),
        Math.round(a.b + (b.b - a.b) * k),
        Math.round(a.a + (b.a - a.a) * k)
    );
}

@ccclass('SlantedPanel')
export class SlantedPanel extends Component {
    public slantPixels = 16;

    public fillColor: Color = rgba(0.91, 0.93, 0.95, 0.88);
    public useGradient = false;
    public gradientRightColor: Color = rgba(0.75, 0.20, 0.25, 0.95);

    public shadowEnabled = false;
    public shadowColor: Color = rgba(0.10, 0.12, 0.15, 0.85);
    public shadowOffset: Vec2 = new Vec2(5, -5);

    public borderEnabled = true;
    public borderColor: Color = rgba(0.65, 0.69, 0.74, 0.65);
    public borderWidth = 1.6;

    public latticeEnabled = false;
    public latticeColor: Color = rgba(1, 1, 1, 0.14);
    public latticeSpacing = 22;
    public latticeThickness = 1.1;

    public glitchAmount = 0;

    private gfx: Graphics | null = null;

    private ensureGfx(): Graphics {
        if (!this.gfx) {
            this.gfx = this.getComponent(Graphics) || this.addComponent(Graphics);
        }
        return this.gfx;
    }

    public redraw(): void {
        const g = this.ensureGfx();
        const ut = this.getComponent(UITransform);
        if (!ut || ut.width <= 1 || ut.height <= 1) return;

        g.clear();
        const w = ut.width;
        const h = ut.height;
        const xMin = -w * ut.anchorX;
        const xMax = xMin + w;
        const yMin = -h * ut.anchorY;
        const yMax = yMin + h;

        const slant = Math.max(-w * 0.45, Math.min(w * 0.45, this.slantPixels));
        const halfSlant = slant * 0.5;

        const bl = new Vec2(xMin - halfSlant, yMin);
        const br = new Vec2(xMax - halfSlant, yMin);
        const tr = new Vec2(xMax + halfSlant, yMax);
        const tl = new Vec2(xMin + halfSlant, yMax);

        // 1. Drop shadow
        if (this.shadowEnabled && this.shadowColor.a > 1) {
            g.fillColor = this.shadowColor;
            g.moveTo(bl.x + this.shadowOffset.x, bl.y + this.shadowOffset.y);
            g.lineTo(tl.x + this.shadowOffset.x, tl.y + this.shadowOffset.y);
            g.lineTo(tr.x + this.shadowOffset.x, tr.y + this.shadowOffset.y);
            g.lineTo(br.x + this.shadowOffset.x, br.y + this.shadowOffset.y);
            g.close();
            g.fill();
        }

        // 2. Main fill (horizontal multi-band gradient or solid)
        if (this.fillColor.a > 1 || (this.useGradient && this.gradientRightColor.a > 1)) {
            if (!this.useGradient) {
                g.fillColor = this.fillColor;
                g.moveTo(bl.x, bl.y);
                g.lineTo(tl.x, tl.y);
                g.lineTo(tr.x, tr.y);
                g.lineTo(br.x, br.y);
                g.close();
                g.fill();
            } else {
                const bands = 16;
                for (let i = 0; i < bands; i++) {
                    const u0 = i / bands;
                    const u1 = (i + 1) / bands;
                    const col = lerpColor(this.fillColor, this.gradientRightColor, (u0 + u1) * 0.5);
                    const b0x = bl.x + (br.x - bl.x) * u0;
                    const b1x = bl.x + (br.x - bl.x) * u1 + (i < bands - 1 ? 0.6 : 0);
                    const t0x = tl.x + (tr.x - tl.x) * u0;
                    const t1x = tl.x + (tr.x - tl.x) * u1 + (i < bands - 1 ? 0.6 : 0);
                    g.fillColor = col;
                    g.moveTo(b0x, yMin);
                    g.lineTo(t0x, yMax);
                    g.lineTo(t1x, yMax);
                    g.lineTo(b1x, yMin);
                    g.close();
                    g.fill();
                }
            }
        }

        // 3. Clipped diamond lattice overlay
        if (this.latticeEnabled && this.latticeColor.a > 1 && this.latticeSpacing > 4) {
            const poly = [bl, tl, tr, br];
            const minX = Math.min(bl.x, tl.x) - 4;
            const maxX = Math.max(br.x, tr.x) + 4;
            const minY = yMin - 4;
            const maxY = yMax + 4;
            const step = Math.max(8, this.latticeSpacing);

            g.fillColor = this.latticeColor;

            const cMin1 = minY - maxX;
            const cMax1 = maxY - minX;
            for (let c = Math.floor(cMin1 / step) * step; c <= cMax1; c += step) {
                const a = new Vec2(minX - 10, minX - 10 + c);
                const b = new Vec2(maxX + 10, maxX + 10 + c);
                if (this.clipSegment(a, b, poly)) {
                    this.fillLineQuad(g, a.x, a.y, b.x, b.y, this.latticeThickness);
                }
            }

            const cMin2 = minY + minX;
            const cMax2 = maxY + maxX;
            for (let c = Math.floor(cMin2 / step) * step; c <= cMax2; c += step) {
                const a = new Vec2(minX - 10, c - (minX - 10));
                const b = new Vec2(maxX + 10, c - (maxX + 10));
                if (this.clipSegment(a, b, poly)) {
                    this.fillLineQuad(g, a.x, a.y, b.x, b.y, this.latticeThickness);
                }
            }
            g.fill();
        }

        // 4. Glitch sweep bars
        if (this.glitchAmount > 0.01) {
            const bandH = Math.max(2, h * 0.11);
            const yMid1 = yMin + h * 0.35;
            const yMid2 = yMin + h * 0.72;
            g.fillColor = rgba(1, 1, 1, 0.35 * this.glitchAmount);
            this.drawSlantedSlice(g, xMin, xMax, yMin, yMax, halfSlant, yMid1 - bandH * 0.5, yMid1 + bandH * 0.5);
            this.drawSlantedSlice(g, xMin, xMax, yMin, yMax, halfSlant, yMid2 - bandH * 0.3, yMid2 + bandH * 0.3);
        }

        // 5. Crisp border stroke via filled quads
        if (this.borderEnabled && this.borderWidth > 0.1 && this.borderColor.a > 1) {
            g.fillColor = this.borderColor;
            this.fillLineQuad(g, bl.x, bl.y, tl.x, tl.y, this.borderWidth);
            this.fillLineQuad(g, tl.x, tl.y, tr.x, tr.y, this.borderWidth);
            this.fillLineQuad(g, tr.x, tr.y, br.x, br.y, this.borderWidth);
            this.fillLineQuad(g, br.x, br.y, bl.x, bl.y, this.borderWidth);
            g.fill();
        }
    }

    private fillLineQuad(g: Graphics, ax: number, ay: number, bx: number, by: number, width: number): void {
        const dx = bx - ax;
        const dy = by - ay;
        const len = Math.hypot(dx, dy);
        if (len < 0.01) return;
        const nx = (-dy / len) * (width * 0.5);
        const ny = (dx / len) * (width * 0.5);
        g.moveTo(ax - nx, ay - ny);
        g.lineTo(ax + nx, ay + ny);
        g.lineTo(bx + nx, by + ny);
        g.lineTo(bx - nx, by - ny);
        g.close();
    }

    private drawSlantedSlice(
        g: Graphics,
        xMin: number,
        xMax: number,
        yMin: number,
        yMax: number,
        halfSlant: number,
        y0: number,
        y1: number
    ): void {
        const span = Math.max(1, yMax - yMin);
        const t0 = (y0 - yMin) / span;
        const t1 = (y1 - yMin) / span;
        const xOff0 = -halfSlant + 2 * halfSlant * t0;
        const xOff1 = -halfSlant + 2 * halfSlant * t1;
        g.moveTo(xMin + xOff0, y0);
        g.lineTo(xMin + xOff1, y1);
        g.lineTo(xMax + xOff1, y1);
        g.lineTo(xMax + xOff0, y0);
        g.close();
        g.fill();
    }

    private clipSegment(a: Vec2, b: Vec2, poly: Vec2[]): boolean {
        let tEnter = 0;
        let tLeave = 1;
        const dx = b.x - a.x;
        const dy = b.y - a.y;

        for (let i = 0; i < 4; i++) {
            const e0 = poly[i];
            const e1 = poly[(i + 1) % 4];
            const ex = e1.x - e0.x;
            const ey = e1.y - e0.y;
            const inX = ey;
            const inY = -ex;
            const num = inX * (e0.x - a.x) + inY * (e0.y - a.y);
            const den = inX * dx + inY * dy;

            if (Math.abs(den) < 1e-6) {
                if (num > 0) return false;
            } else {
                const t = num / den;
                if (den > 0) {
                    if (t > tEnter) tEnter = t;
                } else {
                    if (t < tLeave) tLeave = t;
                }
                if (tEnter > tLeave) return false;
            }
        }

        const ax = a.x;
        const ay = a.y;
        a.set(ax + dx * tEnter, ay + dy * tEnter);
        b.set(ax + dx * tLeave, ay + dy * tLeave);
        const ldx = b.x - a.x;
        const ldy = b.y - a.y;
        return ldx * ldx + ldy * ldy > 0.25;
    }
}
