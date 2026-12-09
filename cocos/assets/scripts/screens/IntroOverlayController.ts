import { _decorator, Component, KeyCode, Material, Node, UIOpacity, UITransform } from 'cc';
import { MenuAudioManager } from '../audio/MenuAudioManager';
import { Crystal3DCanvas, CrystalVisualState } from '../ui/Crystal3DCanvas';

const { ccclass } = _decorator;

function smoothstep01(t: number): number {
    const c = Math.max(0, Math.min(1, t));
    return c * c * (3 - 2 * c);
}

function invLerp(a: number, b: number, v: number): number {
    if (Math.abs(b - a) < 1e-5) return 0;
    return Math.max(0, Math.min(1, (v - a) / (b - a)));
}

@ccclass('IntroOverlayController')
export class IntroOverlayController extends Component {
    public overlayNode: Node | null = null;
    public overlayMaterial: Material | null = null;
    public cursorGroupNode: Node | null = null;
    public crystalWidgetNode: Node | null = null;
    public cursorArrowNode: Node | null = null;
    public crystalCanvas: Crystal3DCanvas | null = null;
    public mainMenuOpacity: UIOpacity | null = null;
    public audioManager: MenuAudioManager | null = null;

    public railTargetX = -815;
    public railTargetY = -252;
    public totalDuration = 2.15;

    private elapsed = 0;
    private playing = false;
    private finished = false;
    private onCompleteCb: (() => void) | null = null;

    public get isFinished(): boolean {
        return this.finished;
    }

    public beginIntro(onComplete?: () => void): void {
        this.onCompleteCb = onComplete || null;
        this.elapsed = 0;
        this.playing = true;
        this.finished = false;
        if (this.overlayNode) this.overlayNode.active = true;
        this.applyProgress(0);
        this.audioManager?.playIntro();
    }

    public skipImmediate(): void {
        this.playing = false;
        this.finished = true;
        this.applyProgress(1);
        if (this.overlayNode) this.overlayNode.active = false;
        this.onCompleteCb?.();
    }

    public setProgressForCapture(progress: number): void {
        this.playing = false;
        this.finished = progress >= 0.999;
        if (this.overlayNode) this.overlayNode.active = progress < 0.999;
        this.applyProgress(Math.max(0, Math.min(1, progress)));
    }

    public handleKeyDown(keyCode: KeyCode): void {
        if (!this.playing || this.finished) return;
        if (
            (keyCode === KeyCode.ENTER || keyCode === KeyCode.NUM_ENTER || keyCode === KeyCode.SPACE) &&
            this.elapsed > 0.12
        ) {
            this.skipImmediate();
        }
    }

    public handlePointerSkip(): void {
        if (this.playing && !this.finished && this.elapsed > 0.12) {
            this.skipImmediate();
        }
    }

    protected update(dt: number): void {
        if (!this.playing || this.finished) return;
        this.elapsed += dt;
        const p = Math.min(1, this.elapsed / this.totalDuration);
        this.applyProgress(p);
        if (p >= 1) {
            this.playing = false;
            this.finished = true;
            if (this.overlayNode) this.overlayNode.active = false;
            this.onCompleteCb?.();
        }
    }

    private applyProgress(p: number): void {
        const slash = invLerp(0.38, 0.70, p);
        const overlayAlpha = 1 - invLerp(0.56, 0.78, p);
        const rayIntensity = 1.05 * (1 - invLerp(0.45, 0.72, p));

        if (this.overlayMaterial) {
            this.overlayMaterial.setProperty('rayIntensity', rayIntensity);
            this.overlayMaterial.setProperty('slashProgress', slash);
            this.overlayMaterial.setProperty('overlayAlpha', overlayAlpha);
            this.overlayMaterial.setProperty('animTime', p * this.totalDuration);
        }

        const moveT = smoothstep01(invLerp(0.48, 0.92, p));
        if (this.cursorGroupNode) {
            const x = 52 + (this.railTargetX - 52) * moveT;
            const y = 0 + (this.railTargetY - 0) * moveT;
            this.cursorGroupNode.setPosition(x, y, 0);
        }
        if (this.crystalWidgetNode) {
            this.crystalWidgetNode.setPosition(-52, 0, 0);
            const ut = this.crystalWidgetNode.getComponent(UITransform);
            if (ut) {
                const sz = 380 + (96 - 380) * moveT;
                ut.setContentSize(sz, sz);
            }
        }
        if (this.cursorArrowNode) {
            this.cursorArrowNode.active = p >= 0.92;
        }
        if (this.crystalCanvas) {
            this.crystalCanvas.setState(p < 0.45 ? CrystalVisualState.Intro : CrystalVisualState.Normal);
        }
        if (this.mainMenuOpacity) {
            const fade = smoothstep01(invLerp(0.60, 0.96, p));
            this.mainMenuOpacity.opacity = Math.round(fade * 255);
        }
    }
}
