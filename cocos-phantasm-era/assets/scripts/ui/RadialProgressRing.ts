import { _decorator, Color, Component, Graphics, UITransform } from 'cc';

const { ccclass } = _decorator;

/**
 * Animated circular telemetry ring for Lobby "战斗 37%" bento tile.
 */
@ccclass('RadialProgressRing')
export class RadialProgressRing extends Component {
  private _radius: number = 94;
  private _thickness: number = 14;
  private _progress: number = 0.37;
  private _phase: number = 0;

  public configure(radius: number, thickness: number, progress: number): void {
    this._radius = radius;
    this._thickness = thickness;
    this._progress = progress;
    const ut = this.getComponent(UITransform) ?? this.addComponent(UITransform);
    ut.setContentSize(radius * 2 + 40, radius * 2 + 40);
    this.redraw();
  }

  protected update(dt: number): void {
    this._phase += dt * 0.9;
    this.redraw();
  }

  private redraw(): void {
    const g = this.getComponent(Graphics) ?? this.addComponent(Graphics);
    g.clear();

    // Inner dark obsidian fill behind arc
    g.fillColor = new Color(24, 28, 20, 238);
    g.circle(0, 0, this._radius - this._thickness * 0.6);
    g.fill();

    // Track ring
    g.strokeColor = new Color(56, 62, 50, 220);
    g.lineWidth = this._thickness;
    g.circle(0, 0, this._radius);
    g.stroke();

    // Active acid-lime progress arc
    const startAngle = Math.PI * 0.5;
    const endAngle = startAngle - Math.PI * 2 * this._progress;
    g.strokeColor = new Color(202, 226, 12, 255);
    g.lineWidth = this._thickness;
    g.arc(0, 0, this._radius, startAngle, endAngle, true);
    g.stroke();

    // Outer dashed orbital tick ring
    g.strokeColor = new Color(210, 232, 30, 150);
    g.lineWidth = 2;
    const outerR = this._radius + this._thickness * 0.85;
    const segs = 18;
    for (let i = 0; i < segs; i++) {
      if (i % 3 === 0) continue;
      const a0 = (i / segs) * Math.PI * 2 + this._phase * 0.25;
      const a1 = a0 + (0.65 / segs) * Math.PI * 2;
      g.arc(0, 0, outerR, a0, a1, false);
    }
    g.stroke();
  }
}
