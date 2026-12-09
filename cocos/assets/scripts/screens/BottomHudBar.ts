import { _decorator, Component, Label, Layout, Node, UITransform } from 'cc';
import { HudMode } from '../data/MenuDataModels';
import { rgba } from '../ui/SlantedPanel';
import { SpectrumVisualizer } from '../ui/SpectrumVisualizer';
import {
    COL_CRIMSON,
    COL_HAIRLINE,
    COL_TEXT_DARK,
    COL_TEXT_MUTED,
    FontSet,
    createLabelNode,
    createRectBox,
    createUiNode,
    createVectorIconNode,
} from '../ui/UIBuilder';
import { VectorIcon, VectorIconType } from '../ui/VectorIcon';

const { ccclass } = _decorator;

interface HintSlot {
    root: Node;
    k1Box: Node;
    k1Text: Label;
    k1Icon: VectorIcon;
    k2Box: Node;
    k2Text: Label;
    k2Icon: VectorIcon;
    actionLabel: Label;
}

interface HintDesc {
    icon1: number;
    icon2: number;
    text1: string | null;
    text2: string | null;
    label: string;
}

const ICON_UP = 0;
const ICON_DOWN = 1;
const ICON_LEFT = 2;
const ICON_RIGHT = 3;
const ICON_ENTER = 4;

@ccclass('BottomHudBar')
export class BottomHudBar extends Component {
    public spectrumVisualizer: SpectrumVisualizer | null = null;
    private trackTitleLabel: Label | null = null;
    private hintSlots: HintSlot[] = [];

    public build(fonts: FontSet): void {
        createRectBox('BottomHairline', this.node, 0, 34, 1780, 1.2, COL_HAIRLINE);

        createVectorIconNode('HudDiamondGrey', this.node, -888, -14, 10, 10, VectorIconType.DiamondFilled, rgba(0.55, 0.59, 0.64, 0.85));
        createVectorIconNode('HudDiamondRed', this.node, -862, -14, 16, 16, VectorIconType.DiamondFilled, COL_CRIMSON);
        createVectorIconNode('HudNote', this.node, -824, -14, 16, 18, VectorIconType.MusicNote, COL_TEXT_MUTED);

        this.trackTitleLabel = createLabelNode(
            'TrackTitle', this.node, -695, -14, 230, 32, 'First Light Particles', fonts.serif, 21, Label.HorizontalAlign.LEFT, COL_TEXT_MUTED
        );

        const specNode = createUiNode('Spectrum', this.node, -470, -14, 180, 24);
        this.spectrumVisualizer = specNode.addComponent(SpectrumVisualizer);
        this.spectrumVisualizer.applySnapshot(0.55);

        // Right-aligned hints container
        const hintsContainer = createUiNode('BottomRightHints', this.node, 540, -14, 720, 40);
        const layout = hintsContainer.addComponent(Layout);
        layout.type = Layout.Type.HORIZONTAL;
        layout.resizeMode = Layout.ResizeMode.NONE;
        layout.horizontalDirection = Layout.HorizontalDirection.LEFT_TO_RIGHT;
        layout.spacingX = 22;

        for (let i = 0; i < 4; i++) {
            const slotRoot = createUiNode(`HintSlot_${i}`, hintsContainer, 0, 0, 155, 34);
            const itemLayout = slotRoot.addComponent(Layout);
            itemLayout.type = Layout.Type.HORIZONTAL;
            itemLayout.resizeMode = Layout.ResizeMode.NONE;
            itemLayout.spacingX = 6;

            const k1 = this.createKeycapBox('Keycap1', slotRoot, fonts);
            const k2 = this.createKeycapBox('Keycap2', slotRoot, fonts);
            const lbl = createLabelNode('ActionLabel', slotRoot, 0, 0, 86, 30, '选择', fonts.cjk, 20, Label.HorizontalAlign.LEFT, COL_TEXT_DARK);

            this.hintSlots.push({
                root: slotRoot,
                k1Box: k1.box,
                k1Text: k1.txt,
                k1Icon: k1.icon,
                k2Box: k2.box,
                k2Text: k2.txt,
                k2Icon: k2.icon,
                actionLabel: lbl,
            });
        }
    }

    private createKeycapBox(name: string, parent: Node, fonts: FontSet): { box: Node; txt: Label; icon: VectorIcon } {
        const box = createRectBox(name, parent, 0, 0, 30, 26, rgba(0.11, 0.13, 0.17, 0.96)).node;
        const txt = createLabelNode('Txt', box, 0, 0, 28, 24, 'ESC', fonts.serifBold, 11, Label.HorizontalAlign.CENTER, rgba(1, 1, 1, 1), true);
        const icon = createVectorIconNode('Icon', box, 0, 0, 14, 14, VectorIconType.ArrowUp, rgba(1, 1, 1, 1));
        icon.strokeWidth = 2;
        icon.redraw();
        return { box, txt, icon };
    }

