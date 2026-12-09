import { _decorator, Color, Component, Graphics, Tween, UITransform, tween } from 'cc';

const { ccclass } = _decorator;

/**
 * Animated circular telemetry ring for Lobby "战斗 37%" bento tile.
 * Supports smooth 0% -> target% spin-in animation on Lobby reveal.
 */
@ccclass('RadialProgressRing')
export class RadialProgressRing extends Component {
  private _radius: number = 94;
  private _thickness: number = 14;
  private _targetProgress: number = 0.37;
  private _displayProgress: number = 0.37;
  private _phase: number = 0;

  public configure(radius: number, thickness: number, progress: number): void {
    this._radius = radius;
    this._thickness = thickness;
    this._targetProgress = progress;
    this._displayProgress = progress;
    const ut = this.getComponent(UITransform) ?? this.addComponent(UITransform);
    ut.setContentSize(radius * 2 + 40, radius * 2 + 40);
    this.redraw();
  }

  public animateTo(targetProgress: number, duration: number = 0.85, onTick?: (pct: number) => void): void {
    this._targetProgress = targetProgress;
    this._displayProgress = 0.01;
    const animObj = { val: 0 };
    Tween.stopAllByTarget(animObj);
    tween(animObj)
      .to(
        duration,
        { val: targetProgress },
        {
          easing: 'cubicOut',
          onUpdate: () => {
            this._displayProgress = animObj.val;
            onTick?.(Math.round(animObj.val * 100));
            this.redraw();
          },
        },
      )
      .call(() => {
        this._displayProgress = this._targetProgress;
        onTick?.(Math.round(this._targetProgress * 100));
        this.redraw();
      })
      .start();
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
    if (this._displayProgress > 0.004) {
      const startAngle = Math.PI * 0.5;
      const endAngle = startAngle - Math.PI * 2 * this._displayProgress;
      g.strokeColor = new Color(202, 226, 12, 255);
      g.lineWidth = this._thickness;
      g.arc(0, 0, this._radius, startAngle, endAngle, true);
      g.stroke();
    }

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
