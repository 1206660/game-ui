import { _decorator, Color, Component, Graphics, UITransform } from 'cc';
import { lerpColor, rgba } from './SlantedPanel';

const { ccclass } = _decorator;

export enum CrystalVisualState {
    Normal = 0,
    Empty = 1,
    PurgeArmed = 2,
    Intro = 3,
}

interface Vec3 {
    x: number;
    y: number;
    z: number;
}

interface Palette {
    glassBase: Color;
    glassRim: Color;
    glassShadow: Color;
    wireCol: Color;
    coreCol: Color;
    coreHot: Color;
    coreAlpha: number;
    ringCol: Color;
    ringAlpha: number;
}

const OCTA_VERTS: Vec3[] = [
    { x: 0, y: 0.96, z: 0 },    // 0: top
    { x: 0.55, y: 0, z: 0 },    // 1: +X
    { x: 0, y: 0, z: 0.55 },    // 2: +Z
    { x: -0.55, y: 0, z: 0 },   // 3: -X
    { x: 0, y: 0, z: -0.55 },   // 4: -Z
    { x: 0, y: -0.96, z: 0 },   // 5: bottom
];

const OCTA_FACES: Array<[number, number, number]> = [
    [0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 1, 4],
    [5, 1, 2], [5, 2, 3], [5, 3, 4], [5, 4, 1],
];

const OCTA_EDGES: Array<[number, number]> = [
    [0, 1], [0, 2], [0, 3], [0, 4],
    [5, 1], [5, 2], [5, 3], [5, 4],
    [1, 2], [2, 3], [3, 4], [4, 1],
];

function getPalette(state: CrystalVisualState): Palette {
    switch (state) {
        case CrystalVisualState.Empty:
            return {
                glassBase: rgba(0.60, 0.65, 0.70, 0.22),
                glassRim: rgba(0.78, 0.83, 0.88, 0.55),
                glassShadow: rgba(0.28, 0.32, 0.37, 0.25),
                wireCol: rgba(0.75, 0.80, 0.84, 0.95),
                coreCol: rgba(0.4, 0.45, 0.5, 0),
                coreHot: rgba(0.5, 0.5, 0.5, 0),
                coreAlpha: 0,
                ringCol: rgba(0.65, 0.70, 0.75, 0.30),
                ringAlpha: 0.25,
            };
        case CrystalVisualState.PurgeArmed:
            return {
                glassBase: rgba(0.92, 0.38, 0.24, 0.46),
                glassRim: rgba(1.00, 0.76, 0.44, 0.88),
                glassShadow: rgba(0.52, 0.16, 0.12, 0.45),
                wireCol: rgba(1.00, 0.85, 0.56, 0.98),
                coreCol: rgba(0.95, 0.22, 0.14, 0.96),
                coreHot: rgba(1.00, 0.85, 0.48, 0.98),
                coreAlpha: 0.96,
                ringCol: rgba(0.95, 0.36, 0.28, 0.95),
                ringAlpha: 0.95,
            };
        case CrystalVisualState.Intro:
            return {
                glassBase: rgba(0.64, 0.86, 0.95, 0.42),
                glassRim: rgba(0.88, 0.98, 1.00, 0.90),
                glassShadow: rgba(0.25, 0.38, 0.46, 0.42),
                wireCol: rgba(0.96, 0.99, 1.00, 0.98),
                coreCol: rgba(0.45, 0.78, 0.88, 0.85),
                coreHot: rgba(0.90, 0.98, 1.00, 0.95),
                coreAlpha: 0.62,
                ringCol: rgba(0.52, 0.88, 0.94, 0.90),
                ringAlpha: 0.9,
            };
        default: // Normal
            return {
                glassBase: rgba(0.66, 0.80, 0.88, 0.42),
                glassRim: rgba(0.92, 0.98, 1.00, 0.88),
                glassShadow: rgba(0.28, 0.34, 0.40, 0.44),
                wireCol: rgba(0.96, 0.99, 1.00, 0.98),
                coreCol: rgba(0.86, 0.20, 0.28, 0.95),
                coreHot: rgba(1.00, 0.72, 0.76, 0.96),
                coreAlpha: 0.94,
                ringCol: rgba(0.50, 0.86, 0.92, 0.92),
                ringAlpha: 0.92,
            };
    }
}

