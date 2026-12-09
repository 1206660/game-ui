import {
  Button,
  Color,
  EffectAsset,
  Font,
  HorizontalTextAlignment,
  Label,
  Layers,
  Material,
  Node,
  Sprite,
  SpriteFrame,
  Tween,
  UIOpacity,
  UITransform,
  Vec3,
  Vec4,
  VerticalTextAlignment,
  tween,
} from 'cc';
import { AcidIcons, AcidIconKind } from './AcidIcons';
import { AcidShape } from './AcidShape';

export const PE_COLORS = {
  bgCream: new Color(242, 244, 236, 255),
  panelCream: new Color(235, 238, 226, 245),
  cardWhite: new Color(248, 249, 245, 250),
  cardDark: new Color(16, 18, 17, 244),
  cardDarkSoft: new Color(28, 31, 28, 228),
  cardMuted: new Color(115, 118, 112, 225),
  lime: new Color(199, 224, 9, 255),
  limeBright: new Color(218, 242, 18, 255),
  limePale: new Color(234, 240, 170, 255),
  limeGold: new Color(242, 184, 34, 255),
  textDark: new Color(18, 20, 18, 255),
  textMuted: new Color(96, 100, 92, 255),
  textLight: new Color(244, 246, 240, 255),
  cyanAccent: new Color(46, 198, 214, 255),
  borderDark: new Color(36, 40, 34, 220),
  borderSoft: new Color(190, 196, 180, 190),
};

export interface PhantasmFonts {
  sans: Font | null;
  serif: Font | null;
  serifBold: Font | null;
}

export function createNode(name: string, parent: Node, x = 0, y = 0, w = 100, h = 100): Node {
  const n = new Node(name);
  n.layer = Layers.Enum.UI_2D;
  n.parent = parent;
  const ut = n.addComponent(UITransform);
  ut.setContentSize(w, h);
  n.setPosition(x, y, 0);
  return n;
}

/**
 * Exact anchor-positioned single-line / controlled-width Label helper (never relies on Overflow clamp clipping).
 */
export function createLabel(
  parent: Node,
  text: string,
  x: number,
  y: number,
  w: number,
  h: number,
  fontSize: number,
  color: Color,
  font: Font | null = null,
  align: HorizontalTextAlignment = HorizontalTextAlignment.CENTER,
  bold: boolean = false,
): Label {
  const n = new Node('Label');
  n.layer = Layers.Enum.UI_2D;
  n.parent = parent;
  const ut = n.addComponent(UITransform);
  const safeH = Math.max(h, Math.ceil(fontSize * 1.4));
  ut.setContentSize(w, safeH);

  if (align === HorizontalTextAlignment.LEFT) {
    ut.setAnchorPoint(0, 0.5);
    n.setPosition(x - w * 0.5, y, 0);
  } else if (align === HorizontalTextAlignment.RIGHT) {
    ut.setAnchorPoint(1, 0.5);
    n.setPosition(x + w * 0.5, y, 0);
  } else {
    ut.setAnchorPoint(0.5, 0.5);
    n.setPosition(x, y, 0);
  }

  const lbl = n.addComponent(Label);
  lbl.string = text;
  lbl.fontSize = fontSize;
  lbl.lineHeight = Math.ceil(fontSize * 1.25);
  lbl.color = color;
  lbl.horizontalAlign = align;
  lbl.verticalAlign = VerticalTextAlignment.CENTER;
  lbl.enableWrapText = false;
  lbl.overflow = Label.Overflow.NONE;
  lbl.isBold = bold;
  if (font) {
    lbl.font = font;
  }
  return lbl;
}

export function createWrappedLabel(
  parent: Node,
  text: string,
  x: number,
  y: number,
  w: number,
  h: number,
  fontSize: number,
  color: Color,
  font: Font | null = null,
  align: HorizontalTextAlignment = HorizontalTextAlignment.LEFT,
): Label {
  const n = new Node('WrappedLabel');
  n.layer = Layers.Enum.UI_2D;
  n.parent = parent;
  const ut = n.addComponent(UITransform);
  ut.setContentSize(w, h);
  n.setPosition(x, y, 0);

  const lbl = n.addComponent(Label);
  lbl.string = text;
  lbl.fontSize = fontSize;
  lbl.lineHeight = Math.ceil(fontSize * 1.35);
  lbl.color = color;
  lbl.horizontalAlign = align;
  lbl.verticalAlign = VerticalTextAlignment.CENTER;
  lbl.enableWrapText = true;
  lbl.overflow = Label.Overflow.CLAMP;
  if (font) {
    lbl.font = font;
  }
  return lbl;
}

export function createSprite(
  name: string,
  parent: Node,
  sf: SpriteFrame | null,
  x: number,
  y: number,
  w: number,
  h: number,
  color: Color = Color.WHITE,
): Sprite {
  const n = createNode(name, parent, x, y, w, h);
  const sp = n.addComponent(Sprite);
  sp.sizeMode = Sprite.SizeMode.CUSTOM;
  sp.color = color;
  if (sf) {
    sp.spriteFrame = sf;
  }
  return sp;
}

export function createIcon(
  parent: Node,
  kind: AcidIconKind,
  x: number,
  y: number,
  size: number,
  color: Color,
): AcidIcons {
  const n = createNode(`Icon_${kind}`, parent, x, y, size, size);
  const ic = n.addComponent(AcidIcons);
  ic.drawIcon(kind, size, color);
  return ic;
}

