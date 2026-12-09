import { _decorator, Color, Component, Graphics, UITransform } from 'cc';
import { rgba } from './SlantedPanel';

const { ccclass } = _decorator;

@ccclass('CornerBrackets')
export class CornerBrackets extends Component {
    public armLength = 18;
    public thickness = 2.8;
    public bracketColor: Color = rgba(0.79, 0.16, 0.21, 1);

    private gfx: Graphics | null = null;

    public redraw(): void {
        if (!this.gfx) {
            this.gfx = this.getComponent(Graphics) || this.addComponent(Graphics);
        }
        const ut = this.getComponent(UITransform);
        if (!ut || ut.width <= 2 || ut.height <= 2) return;

        const w = ut.width;
        const h = ut.height;
        const xMin = -w * ut.anchorX;
        const xMax = xMin + w;
        const yMin = -h * ut.anchorY;
        const yMax = yMin + h;

        const armX = Math.min(this.armLength, w * 0.4);
        const armY = Math.min(this.armLength, h * 0.4);
        const t = Math.max(1, this.thickness);

        const g = this.gfx;
        g.clear();
        g.fillColor = this.bracketColor;

        // Top-Left
        g.rect(xMin, yMax - t, armX, t);
        g.rect(xMin, yMax - armY, t, armY);
        // Top-Right
        g.rect(xMax - armX, yMax - t, armX, t);
        g.rect(xMax - t, yMax - armY, t, armY);
        // Bottom-Left
        g.rect(xMin, yMin, armX, t);
        g.rect(xMin, yMin, t, armY);
        // Bottom-Right
        g.rect(xMax - armX, yMin, armX, t);
        g.rect(xMax - t, yMin, t, armY);

        g.fill();
    }
}