@ccclass('Crystal3DCanvas')
export class Crystal3DCanvas extends Component {
    public showOrbitalRing = false;
    public baseRotationSpeed = 34;
    public bobAmplitude = 3.5;
    public bobSpeed = 1.6;
    public animate = true;

    private targetState: CrystalVisualState = CrystalVisualState.Normal;
    private curPalette: Palette = getPalette(CrystalVisualState.Normal);
    private angleY = 26;
    private orbitAngle = 0;
    private spinBoost = 0;
    private elapsed = 0;
    private gfx: Graphics | null = null;

    public setState(state: CrystalVisualState, impulse = false): void {
        if (this.targetState !== state || impulse) {
            this.spinBoost = Math.max(this.spinBoost, 190);
        }
        this.targetState = state;
    }

    public triggerSpinImpulse(): void {
        this.spinBoost = Math.max(this.spinBoost, 210);
    }

    public applyStateImmediate(state: CrystalVisualState, fixedAngleY = 26): void {
        this.targetState = state;
        this.angleY = fixedAngleY;
        this.spinBoost = 0;
        this.curPalette = getPalette(state);
        this.redraw();
    }

    protected update(dt: number): void {
        if (!this.animate) return;
        this.elapsed += dt;
        const speed = this.baseRotationSpeed + (this.targetState === CrystalVisualState.PurgeArmed ? 35 : 0) + this.spinBoost;
        this.angleY = (this.angleY + speed * dt) % 360;
        this.spinBoost = Math.max(0, this.spinBoost - dt * 360);
        this.orbitAngle = (this.orbitAngle + 42 * dt) % 360;

        const target = getPalette(this.targetState);
        const k = Math.min(1, dt * 9);
        this.curPalette = {
            glassBase: lerpColor(this.curPalette.glassBase, target.glassBase, k),
            glassRim: lerpColor(this.curPalette.glassRim, target.glassRim, k),
            glassShadow: lerpColor(this.curPalette.glassShadow, target.glassShadow, k),
            wireCol: lerpColor(this.curPalette.wireCol, target.wireCol, k),
            coreCol: lerpColor(this.curPalette.coreCol, target.coreCol, k),
            coreHot: lerpColor(this.curPalette.coreHot, target.coreHot, k),
            coreAlpha: this.curPalette.coreAlpha + (target.coreAlpha - this.curPalette.coreAlpha) * k,
            ringCol: lerpColor(this.curPalette.ringCol, target.ringCol, k),
            ringAlpha: this.curPalette.ringAlpha + (target.ringAlpha - this.curPalette.ringAlpha) * k,
        };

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

        const cx = (0.5 - ut.anchorX) * ut.width;
        const cy = (0.5 - ut.anchorY) * ut.height + Math.sin(this.elapsed * this.bobSpeed) * this.bobAmplitude;
        const scale = Math.min(ut.width, ut.height) * (this.showOrbitalRing ? 0.34 : 0.42);
        const camDist = 3.2;

        const pal = this.curPalette;

        // Transform vertices for crystal
        const outer3D = OCTA_VERTS.map((v) => this.rotateCrystal(v, this.angleY));
        const outer2D = outer3D.map((v) => this.project(v, cx, cy, scale, camDist));

        // 1. Back half of orbital ring (z > 0 is behind center)
        if (this.showOrbitalRing) {
            this.drawOrbitalRingHalf(g, cx, cy, scale, camDist, pal, true);
        }

        // 2. Back outer glass faces
        const sortedFaces = OCTA_FACES.map((f) => {
            const v0 = outer3D[f[0]];
            const v1 = outer3D[f[1]];
            const v2 = outer3D[f[2]];
            const zAvg = (v0.z + v1.z + v2.z) / 3;
            const n = this.faceNormal(v0, v1, v2);
            return { f, zAvg, n };
        }).sort((a, b) => b.zAvg - a.zAvg);

        for (const item of sortedFaces) {
            if (item.n.z >= 0) {
                this.drawFacet(g, item.f, outer2D, item.n, pal, 0.55);
            }
        }

        // 3. Inner glowing diamond core
        if (pal.coreAlpha > 0.03) {
            const coreScale = 0.56;
            const core3D = OCTA_VERTS.map((v) => this.rotateCrystal({ x: v.x * coreScale, y: v.y * coreScale, z: v.z * coreScale }, this.angleY));
            const core2D = core3D.map((v) => this.project(v, cx, cy, scale, camDist));
            const coreFaces = OCTA_FACES.map((f) => {
                const v0 = core3D[f[0]];
                const v1 = core3D[f[1]];
                const v2 = core3D[f[2]];
                return { f, zAvg: (v0.z + v1.z + v2.z) / 3, n: this.faceNormal(v0, v1, v2) };
            }).sort((a, b) => b.zAvg - a.zAvg);

            const pulse = 0.88 + 0.12 * Math.sin(this.elapsed * 2.2);
            for (const item of coreFaces) {
                if (item.n.z <= 0) {
                    const ndotl = Math.max(0, Math.min(1, (-item.n.x * 0.3 + item.n.y * 0.6 - item.n.z * 0.7) * 0.35 + 0.65));
                    const c = lerpColor(pal.coreCol, pal.coreHot, ndotl * 0.65 * pulse);
                    g.fillColor = new Color(c.r, c.g, c.b, Math.round(pal.coreAlpha * 255));
                    const [i0, i1, i2] = item.f;
                    g.moveTo(core2D[i0].x, core2D[i0].y);
                    g.lineTo(core2D[i1].x, core2D[i1].y);
                    g.lineTo(core2D[i2].x, core2D[i2].y);
                    g.close();
                    g.fill();
                }
            }
        }

        // 4. Front outer glass faces
        for (const item of sortedFaces) {
            if (item.n.z < 0) {
                this.drawFacet(g, item.f, outer2D, item.n, pal, 1.0);
            }
        }

        // 5. Wireframe edge cage
        g.strokeColor = pal.wireCol;
        g.lineWidth = this.showOrbitalRing ? 2.4 : 2.0;
        for (const [a, b] of OCTA_EDGES) {
            g.moveTo(outer2D[a].x, outer2D[a].y);
            g.lineTo(outer2D[b].x, outer2D[b].y);
        }
        g.stroke();

        // 6. Front half of orbital ring + satellites
        if (this.showOrbitalRing) {
            this.drawOrbitalRingHalf(g, cx, cy, scale, camDist, pal, false);
        }
    }

