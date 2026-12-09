import { Color, Font, Graphics, HorizontalTextAlignment, Label, Layers, Node, UITransform } from 'cc';
import { SlantedPanel, rgba } from './SlantedPanel';
import { VectorIcon, VectorIconType } from './VectorIcon';

export const COL_TEXT_DARK = rgba(0.14, 0.16, 0.20, 1);
export const COL_TEXT_MUTED = rgba(0.32, 0.36, 0.42, 1);
export const COL_CRIMSON = rgba(0.79, 0.16, 0.21, 1);
export const COL_CHARCOAL = rgba(0.15, 0.18, 0.22, 0.96);
export const COL_HAIRLINE = rgba(0.45, 0.50, 0.56, 0.48);

export interface FontSet {
    serif: Font | null;
    serifBold: Font | null;
    cjk: Font | null;
}

export function createUiNode(name: string, parent: Node, x: number, y: number, w: number, h: number): Node {
    const n = new Node(name);
    n.layer = Layers.Enum.UI_2D;
    n.setParent(parent);
    n.setPosition(x, y, 0);
    const ut = n.addComponent(UITransform);
    ut.setContentSize(w, h);
    return n;
}

export function createRectBox(
    name: string,
    parent: Node,
    x: number,
    y: number,
    w: number,
    h: number,
    col: Color
): { node: Node; gfx: Graphics } {
    const node = createUiNode(name, parent, x, y, w, h);
    const gfx = node.addComponent(Graphics);
    paintRect(gfx, w, h, col);
    return { node, gfx };
}

export function paintRect(gfx: Graphics, w: number, h: number, col: Color, borderCol?: Color, borderW = 1.5): void {
    gfx.clear();
    if (col.a > 0) {
        gfx.fillColor = col;
        gfx.rect(-w * 0.5, -h * 0.5, w, h);
        gfx.fill();
    }
    if (borderCol && borderCol.a > 0) {
        gfx.strokeColor = borderCol;
        gfx.lineWidth = borderW;
        gfx.rect(-w * 0.5, -h * 0.5, w, h);
        gfx.stroke();
    }
}

export function createLabelNode(
    name: string,
    parent: Node,
    x: number,
    y: number,
    w: number,
    h: number,
    text: string,
    font: Font | null,
    fontSize: number,
    alignH: HorizontalTextAlignment,
    col: Color,
    isBold = false
): Label {
    const safeH = Math.max(h, Math.ceil(fontSize * 1.4));
    const n = createUiNode(name, parent, x, y, w, safeH);
    const lbl = n.addComponent(Label);
    lbl.string = text;
    if (font) {
        lbl.font = font;
        lbl.useSystemFont = false;
    } else {
        lbl.useSystemFont = true;
    }
    lbl.fontSize = fontSize;
    lbl.lineHeight = Math.round(fontSize * 1.25);
    lbl.horizontalAlign = alignH;
    lbl.verticalAlign = Label.VerticalAlign.CENTER;
    lbl.enableWrapText = false;
    lbl.overflow = Label.Overflow.NONE;
    lbl.color = new Color(col.r, col.g, col.b, col.a);
    lbl.isBold = isBold;

    const ut = n.getComponent(UITransform);
    if (ut) {
        if (alignH === HorizontalTextAlignment.LEFT) {
            ut.setAnchorPoint(0, 0.5);
            n.setPosition(x - w * 0.5, y, 0);
        } else if (alignH === HorizontalTextAlignment.RIGHT) {
            ut.setAnchorPoint(1, 0.5);
            n.setPosition(x + w * 0.5, y, 0);
        } else {
            ut.setAnchorPoint(0.5, 0.5);
            n.setPosition(x, y, 0);
        }
    }
    return lbl;
}

export function createSlantedPanelNode(
    name: string,
    parent: Node,
    x: number,
    y: number,
    w: number,
    h: number,
    slantPixels = 16
): SlantedPanel {
    const n = createUiNode(name, parent, x, y, w, h);
    const p = n.addComponent(SlantedPanel);
    p.slantPixels = slantPixels;
    p.redraw();
    return p;
}

export function createVectorIconNode(
    name: string,
    parent: Node,
    x: number,
    y: number,
    w: number,
    h: number,
    type: VectorIconType,
    col: Color
): VectorIcon {
    const n = createUiNode(name, parent, x, y, w, h);
    const ic = n.addComponent(VectorIcon);
    ic.iconType = type;
    ic.iconColor = col;
    ic.redraw();
    return ic;
}

export function createTopHeaderBar(
    parent: Node,
    fonts: FontSet,
    primary: string,
    secondary: string
): { primaryLabel: Label; secondaryLabel: Label } {
    const bar = createRectBox('HeaderBar', parent, -545, 444, 830, 64, COL_CHARCOAL).node;
    createRectBox('LeftStripe', bar, -410, 0, 10, 64, COL_CRIMSON);
    const primaryLabel = createLabelNode(
        'HeaderPrimary', bar, -215, 0, 310, 48, primary, fonts.serif, 34, Label.HorizontalAlign.LEFT, rgba(1, 1, 1, 1)
    );
    const secondaryLabel = createLabelNode(
        'HeaderSecondary', bar, 75, 0, 220, 42, secondary, fonts.cjk, 25, Label.HorizontalAlign.LEFT, rgba(0.84, 0.87, 0.90, 1)
    );
    createRectBox('HeaderRule', parent, 375, 412, 1010, 1.5, COL_HAIRLINE);
    return { primaryLabel, secondaryLabel };
}
