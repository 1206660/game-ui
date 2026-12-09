import { _decorator, Color, Component, Graphics, UITransform } from 'cc';

const { ccclass } = _decorator;

/**
 * Procedural vector shape component for Phantasm Era's acid-lime / obsidian / off-white design language.
 * Supports solid rounded rectangles, chamfered angled cards, diagonal hazard stripe bars,
 * pill capsules, outlines, and subtle editorial drop highlights.
 */
@ccclass('AcidShape')
export class AcidShape extends Component {
  private _gfx: Graphics | null = null;

  private ensureGraphics(): Graphics {
    if (!this._gfx) {
      this._gfx = this.getComponent(Graphics) ?? this.addComponent(Graphics);
    }
    return this._gfx;
  }

  public clear(): void {
    this.ensureGraphics().clear();
  }

  public drawRoundedRect(
    width: number,
    height: number,
    radius: number,
    fillColor: Color,
    strokeColor: Color | null = null,
    strokeWidth: number = 1.5,
  ): void {
    const ut = this.getComponent(UITransform) ?? this.addComponent(UITransform);
    ut.setContentSize(width, height);
    const g = this.ensureGraphics();
    g.clear();
    const r = Math.min(radius, width * 0.5, height * 0.5);
    const x = -width * 0.5;
    const y = -height * 0.5;
    if (fillColor.a > 0) {
      g.fillColor = fillColor;
      g.roundRect(x, y, width, height, r);
      g.fill();
    }
    if (strokeColor && strokeColor.a > 0 && strokeWidth > 0) {
      g.strokeColor = strokeColor;
      g.lineWidth = strokeWidth;
      g.roundRect(x, y, width, height, r);
      g.stroke();
    }
  }

  /**
   * Chamfered card (cut top-right & bottom-left corners) typical of Phantasm Era containers.
   */
  public drawChamferCard(
    width: number,
    height: number,
    cutTR: number,
    cutBL: number,
    fillColor: Color,
    strokeColor: Color | null = null,
    strokeWidth: number = 1.5,
    cutTL: number = 0,
    cutBR: number = 0,
  ): void {
    const ut = this.getComponent(UITransform) ?? this.addComponent(UITransform);
    ut.setContentSize(width, height);
    const g = this.ensureGraphics();
    g.clear();

    const hw = width * 0.5;
    const hh = height * 0.5;

    const tracePath = () => {
      g.moveTo(-hw + cutTL, hh);
      g.lineTo(hw - cutTR, hh);
      if (cutTR > 0) g.lineTo(hw, hh - cutTR);
      g.lineTo(hw, -hh + cutBR);
      if (cutBR > 0) g.lineTo(hw - cutBR, -hh);
      g.lineTo(-hw + cutBL, -hh);
      if (cutBL > 0) g.lineTo(-hw, -hh + cutBL);
      g.lineTo(-hw, hh - cutTL);
      g.close();
    };

    if (fillColor.a > 0) {
      g.fillColor = fillColor;
      tracePath();
      g.fill();
    }
    if (strokeColor && strokeColor.a > 0 && strokeWidth > 0) {
      g.strokeColor = strokeColor;
      g.lineWidth = strokeWidth;
      tracePath();
      g.stroke();
    }
  }

  /**
   * Draws an array of diagonal accent slashes (`////`) inside a width x height box.
   */
  public drawDiagonalSlashes(
    width: number,
    height: number,
    count: number,
    slashColor: Color,
    thickness: number = 3.5,
    gap: number = 9,
  ): void {
    const ut = this.getComponent(UITransform) ?? this.addComponent(UITransform);
    ut.setContentSize(width, height);
    const g = this.ensureGraphics();
    g.clear();
    g.fillColor = slashColor;

    const totalSpan = count * gap;
    const startX = -totalSpan * 0.5;
    const hh = height * 0.5;
    const skew = height * 0.42;

    for (let i = 0; i < count; i++) {
      const x0 = startX + i * gap;
      g.moveTo(x0, -hh);
      g.lineTo(x0 + thickness, -hh);
      g.lineTo(x0 + thickness + skew, hh);
      g.lineTo(x0 + skew, hh);
      g.close();
    }
    g.fill();
  }

  /**
   * Draws a 3-color tactical header bar (amber-yellow, acid-lime, obsidian) seen in exit modal & cards.
   */
  public drawTriColorBar(width: number, height: number): void {
    const ut = this.getComponent(UITransform) ?? this.addComponent(UITransform);
    ut.setContentSize(width, height);
    const g = this.ensureGraphics();
    g.clear();
    const x = -width * 0.5;
    const y = -height * 0.5;
    const w1 = width * 0.34;
    const w2 = width * 0.34;
    const w3 = width - w1 - w2;
    g.fillColor = new Color(242, 184, 34, 255);
    g.rect(x, y, w1, height);
    g.fill();
    g.fillColor = new Color(199, 224, 9, 255);
    g.rect(x + w1, y, w2, height);
    g.fill();
    g.fillColor = new Color(18, 20, 18, 255);
    g.rect(x + w1 + w2, y, w3, height);
    g.fill();
  }

  public drawRing(radius: number, thickness: number, strokeColor: Color): void {
    const ut = this.getComponent(UITransform) ?? this.addComponent(UITransform);
    ut.setContentSize(radius * 2 + thickness * 2, radius * 2 + thickness * 2);
    const g = this.ensureGraphics();
    g.clear();
    g.strokeColor = strokeColor;
    g.lineWidth = thickness;
    g.circle(0, 0, radius);
    g.stroke();
  }
}