    private drawFacet(
        g: Graphics,
        f: [number, number, number],
        pts: Array<{ x: number; y: number }>,
        n: Vec3,
        pal: Palette,
        alphaScale: number
    ): void {
        const ndotv = Math.min(1, Math.abs(n.z));
        const fresnel = Math.pow(1 - ndotv, 2.0);
        const ndotl = (n.x * 0.45 + n.y * 0.65 - n.z * 0.60) * 0.5 + 0.5;
        let col = lerpColor(pal.glassShadow, pal.glassBase, Math.max(0, Math.min(1, ndotl)));
        col = lerpColor(col, pal.glassRim, Math.min(1, fresnel * 0.75));
        const a = Math.round(col.a * alphaScale);
        g.fillColor = new Color(col.r, col.g, col.b, a);
        g.moveTo(pts[f[0]].x, pts[f[0]].y);
        g.lineTo(pts[f[1]].x, pts[f[1]].y);
        g.lineTo(pts[f[2]].x, pts[f[2]].y);
        g.close();
        g.fill();
    }

    private drawOrbitalRingHalf(
        g: Graphics,
        cx: number,
        cy: number,
        scale: number,
        camDist: number,
        pal: Palette,
        drawBack: boolean
    ): void {
        const radius = 1.18;
        const segs = 64;
        g.strokeColor = new Color(pal.ringCol.r, pal.ringCol.g, pal.ringCol.b, Math.round(pal.ringAlpha * 255));
        g.lineWidth = 2.2;

        let drawing = false;
        for (let i = 0; i <= segs; i++) {
            const theta = (i / segs) * Math.PI * 2;
            const raw: Vec3 = { x: Math.cos(theta) * radius, y: 0, z: Math.sin(theta) * radius };
            const rot = this.rotateEuler(raw, 18, this.orbitAngle, -16);
            const isBack = rot.z > 0;
            const p = this.project(rot, cx, cy, scale, camDist);

            if (isBack === drawBack) {
                if (!drawing) {
                    g.moveTo(p.x, p.y);
                    drawing = true;
                } else {
                    g.lineTo(p.x, p.y);
                }
            } else {
                if (drawing) {
                    g.stroke();
                    drawing = false;
                }
            }
        }
        if (drawing) g.stroke();

        // 2 tiny diamond satellites
        if (this.targetState !== CrystalVisualState.Empty) {
            for (const sgn of [1, -1]) {
                const rot = this.rotateEuler({ x: sgn * radius, y: 0, z: 0 }, 18, this.orbitAngle, -16);
                if ((rot.z > 0) === drawBack) {
                    const p = this.project(rot, cx, cy, scale, camDist);
                    const ds = 6.5;
                    g.fillColor = pal.ringCol;
                    g.moveTo(p.x, p.y + ds);
                    g.lineTo(p.x + ds, p.y);
                    g.lineTo(p.x, p.y - ds);
                    g.lineTo(p.x - ds, p.y);
                    g.close();
                    g.fill();
                }
            }
        }
    }

