import { BlockInputEvents, Color, Graphics, HorizontalTextAlignment, Node, Tween, UIOpacity, Vec3, tween } from 'cc';
import { AcidShape } from '../ui/AcidShape';
import {
  PE_COLORS,
  PhantasmFonts,
  animatePopIn,
  attachButton,
  createLabel,
  createNode,
  createRoundedCard,
} from '../ui/PhantasmUIBuilder';

export interface ExitModalCallbacks {
  onCancel: () => void;
  onConfirm: () => void;
  onHover: () => void;
}

/**
 * Full-width editorial contour exit dialog matching BV1hjkxz1EM8 sheet4 (t=27.28s–29.80s):
 * Subtle wavy topographic contours inside strip, vertical hairline expand-in, and inward-sliding CTAs.
 */
export class ExitModal {
  public readonly root: Node;
  private _strip: Node;
  private _cancelBtn: Node;
  private _confirmBtn: Node;
  private _op: UIOpacity;

  constructor(parent: Node, fonts: PhantasmFonts, cb: ExitModalCallbacks) {
    this.root = createNode('ExitModal', parent, 0, 0, 1920, 1080);
    this.root.addComponent(BlockInputEvents);
    this._op = this.root.addComponent(UIOpacity);

    const scrim = createRoundedCard('Scrim', this.root, 0, 0, 1920, 1080, 0, new Color(10, 12, 11, 165));
    scrim.addComponent(BlockInputEvents);

    this._strip = createNode('ExitStrip', this.root, 0, 0, 1920, 350);
    const bgSh = this._strip.addComponent(AcidShape);
    bgSh.drawRoundedRect(1920, 350, 0, new Color(243, 245, 237, 250), new Color(36, 40, 34, 220), 2);

    // Topographic wavy contour lines across full-width strip
    const topo = createNode('TopoContours', this._strip, 0, 0, 1920, 340);
    const g = topo.addComponent(Graphics);
    g.strokeColor = new Color(205, 212, 194, 155);
    g.lineWidth = 1.6;
    for (let ring = 0; ring < 7; ring++) {
      const yBase = -125 + ring * 42;
      g.moveTo(-960, yBase);
      for (let x = -920; x <= 960; x += 60) {
        const yOff = Math.sin(x * 0.0055 + ring * 0.9) * 18 + Math.cos(x * 0.003 - ring) * 10;
        g.lineTo(x, yBase + yOff);
      }
      g.stroke();
    }

    const triBar = createNode('TriBar', this._strip, 770, 163, 380, 12);
    triBar.addComponent(AcidShape).drawTriColorBar(380, 12);

    createRoundedCard('BottomBarL', this._strip, -640, -165, 640, 10, 0, PE_COLORS.cardDark);

    const slashNode = createNode('Slashes', this._strip, -810, -110, 180, 28);
    slashNode.addComponent(AcidShape).drawDiagonalSlashes(180, 28, 8, new Color(195, 200, 186, 180), 4, 14);

    createLabel(
      this._strip,
      'THEEND',
      0,
      12,
      1280,
      190,
      168,
      new Color(220, 224, 210, 125),
      fonts.serifBold,
      HorizontalTextAlignment.CENTER,
      true,
    );

    createLabel(
      this._strip,
      'SYSTEM // TERMINATION PROTOCOL',
      0,
      118,
      620,
      28,
      16,
      PE_COLORS.textMuted,
      fonts.sans,
      HorizontalTextAlignment.CENTER,
    );

    createLabel(
      this._strip,
      '是否退出游戏',
      0,
      54,
      640,
      72,
      46,
      PE_COLORS.textDark,
      fonts.sans,
      HorizontalTextAlignment.CENTER,
      true,
    );

    this._cancelBtn = createRoundedCard(
      'BtnCancel',
      this._strip,
      -210,
      -62,
      360,
      76,
      14,
      PE_COLORS.cardDark,
      PE_COLORS.borderDark,
    );
    createLabel(this._cancelBtn, '取消', -36, 0, 180, 48, 30, PE_COLORS.textLight, fonts.sans, HorizontalTextAlignment.CENTER, true);
    const cancelSlashes = createNode('CancelSlashes', this._cancelBtn, 82, 0, 74, 24);
    cancelSlashes.addComponent(AcidShape).drawDiagonalSlashes(74, 24, 5, new Color(165, 170, 158, 220), 3, 10);
    attachButton(this._cancelBtn, cb.onCancel, cb.onHover);

    this._confirmBtn = createRoundedCard(
      'BtnConfirm',
      this._strip,
      210,
      -62,
      360,
      76,
      14,
      PE_COLORS.lime,
      new Color(145, 165, 6, 255),
    );
    createLabel(this._confirmBtn, '确认', -36, 0, 180, 48, 30, PE_COLORS.textDark, fonts.sans, HorizontalTextAlignment.CENTER, true);
    const confirmSlashes = createNode('ConfirmSlashes', this._confirmBtn, 82, 0, 74, 24);
    confirmSlashes.addComponent(AcidShape).drawDiagonalSlashes(74, 24, 5, PE_COLORS.textDark, 3, 10);
    attachButton(this._confirmBtn, cb.onConfirm, cb.onHover);

    this.root.active = false;
  }

  public show(): void {
    this.root.active = true;
    Tween.stopAllByTarget(this._op);
    Tween.stopAllByTarget(this._strip);
    this._op.opacity = 0;
    this._strip.setScale(new Vec3(1, 0.04, 1));
    tween(this._op).to(0.16, { opacity: 255 }).start();
    tween(this._strip).to(0.24, { scale: new Vec3(1, 1, 1) }, { easing: 'cubicOut' }).start();
    animatePopIn(this._cancelBtn, 0.14, -48, 0, 0.96, 0.22);
    animatePopIn(this._confirmBtn, 0.14, 48, 0, 0.96, 0.22);
  }

  public hide(): void {
    this.root.active = false;
  }
}