    public setMode(mode: HudMode, isZh: boolean): void {
        if (this.trackTitleLabel) {
            this.trackTitleLabel.string = 'First Light Particles';
        }

        let descs: HintDesc[] = [];
        switch (mode) {
            case HudMode.MainMenu:
                descs = [
                    this.hint(ICON_UP, ICON_DOWN, null, null, isZh ? '选择' : 'Select'),
                    this.hint(ICON_ENTER, -1, null, null, isZh ? '确认' : 'Confirm'),
                ];
                break;
            case HudMode.LoadSlots:
                descs = [
                    this.hint(ICON_UP, ICON_DOWN, null, null, isZh ? '选槽位' : 'Slot'),
                    this.hint(ICON_RIGHT, -1, null, null, isZh ? '操作' : 'Action'),
                    this.hint(ICON_ENTER, -1, null, null, isZh ? '选择槽位' : 'Choose'),
                    this.hint(-1, -1, 'ESC', null, isZh ? '返回' : 'Return'),
                ];
                break;
            case HudMode.LoadActions:
                descs = [
                    this.hint(ICON_LEFT, ICON_RIGHT, null, null, isZh ? '切操作' : 'Switch'),
                    this.hint(ICON_ENTER, -1, null, null, isZh ? '执行' : 'Execute'),
                    this.hint(-1, -1, 'ESC', null, isZh ? '重选槽位' : 'Slots'),
                ];
                break;
            case HudMode.OptionsGeneral:
                descs = [
                    this.hint(ICON_UP, ICON_DOWN, null, null, isZh ? '选行' : 'Row'),
                    this.hint(ICON_LEFT, ICON_RIGHT, null, null, isZh ? '调节' : 'Adjust'),
                    this.hint(-1, -1, 'Q', 'TAB', isZh ? '切页' : 'Tab'),
                    this.hint(-1, -1, 'ESC', null, isZh ? '返回' : 'Return'),
                ];
                break;
            case HudMode.OptionsKeybindings:
                descs = [
                    this.hint(ICON_UP, ICON_DOWN, null, null, isZh ? '选行' : 'Row'),
                    this.hint(-1, -1, 'Q', 'TAB', isZh ? '切页' : 'Tab'),
                    this.hint(ICON_ENTER, -1, null, null, isZh ? '修改' : 'Rebind'),
                    this.hint(-1, -1, 'ESC', null, isZh ? '返回' : 'Return'),
                ];
                break;
        }

        // Right-justify active hints in the 4 slots
        const offset = this.hintSlots.length - descs.length;
        for (let i = 0; i < this.hintSlots.length; i++) {
            const slot = this.hintSlots[i];
            const di = i - offset;
            if (di < 0) {
                slot.root.active = false;
                continue;
            }
            slot.root.active = true;
            const d = descs[di];
            this.configKeycap(slot.k1Box, slot.k1Text, slot.k1Icon, d.icon1, d.text1);
            this.configKeycap(slot.k2Box, slot.k2Text, slot.k2Icon, d.icon2, d.text2);
            slot.actionLabel.string = d.label;

            const boxCount = (d.icon1 >= 0 || d.text1 ? 1 : 0) + (d.icon2 >= 0 || d.text2 ? 1 : 0);
            const ut = slot.root.getComponent(UITransform);
            if (ut) ut.width = boxCount * 36 + 86;
        }
    }

    private hint(icon1: number, icon2: number, text1: string | null, text2: string | null, label: string): HintDesc {
        return { icon1, icon2, text1, text2, label };
    }

    private configKeycap(box: Node, txt: Label, icon: VectorIcon, iconId: number, label: string | null): void {
        const active = iconId >= 0 || (label !== null && label.length > 0);
        box.active = active;
        if (!active) return;

        if (iconId >= 0) {
            txt.node.active = false;
            icon.node.active = true;
            icon.iconType = this.mapIcon(iconId);
            icon.redraw();
        } else {
            icon.node.active = false;
            txt.node.active = true;
            txt.string = label || '';
        }
    }

    private mapIcon(id: number): VectorIconType {
        switch (id) {
            case ICON_UP: return VectorIconType.ArrowUp;
            case ICON_DOWN: return VectorIconType.ArrowDown;
            case ICON_LEFT: return VectorIconType.ArrowLeft;
            case ICON_RIGHT: return VectorIconType.ArrowRight;
            default: return VectorIconType.EnterGlyph;
        }
    }
}