    private rotateCrystal(v: Vec3, yDeg: number): Vec3 {
        return this.rotateEuler(v, 14, yDeg, -10);
    }

    private rotateEuler(v: Vec3, rxDeg: number, ryDeg: number, rzDeg: number): Vec3 {
        const d2r = Math.PI / 180;
        // Order: Y, then X, then Z (clean studio tilt)
        const cy = Math.cos(ryDeg * d2r);
        const sy = Math.sin(ryDeg * d2r);
        const x1 = v.x * cy + v.z * sy;
        const y1 = v.y;
        const z1 = -v.x * sy + v.z * cy;

        const cx = Math.cos(rxDeg * d2r);
        const sx = Math.sin(rxDeg * d2r);
        const x2 = x1;
        const y2 = y1 * cx - z1 * sx;
        const z2 = y1 * sx + z1 * cx;

        const cz = Math.cos(rzDeg * d2r);
        const sz = Math.sin(rzDeg * d2r);
        return {
            x: x2 * cz - y2 * sz,
            y: x2 * sz + y2 * cz,
            z: z2,
        };
    }

    private project(v: Vec3, cx: number, cy: number, scale: number, camDist: number): { x: number; y: number } {
        const factor = camDist / Math.max(0.5, camDist + v.z);
        return {
            x: cx + v.x * scale * factor,
            y: cy + v.y * scale * factor,
        };
    }

    private faceNormal(a: Vec3, b: Vec3, c: Vec3): Vec3 {
        const ux = b.x - a.x;
        const uy = b.y - a.y;
        const uz = b.z - a.z;
        const vx = c.x - a.x;
        const vy = c.y - a.y;
        const vz = c.z - a.z;
        const nx = uy * vz - uz * vy;
        const ny = uz * vx - ux * vz;
        const nz = ux * vy - uy * vx;
        const len = Math.hypot(nx, ny, nz) || 1;
        return { x: nx / len, y: ny / len, z: nz / len };
    }
}