export function attachButton(
  node: Node,
  onClick: () => void,
  onHoverSfx?: () => void,
  pressScale: number = 0.96,
): Button {
  const btn = node.getComponent(Button) ?? node.addComponent(Button);
  btn.transition = Button.Transition.NONE;

  node.on(Node.EventType.MOUSE_ENTER, () => {
    Tween.stopAllByTarget(node);
    tween(node).to(0.1, { scale: new Vec3(1.025, 1.025, 1) }).start();
    onHoverSfx?.();
  });
  node.on(Node.EventType.MOUSE_LEAVE, () => {
    Tween.stopAllByTarget(node);
    tween(node).to(0.12, { scale: new Vec3(1, 1, 1) }).start();
  });
  node.on(Node.EventType.TOUCH_START, () => {
    Tween.stopAllByTarget(node);
    tween(node).to(0.06, { scale: new Vec3(pressScale, pressScale, 1) }).start();
  });
  node.on(Node.EventType.TOUCH_CANCEL, () => {
    Tween.stopAllByTarget(node);
    tween(node).to(0.1, { scale: new Vec3(1, 1, 1) }).start();
  });
  node.on(Button.EventType.CLICK, () => {
    Tween.stopAllByTarget(node);
    tween(node)
      .to(0.06, { scale: new Vec3(1.03, 1.03, 1) })
      .to(0.1, { scale: new Vec3(1, 1, 1) })
      .start();
    onClick();
  });
  return btn;
}

export function createChamferCard(
  name: string,
  parent: Node,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: Color,
  stroke: Color | null = null,
  cutTR = 18,
  cutBL = 18,
): Node {
  const n = createNode(name, parent, x, y, w, h);
  const sh = n.addComponent(AcidShape);
  sh.drawChamferCard(w, h, cutTR, cutBL, fill, stroke, 1.5);
  return n;
}

export function createRoundedCard(
  name: string,
  parent: Node,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  fill: Color,
  stroke: Color | null = null,
): Node {
  const n = createNode(name, parent, x, y, w, h);
  const sh = n.addComponent(AcidShape);
  sh.drawRoundedRect(w, h, radius, fill, stroke, 1.5);
  return n;
}

export function showNodeFade(node: Node, duration = 0.22): void {
  node.active = true;
  const op = node.getComponent(UIOpacity) ?? node.addComponent(UIOpacity);
  Tween.stopAllByTarget(op);
  op.opacity = 0;
  tween(op).to(duration, { opacity: 255 }).start();
}

interface StoredAnimNode extends Node {
  __basePos?: Vec3;
}

/**
 * Staggered slide/pop entrance that always restores from the widget's canonical position
 * so repeated transitions never drift.
 */
export function animatePopIn(
  node: Node,
  delay: number = 0,
  offsetX: number = 0,
  offsetY: number = 0,
  fromScale: number = 1.0,
  duration: number = 0.34,
): void {
  const sn = node as StoredAnimNode;
  if (!sn.__basePos) {
    sn.__basePos = node.position.clone();
  }
  const base = sn.__basePos;
  const op = node.getComponent(UIOpacity) ?? node.addComponent(UIOpacity);

  Tween.stopAllByTarget(node);
  Tween.stopAllByTarget(op);

  node.setPosition(base.x + offsetX, base.y + offsetY, base.z);
  node.setScale(new Vec3(fromScale, fromScale, 1));
  op.opacity = 0;

  const easing = fromScale < 0.96 ? 'backOut' : 'cubicOut';
  tween(node)
    .delay(delay)
    .to(duration, { position: base.clone(), scale: new Vec3(1, 1, 1) }, { easing })
    .start();

  tween(op)
    .delay(delay)
    .to(Math.min(duration, 0.24), { opacity: 255 }, { easing: 'cubicOut' })
    .start();
}

/**
 * Rolls numeric Label values from 0 -> targetVal smoothly on panel entrance.
 */
export function animateCountUp(
  lbl: Label,
  targetVal: number,
  duration: number = 0.55,
  delay: number = 0,
  prefix: string = '',
  suffix: string = '',
): void {
  const counter = { v: 0 };
  lbl.string = `${prefix}0${suffix}`;
  tween(counter)
    .delay(delay)
    .to(
      duration,
      { v: targetVal },
      {
        easing: 'cubicOut',
        onUpdate: () => {
          lbl.string = `${prefix}${Math.round(counter.v)}${suffix}`;
        },
      },
    )
    .call(() => {
      lbl.string = `${prefix}${targetVal}${suffix}`;
    })
    .start();
}

/**
 * Binds CharacterReveal.effect to a Sprite and triggers a 0 -> 1 pixel-sparkle materialization.
 */
export class CharacterRevealFX {
  private _mat: Material | null = null;
  private _anim = { p: 1.0 };

  constructor(sprite: Sprite, effectAsset: EffectAsset | null, gridCols = 28, gridRows = 48) {
    if (effectAsset) {
      this._mat = new Material();
      this._mat.initialize({ effectAsset });
      this._mat.setProperty('revealParams', new Vec4(1.0, 0.0, gridCols, gridRows));
      sprite.customMaterial = this._mat;
    }
  }

  public play(duration: number = 0.58, gridCols = 28, gridRows = 48): void {
    if (!this._mat) return;
    Tween.stopAllByTarget(this._anim);
    this._anim.p = 0.0;
    this._mat.setProperty('revealParams', new Vec4(0.0, 0.0, gridCols, gridRows));
    tween(this._anim)
      .to(
        duration,
        { p: 1.0 },
        {
          easing: 'cubicOut',
          onUpdate: () => {
            this._mat?.setProperty('revealParams', new Vec4(this._anim.p, this._anim.p * 2.0, gridCols, gridRows));
          },
        },
      )
      .call(() => {
        this._mat?.setProperty('revealParams', new Vec4(1.0, 0.0, gridCols, gridRows));
      })
      .start();
  }
}
