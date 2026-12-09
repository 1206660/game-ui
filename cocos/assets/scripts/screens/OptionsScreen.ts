import { _decorator, Color, Component, Graphics, KeyCode, Label, Mask, Node, ScrollView, UITransform, Vec2 } from 'cc';
import { MenuAudioManager } from '../audio/MenuAudioManager';
import { HudMode, MenuScreenId, MenuStateStore, SettingsData, toDisplayPercent } from '../data/MenuDataModels';
import { CornerBrackets } from '../ui/CornerBrackets';
import { SlantedPanel, rgba } from '../ui/SlantedPanel';
import {
    COL_CHARCOAL,
    COL_CRIMSON,
    COL_HAIRLINE,
    COL_TEXT_DARK,
    COL_TEXT_MUTED,
    FontSet,
    createLabelNode,
    createRectBox,
    createSlantedPanelNode,
    createTopHeaderBar,
    createUiNode,
    createVectorIconNode,
    paintRect,
} from '../ui/UIBuilder';
import { VectorIcon, VectorIconType } from '../ui/VectorIcon';

const { ccclass } = _decorator;

interface VolumeRowUI {
    y: number;
    panel: SlantedPanel;
    label: Label;
    segments: Graphics[];
    valueLabel: Label;
}

interface SelectorRowUI {
    y: number;
    panel: SlantedPanel;
    label: Label;
    langBoxGfx: Graphics | null;
    langBadgeText: Label | null;
    centerIcon: VectorIcon | null;
    valueLabel: Label;
}

interface KeyBindingRowUI {
    actionLabel: Label;
    kbBgGfx: Graphics;
    kbBrackets: CornerBrackets;
    keycapText: Label;
    stickIcon: VectorIcon;
    dpadIcon: VectorIcon;
    btnBadgeNode: Node;
    btnBadgeText: Label;
}

export interface OptionsHost {
    openScreen(id: MenuScreenId, snapCursor?: boolean): void;
    setHudMode(mode: HudMode): void;
    notifyCursorImpulse(): void;
    refreshCursorVisibility(): void;
}

@ccclass('OptionsScreen')
export class OptionsScreen extends Component {
    private headerPrimary: Label | null = null;
    private headerSecondary: Label | null = null;

    private tabGeneralLabel: Label | null = null;
    private tabGeneralUnderline: Node | null = null;
    private tabKbLabel: Label | null = null;
    private tabKbUnderline: Node | null = null;

    private generalTabRoot: Node | null = null;
    private volumeRows: VolumeRowUI[] = [];
    private selectorRows: SelectorRowUI[] = [];
    private generalReturnY = -288;
    private generalReturnPanel: SlantedPanel | null = null;
    private generalReturnPrimary: Label | null = null;
    private generalReturnSecondary: Label | null = null;

    private kbTabRoot: Node | null = null;
    private colActionHeader: Label | null = null;
    private colKbHeader: Label | null = null;
    private colGamepadHeader: Label | null = null;
    private kbScrollView: ScrollView | null = null;
    private kbScrollThumbNode: Node | null = null;
    private kbScrollThumbGfx: Graphics | null = null;
    private bindingRows: KeyBindingRowUI[] = [];
    private kbReturnPanel: SlantedPanel | null = null;
    private kbReturnPrimary: Label | null = null;
    private kbReturnSecondary: Label | null = null;
    private kbResetPanel: SlantedPanel | null = null;
    private kbResetPrimary: Label | null = null;
    private kbResetSecondary: Label | null = null;

    private host: OptionsHost | null = null;
    private store: MenuStateStore | null = null;
    private audio: MenuAudioManager | null = null;

    private activeTab = 0; // 0 = General, 1 = Keybindings
    private generalRow = 0; // 0..3 vol, 4..6 sel, 7 return
    private kbRow = 0; // 0..10 bindings, 11 bottom actions
    private kbBottomCol = 0; // 0 RETURN, 1 RESET
    private isRebinding = false;

    public get currentTab(): number {
        return this.activeTab;
    }

    public get showLeftRailCrystal(): boolean {
        return this.activeTab === 0;
    }

    public build(host: OptionsHost, store: MenuStateStore, audio: MenuAudioManager, fonts: FontSet): void {
        this.host = host;
        this.store = store;
        this.audio = audio;

        const hdr = createTopHeaderBar(this.node, fonts, 'OPTIONS', '设置');
        this.headerPrimary = hdr.primaryLabel;
        this.headerSecondary = hdr.secondaryLabel;

        // Top-right tab switcher
        const tGen = this.createTabBtn('TabGeneral', 360, 434, '通用', fonts);
        this.tabGeneralLabel = tGen.label;
        this.tabGeneralUnderline = tGen.underline;
        tGen.node.on(Node.EventType.TOUCH_END, () => this.switchTab(0));

        const tKb = this.createTabBtn('TabKeybindings', 720, 434, '按键绑定', fonts);
        this.tabKbLabel = tKb.label;
        this.tabKbUnderline = tKb.underline;
        tKb.node.on(Node.EventType.TOUCH_END, () => this.switchTab(1));

        // === TAB 1: GENERAL ===
        this.generalTabRoot = createUiNode('GeneralTab', this.node, 0, 0, 1920, 1080);

        const rail = createVectorIconNode('OptionsRail', this.generalTabRoot, -848, 88, 16, 520, VectorIconType.VerticalRailWithTicks, rgba(0.32, 0.36, 0.42, 0.45));
        rail.tickCount = 7;
        rail.redraw();

        const volYs = [320, 246, 172, 98];
        for (let i = 0; i < 4; i++) {
            const panel = createSlantedPanelNode(`VolRow_${i}`, this.generalTabRoot, 66, volYs[i], 1480, 58, 16);
            const lbl = createLabelNode('Label', panel.node, -505, 0, 340, 44, '主音量', fonts.cjk, 24, Label.HorizontalAlign.LEFT, COL_TEXT_DARK);

            const segs: Graphics[] = [];
            for (let b = 0; b < 10; b++) {
                const bx = -205 + b * 70;
                const seg = createRectBox(`Seg_${b}`, panel.node, bx, 0, 62, 18, COL_CRIMSON);
                const rowIdx = i;
                const val = b + 1;
                seg.node.on(Node.EventType.TOUCH_END, () => this.setVolumeFromClick(rowIdx, val));
                segs.push(seg.gfx);
            }

            const valTxt = createLabelNode('Val', panel.node, 590, 0, 180, 44, '10/10  100%', fonts.cjk, 22, Label.HorizontalAlign.RIGHT, COL_TEXT_DARK);
            const rowIdx = i;
            panel.node.on(Node.EventType.MOUSE_ENTER, () => this.selectGeneralRow(rowIdx));

            this.volumeRows.push({
                y: volYs[i],
                panel,
                label: lbl,
                segments: segs,
                valueLabel: valTxt,
            });
        }

        const selYs = [-16, -90, -164];
        for (let i = 0; i < 3; i++) {
            const panel = createSlantedPanelNode(`SelRow_${i}`, this.generalTabRoot, 66, selYs[i], 1480, 58, 16);
            const lbl = createLabelNode('Label', panel.node, -505, 0, 340, 44, '语言', fonts.cjk, 24, Label.HorizontalAlign.LEFT, COL_TEXT_DARK);

            let langBoxGfx: Graphics | null = null;
            let langBadgeText: Label | null = null;
            let centerIcon: VectorIcon | null = null;

            if (i === 0) {
                const box = createUiNode('LangBadge', panel.node, 215, 0, 74, 34);
                langBoxGfx = box.addComponent(Graphics);
                paintRect(langBoxGfx, 74, 34, rgba(0.84, 0.22, 0.27, 0.14), rgba(0.75, 0.25, 0.30, 0.8), 1.4);
                langBadgeText = createLabelNode('Code', box, 0, 0, 68, 30, 'ZH', fonts.serif, 20, Label.HorizontalAlign.CENTER, COL_TEXT_DARK);
            } else if (i === 1) {
                centerIcon = createVectorIconNode('CamIcon', panel.node, 215, 0, 54, 34, VectorIconType.ScreenDot, COL_TEXT_DARK);
                centerIcon.secondaryColor = COL_CRIMSON;
                centerIcon.strokeWidth = 2;
                centerIcon.redraw();
            } else {
                centerIcon = createVectorIconNode('OutlineIcon', panel.node, 215, 0, 36, 36, VectorIconType.DiamondHollow, COL_CRIMSON);
                centerIcon.strokeWidth = 2.6;
                centerIcon.redraw();
            }

            const rowIdx = 4 + i;
            const leftBtn = createLabelNode('LeftArrow', panel.node, 340, 0, 48, 44, '<', fonts.serif, 24, Label.HorizontalAlign.CENTER, COL_TEXT_MUTED);
            leftBtn.node.on(Node.EventType.TOUCH_END, () => {
                this.selectGeneralRow(rowIdx, false);
                this.adjustGeneralRow(-1);
            });

            const valTxt = createLabelNode('Value', panel.node, 505, 0, 240, 44, '简体中文', fonts.cjk, 24, Label.HorizontalAlign.CENTER, COL_TEXT_DARK);

            const rightBtn = createLabelNode('RightArrow', panel.node, 675, 0, 48, 44, '>', fonts.serif, 24, Label.HorizontalAlign.CENTER, COL_TEXT_MUTED);
            rightBtn.node.on(Node.EventType.TOUCH_END, () => {
                this.selectGeneralRow(rowIdx, false);
                this.adjustGeneralRow(1);
            });

            panel.node.on(Node.EventType.MOUSE_ENTER, () => this.selectGeneralRow(rowIdx));

            this.selectorRows.push({
                y: selYs[i],
                panel,
                label: lbl,
                langBoxGfx,
                langBadgeText,
                centerIcon,
                valueLabel: valTxt,
            });
        }

        createRectBox('GeneralBottomLine', this.generalTabRoot, 15, -226, 1580, 1.5, COL_HAIRLINE);

        this.generalReturnPanel = createSlantedPanelNode('GeneralReturnBtn', this.generalTabRoot, -404, this.generalReturnY, 720, 64, 16);
        this.generalReturnPrimary = createLabelNode('Primary', this.generalReturnPanel.node, -175, 0, 240, 44, '← RETURN', fonts.serif, 27, Label.HorizontalAlign.LEFT, COL_TEXT_DARK);
        this.generalReturnSecondary = createLabelNode('Secondary', this.generalReturnPanel.node, 85, 0, 280, 44, '返回主菜单', fonts.cjk, 24, Label.HorizontalAlign.LEFT, COL_TEXT_MUTED);
        this.generalReturnPanel.node.on(Node.EventType.MOUSE_ENTER, () => this.selectGeneralRow(7));
        this.generalReturnPanel.node.on(Node.EventType.TOUCH_END, () => this.returnToMain());

        // === TAB 2: KEYBINDINGS ===
        this.kbTabRoot = createUiNode('KeybindingsTab', this.node, 0, 0, 1920, 1080);

        const th = createRectBox('TableHeader', this.kbTabRoot, 0, 344, 1520, 54, COL_CHARCOAL).node;
        createRectBox('LeftStripe', th, -755, 0, 10, 54, COL_CRIMSON);
        this.colActionHeader = createLabelNode('ColAction', th, -565, 0, 300, 42, '动作', fonts.cjk, 22, Label.HorizontalAlign.LEFT, rgba(1, 1, 1, 1));
        this.colKbHeader = createLabelNode('ColKeyboard', th, -120, 0, 400, 42, '键盘（点击修改）', fonts.cjk, 22, Label.HorizontalAlign.CENTER, rgba(1, 1, 1, 1));
        this.colGamepadHeader = createLabelNode('ColGamepad', th, 440, 0, 480, 42, '手柄（点击修改）', fonts.cjk, 22, Label.HorizontalAlign.CENTER, rgba(1, 1, 1, 1));

        // ScrollView + Mask
        const svNode = createUiNode('ScrollView', this.kbTabRoot, 0, 36, 1520, 536);
        const mask = svNode.addComponent(Mask);
        mask.type = Mask.Type.GRAPHICS_RECT;

        const sv = svNode.addComponent(ScrollView);
        sv.horizontal = false;
        sv.vertical = true;
        sv.inertia = true;
        sv.brake = 0.75;
        sv.bounceDuration = 0.2;
        this.kbScrollView = sv;

        const contentH = 11 * 66;
        const contentNode = createUiNode('Content', svNode, 0, 268, 1520, contentH);
        const contentUt = contentNode.getComponent(UITransform);
        if (contentUt) contentUt.setAnchorPoint(0.5, 1);
        sv.content = contentNode;

        // Custom scrollbar on right
        createRectBox('ScrollTrack', this.kbTabRoot, 786, 36, 10, 536, rgba(0.60, 0.65, 0.70, 0.35));
        const thumb = createRectBox('ScrollThumb', this.kbTabRoot, 786, 110, 10, 380, rgba(0.76, 0.30, 0.35, 0.85));
        this.kbScrollThumbNode = thumb.node;
        this.kbScrollThumbGfx = thumb.gfx;

        svNode.on(ScrollView.EventType.SCROLLING, () => this.updateScrollbarThumb());

        const defaults = MenuStateStore.createDefaultBindings();
        for (let i = 0; i < defaults.length; i++) {
            const ry = -33 - i * 66;
            const rowNode = createUiNode(`BindingRow_${i}`, contentNode, 0, ry, 1520, 56);
            const actionLbl = createLabelNode('ActionLabel', rowNode, -565, 0, 320, 44, defaults[i].labelZh, fonts.cjk, 24, Label.HorizontalAlign.LEFT, COL_TEXT_DARK);

            const kbBox = createRectBox('KeyboardCell', rowNode, -120, 0, 420, 48, rgba(0.38, 0.41, 0.46, 0.90));
            const brNode = createUiNode('Brackets', kbBox.node, 0, 0, 436, 56);
            const kbBr = brNode.addComponent(CornerBrackets);
            kbBr.bracketColor = COL_CRIMSON;
            kbBr.armLength = 14;
            kbBr.thickness = 2.6;
            kbBr.redraw();
            brNode.active = false;

            const keyBadge = createRectBox('Keycap', kbBox.node, 0, 0, 72, 30, rgba(1, 1, 1, 1)).node;
            const keyTxt = createLabelNode('KeyText', keyBadge, 0, 0, 68, 28, defaults[i].keyLabel, fonts.serifBold, 16, Label.HorizontalAlign.CENTER, COL_TEXT_DARK, true);

            const rowIdx = i;
            kbBox.node.on(Node.EventType.MOUSE_ENTER, () => this.selectKbRow(rowIdx));
            kbBox.node.on(Node.EventType.TOUCH_END, () => this.startRebind(rowIdx));

            const gpBox = createRectBox('GamepadCell', rowNode, 440, 0, 610, 48, rgba(0.42, 0.45, 0.50, 0.88)).node;
            const stick = createVectorIconNode('Stick', gpBox, -28, 0, 28, 28, VectorIconType.GamepadStick, rgba(1, 1, 1, 1));
            const dpad = createVectorIconNode('DPad', gpBox, 28, 0, 26, 26, VectorIconType.GamepadDPad, rgba(1, 1, 1, 1));
            dpad.secondaryColor = COL_CRIMSON;

            const btnBadge = createRectBox('BtnBadge', gpBox, 0, 0, 34, 34, rgba(1, 1, 1, 1)).node;
            const btnTxt = createLabelNode('BtnTxt', btnBadge, 0, 0, 34, 32, defaults[i].gamepadStickOrButton, fonts.serifBold, 16, Label.HorizontalAlign.CENTER, COL_TEXT_DARK, true);

            this.bindingRows.push({
                actionLabel: actionLbl,
                kbBgGfx: kbBox.gfx,
                kbBrackets: kbBr,
                keycapText: keyTxt,
                stickIcon: stick,
                dpadIcon: dpad,
                btnBadgeNode: btnBadge,
                btnBadgeText: btnTxt,
            });
        }

        createRectBox('KbBottomLine', this.kbTabRoot, 0, -252, 1520, 1.5, COL_HAIRLINE);

        this.kbReturnPanel = createSlantedPanelNode('KbReturnBtn', this.kbTabRoot, -404, -314, 720, 64, 16);
        this.kbReturnPrimary = createLabelNode('Primary', this.kbReturnPanel.node, -175, 0, 240, 44, '← RETURN', fonts.serif, 27, Label.HorizontalAlign.LEFT, COL_TEXT_DARK);
        this.kbReturnSecondary = createLabelNode('Secondary', this.kbReturnPanel.node, 85, 0, 280, 44, '返回主菜单', fonts.cjk, 24, Label.HorizontalAlign.LEFT, COL_TEXT_MUTED);
        this.kbReturnPanel.node.on(Node.EventType.MOUSE_ENTER, () => { this.kbRow = 11; this.kbBottomCol = 0; this.refreshAll(); });
        this.kbReturnPanel.node.on(Node.EventType.TOUCH_END, () => this.returnToMain());

        this.kbResetPanel = createSlantedPanelNode('KbResetBtn', this.kbTabRoot, 404, -314, 720, 64, 16);
        this.kbResetPrimary = createLabelNode('Primary', this.kbResetPanel.node, -175, 0, 240, 44, '◇ RESET', fonts.serif, 27, Label.HorizontalAlign.LEFT, COL_TEXT_DARK);
        this.kbResetSecondary = createLabelNode('Secondary', this.kbResetPanel.node, 95, 0, 300, 44, '恢复默认按键', fonts.cjk, 24, Label.HorizontalAlign.LEFT, COL_TEXT_MUTED);
        this.kbResetPanel.node.on(Node.EventType.MOUSE_ENTER, () => { this.kbRow = 11; this.kbBottomCol = 1; this.refreshAll(); });
        this.kbResetPanel.node.on(Node.EventType.TOUCH_END, () => this.resetBindings());

        this.kbTabRoot.active = false;
        this.store.onDataChanged(() => {
            if (this.node.activeInHierarchy) this.refreshAll();
        });
    }

    private createTabBtn(
        name: string,
        x: number,
        y: number,
        title: string,
        fonts: FontSet
    ): { node: Node; label: Label; underline: Node } {
        const node = createUiNode(name, this.node, x, y, 240, 54);
        const label = createLabelNode('TabLabel', node, 0, 4, 220, 44, title, fonts.cjk, 24, Label.HorizontalAlign.CENTER, COL_TEXT_DARK);
        const underline = createRectBox('Underline', node, 0, -22, 200, 3.5, COL_CRIMSON).node;
        return { node, label, underline };
    }

    public onShow(): void {
        this.activeTab = 0;
        this.generalRow = 0;
        this.kbRow = 0;
        this.isRebinding = false;
        this.refreshAll();
    }

    public setTabImmediate(tabIndex: number, selectedRow = 0): void {
        this.activeTab = Math.max(0, Math.min(1, tabIndex));
        if (this.activeTab === 0) this.generalRow = Math.max(0, Math.min(7, selectedRow));
        else this.kbRow = Math.max(0, Math.min(11, selectedRow));
        this.isRebinding = false;
        this.refreshAll();
    }

    public getSelectedRowY(): number {
        if (this.activeTab !== 0) return 0;
        if (this.generalRow >= 0 && this.generalRow < 4) return this.volumeRows[this.generalRow].y;
        if (this.generalRow >= 4 && this.generalRow < 7) return this.selectorRows[this.generalRow - 4].y;
        return this.generalReturnY;
    }

    public handleKeyDown(keyCode: KeyCode): void {
        if (!this.store) return;

        if (this.isRebinding) {
            if (keyCode === KeyCode.ESCAPE) {
                this.isRebinding = false;
                this.audio?.playCancel();
                this.refreshAll();
                return;
            }
            const label = this.formatKeyCode(keyCode);
            if (label && this.kbRow >= 0 && this.kbRow < this.store.data.bindings.length) {
                this.store.data.bindings[this.kbRow].keyLabel = label;
                this.store.save();
                this.isRebinding = false;
                this.audio?.playConfirm();
                this.refreshAll();
            }
            return;
        }

        if (keyCode === KeyCode.ESCAPE) {
            this.returnToMain();
            return;
        }

        if (keyCode === KeyCode.KEY_Q || keyCode === KeyCode.TAB) {
            this.switchTab(this.activeTab === 0 ? 1 : 0);
            return;
        }

        if (this.activeTab === 0) this.handleGeneralKey(keyCode);
        else this.handleKbKey(keyCode);
    }

    private handleGeneralKey(keyCode: KeyCode): void {
        let dy = 0;
        if (keyCode === KeyCode.ARROW_DOWN || keyCode === KeyCode.KEY_S) dy = 1;
        else if (keyCode === KeyCode.ARROW_UP || keyCode === KeyCode.KEY_W) dy = -1;
        if (dy !== 0) this.selectGeneralRow((this.generalRow + dy + 8) % 8);

        let dx = 0;
        if (keyCode === KeyCode.ARROW_RIGHT || keyCode === KeyCode.KEY_D) dx = 1;
        else if (keyCode === KeyCode.ARROW_LEFT || keyCode === KeyCode.KEY_A) dx = -1;
        if (dx !== 0 && this.generalRow < 7) this.adjustGeneralRow(dx);

        if (this.generalRow === 7 && (keyCode === KeyCode.ENTER || keyCode === KeyCode.NUM_ENTER || keyCode === KeyCode.SPACE)) {
            this.returnToMain();
        }
    }

    private handleKbKey(keyCode: KeyCode): void {
        let dy = 0;
        if (keyCode === KeyCode.ARROW_DOWN || keyCode === KeyCode.KEY_S) dy = 1;
        else if (keyCode === KeyCode.ARROW_UP || keyCode === KeyCode.KEY_W) dy = -1;
        if (dy !== 0) {
            this.selectKbRow((this.kbRow + dy + 12) % 12);
            this.ensureKbRowVisible();
        }

        if (this.kbRow === 11) {
            if (keyCode === KeyCode.ARROW_LEFT || keyCode === KeyCode.KEY_A) {
                this.kbBottomCol = 0;
                this.audio?.playHover();
                this.refreshAll();
            } else if (keyCode === KeyCode.ARROW_RIGHT || keyCode === KeyCode.KEY_D) {
                this.kbBottomCol = 1;
                this.audio?.playHover();
                this.refreshAll();
            }
        }

        if (keyCode === KeyCode.ENTER || keyCode === KeyCode.NUM_ENTER || keyCode === KeyCode.SPACE) {
            if (this.kbRow < 11) this.startRebind(this.kbRow);
            else if (this.kbBottomCol === 0) this.returnToMain();
            else this.resetBindings();
        }
    }

    private switchTab(tabIdx: number): void {
        if (this.activeTab === tabIdx) return;
        this.activeTab = tabIdx;
        this.isRebinding = false;
        this.audio?.playTab();
        this.host?.notifyCursorImpulse();
        this.refreshAll();
        this.host?.refreshCursorVisibility();
    }

    private selectGeneralRow(row: number, playSound = true): void {
        if (this.generalRow === row) return;
        this.generalRow = row;
        if (playSound) this.audio?.playHover();
        this.host?.notifyCursorImpulse();
        this.refreshAll();
    }

    private selectKbRow(row: number): void {
        if (this.kbRow === row) return;
        this.kbRow = row;
        this.audio?.playHover();
        this.refreshAll();
    }

    private setVolumeFromClick(rowIdx: number, val: number): void {
        if (!this.store) return;
        this.generalRow = rowIdx;
        const s = this.store.data.settings;
        const cur = this.getVol(s, rowIdx);
        const next = (cur === val && val === 1) ? 0 : val;
        this.setVol(s, rowIdx, next);
        this.audio?.playSlider();
        this.store.notifySettingsChanged();
        this.refreshAll();
    }

    private adjustGeneralRow(delta: number): void {
        if (!this.store) return;
        const s = this.store.data.settings;
        if (this.generalRow < 4) {
            const cur = this.getVol(s, this.generalRow);
            const next = Math.max(0, Math.min(10, cur + delta));
            if (next !== cur) {
                this.setVol(s, this.generalRow, next);
                this.audio?.playSlider();
                this.store.notifySettingsChanged();
            }
        } else if (this.generalRow === 4) {
            s.language = (s.language + 1) % 2;
            this.audio?.playTab();
            this.store.notifySettingsChanged();
            this.store.notifyDataChanged();
        } else if (this.generalRow === 5) {
            s.cameraFeedback = (s.cameraFeedback + delta + 4) % 4;
            this.audio?.playSlider();
            this.store.notifySettingsChanged();
        } else if (this.generalRow === 6) {
            s.characterOutline = !s.characterOutline;
            this.audio?.playSlider();
            this.store.notifySettingsChanged();
        }
        this.refreshAll();
    }

    private startRebind(rowIdx: number): void {
        this.kbRow = rowIdx;
        this.isRebinding = true;
        this.audio?.playConfirm();
        this.refreshAll();
    }

    private resetBindings(): void {
        this.audio?.playConfirm();
        this.store?.resetKeybindingsToDefaults();
        this.refreshAll();
    }

    private returnToMain(): void {
        this.audio?.playCancel();
        this.host?.openScreen(MenuScreenId.MainMenu);
    }

    private ensureKbRowVisible(): void {
        if (!this.kbScrollView || this.kbRow >= 11) return;
        const maxOffset = Math.max(1, 11 * 66 - 536);
        const rowTop = this.kbRow * 66;
        const offsetY = Math.max(0, Math.min(maxOffset, rowTop - 180));
        this.kbScrollView.scrollToOffset(new Vec2(0, offsetY), 0.12);
        this.updateScrollbarThumb();
    }

    private updateScrollbarThumb(): void {
        if (!this.kbScrollView || !this.kbScrollThumbNode || !this.kbScrollThumbGfx) return;
        const viewH = 536;
        const contentH = 11 * 66;
        const ratio = Math.min(1, viewH / contentH);
        const thumbH = Math.max(60, viewH * ratio);
        const maxScroll = Math.max(1, contentH - viewH);
        const offset = Math.max(0, Math.min(maxScroll, this.kbScrollView.getScrollOffset().y));
        const t = offset / maxScroll;
        const topY = 36 + viewH * 0.5 - thumbH * 0.5;
        const botY = 36 - viewH * 0.5 + thumbH * 0.5;
        const y = topY + (botY - topY) * t;
        this.kbScrollThumbNode.setPosition(786, y, 0);
        paintRect(this.kbScrollThumbGfx, 10, thumbH, rgba(0.76, 0.30, 0.35, 0.85));
    }

    public refreshAll(): void {
        if (!this.store) return;
        const zh = this.store.isZh;
        const s = this.store.data.settings;

        if (this.headerPrimary) this.headerPrimary.string = 'OPTIONS';
        if (this.headerSecondary) this.headerSecondary.string = zh ? '设置' : 'Settings';

        if (this.tabGeneralLabel) {
            this.tabGeneralLabel.string = zh ? '通用' : 'General';
            this.tabGeneralLabel.color = this.activeTab === 0 ? COL_TEXT_DARK : rgba(0.45, 0.49, 0.54, 1);
        }
        if (this.tabKbLabel) {
            this.tabKbLabel.string = zh ? '按键绑定' : 'Keybindings';
            this.tabKbLabel.color = this.activeTab === 1 ? COL_TEXT_DARK : rgba(0.45, 0.49, 0.54, 1);
        }
        if (this.tabGeneralUnderline) this.tabGeneralUnderline.active = this.activeTab === 0;
        if (this.tabKbUnderline) this.tabKbUnderline.active = this.activeTab === 1;

        if (this.generalTabRoot) this.generalTabRoot.active = this.activeTab === 0;
        if (this.kbTabRoot) this.kbTabRoot.active = this.activeTab === 1;

        if (this.activeTab === 0) {
            this.refreshGeneralTab(zh, s);
            this.host?.setHudMode(HudMode.OptionsGeneral);
        } else {
            this.refreshKbTab(zh);
            this.updateScrollbarThumb();
            this.host?.setHudMode(HudMode.OptionsKeybindings);
        }
    }

    private refreshGeneralTab(zh: boolean, s: SettingsData): void {
        const volLabels = zh
            ? ['主音量', '音乐 (BGM)', '音效 (SFX)', '界面 (UI)']
            : ['Master Volume', 'Music (BGM)', 'Effects (SFX)', 'Interface (UI)'];

        for (let i = 0; i < this.volumeRows.length; i++) {
            const row = this.volumeRows[i];
            const selected = this.generalRow === i;
            const val = this.getVol(s, i);
            const pct = toDisplayPercent(val);

            this.styleOptionPanel(row.panel, selected);
            row.label.string = volLabels[i];
            row.label.color = selected ? rgba(1, 1, 1, 1) : rgba(0.18, 0.20, 0.24, 1);
            row.valueLabel.string = `${val}/10  ${pct}%`;
            row.valueLabel.color = selected ? rgba(1, 1, 1, 1) : rgba(0.18, 0.20, 0.24, 1);

            for (let b = 0; b < row.segments.length; b++) {
                const filled = b < val;
                const col = filled
                    ? rgba(0.80, 0.14, 0.18, 1)
                    : (selected ? rgba(0.32, 0.35, 0.40, 0.85) : rgba(0.76, 0.79, 0.83, 0.85));
                paintRect(row.segments[b], 62, 18, col);
            }
        }

        const selLabels = zh
            ? ['语言', '镜头反馈', '人物描边']
            : ['Language', 'Camera Feedback', 'Character Outline'];
        const selVals = [
            this.store!.getLanguageDisplay(),
            this.store!.getCameraFeedbackDisplay(),
            this.store!.getOutlineDisplay(),
        ];

        for (let i = 0; i < this.selectorRows.length; i++) {
            const row = this.selectorRows[i];
            const selected = this.generalRow === 4 + i;
            this.styleOptionPanel(row.panel, selected);

            const fg = selected ? rgba(1, 1, 1, 1) : rgba(0.18, 0.20, 0.24, 1);
            row.label.string = selLabels[i];
            row.label.color = fg;
            row.valueLabel.string = selVals[i];
            row.valueLabel.color = fg;

            if (row.langBadgeText) {
                row.langBadgeText.string = this.store!.isZh ? 'ZH' : 'EN';
                row.langBadgeText.color = fg;
            }
            if (row.centerIcon) {
                if (i === 1) {
                    row.centerIcon.iconColor = selected ? rgba(1, 1, 1, 1) : rgba(0.22, 0.25, 0.30, 1);
                } else if (i === 2) {
                    row.centerIcon.iconColor = s.characterOutline ? rgba(0.80, 0.18, 0.24, 1) : rgba(0.45, 0.49, 0.54, 0.8);
                }
                row.centerIcon.redraw();
            }
        }

        if (this.generalReturnPanel && this.generalReturnPrimary && this.generalReturnSecondary) {
            const retSel = this.generalRow === 7;
            this.styleOptionPanel(this.generalReturnPanel, retSel);
            this.generalReturnPrimary.string = '← RETURN';
            this.generalReturnPrimary.color = retSel ? rgba(1, 1, 1, 1) : COL_TEXT_DARK;
            this.generalReturnSecondary.string = zh ? '返回主菜单' : 'Main Menu';
            this.generalReturnSecondary.color = retSel ? rgba(0.88, 0.91, 0.94, 1) : COL_TEXT_MUTED;
        }
    }

    private refreshKbTab(zh: boolean): void {
        if (this.colActionHeader) this.colActionHeader.string = zh ? '动作' : 'Action';
        if (this.colKbHeader) this.colKbHeader.string = zh ? '键盘（点击修改）' : 'Keyboard (Click to Rebind)';
        if (this.colGamepadHeader) this.colGamepadHeader.string = zh ? '手柄（点击修改）' : 'Gamepad';

        const list = this.store!.data.bindings;
        for (let i = 0; i < this.bindingRows.length && i < list.length; i++) {
            const row = this.bindingRows[i];
            const entry = list[i];
            const focused = this.kbRow === i;

            row.actionLabel.string = zh ? entry.labelZh : entry.labelEn;
            paintRect(row.kbBgGfx, 420, 48, focused ? rgba(0.08, 0.10, 0.13, 0.96) : rgba(0.38, 0.41, 0.46, 0.90));
            row.kbBrackets.node.active = focused;
            if (focused) row.kbBrackets.redraw();

            row.keycapText.string = focused && this.isRebinding ? (zh ? '按键' : '...') : entry.keyLabel;

            if (entry.hasDPad) {
                row.stickIcon.node.active = true;
                row.stickIcon.dpadHighlightDir = entry.dpadDirection;
                row.stickIcon.redraw();
                row.dpadIcon.node.active = true;
                row.dpadIcon.dpadHighlightDir = entry.dpadDirection;
                row.dpadIcon.redraw();
                row.btnBadgeNode.active = false;
            } else {
                row.stickIcon.node.active = false;
                row.dpadIcon.node.active = false;
                row.btnBadgeNode.active = true;
                row.btnBadgeText.string = entry.gamepadStickOrButton;
            }
        }

        if (this.kbReturnPanel && this.kbReturnPrimary && this.kbReturnSecondary) {
            const retSel = this.kbRow === 11 && this.kbBottomCol === 0;
            this.styleOptionPanel(this.kbReturnPanel, retSel);
            this.kbReturnPrimary.string = '← RETURN';
            this.kbReturnPrimary.color = retSel ? rgba(1, 1, 1, 1) : COL_TEXT_DARK;
            this.kbReturnSecondary.string = zh ? '返回主菜单' : 'Main Menu';
            this.kbReturnSecondary.color = retSel ? rgba(0.88, 0.91, 0.94, 1) : COL_TEXT_MUTED;
        }

        if (this.kbResetPanel && this.kbResetPrimary && this.kbResetSecondary) {
            const resSel = this.kbRow === 11 && this.kbBottomCol === 1;
            this.styleOptionPanel(this.kbResetPanel, resSel);
            this.kbResetPrimary.string = '◇ RESET';
            this.kbResetPrimary.color = resSel ? rgba(1, 1, 1, 1) : COL_TEXT_DARK;
            this.kbResetSecondary.string = zh ? '恢复默认按键' : 'Reset Defaults';
            this.kbResetSecondary.color = resSel ? rgba(0.88, 0.91, 0.94, 1) : COL_TEXT_MUTED;
        }
    }

    private styleOptionPanel(panel: SlantedPanel, selected: boolean): void {
        panel.useGradient = true;
        if (selected) {
            panel.fillColor = rgba(0.13, 0.15, 0.18, 0.95);
            panel.gradientRightColor = rgba(0.20, 0.23, 0.28, 0.94);
            panel.borderColor = rgba(0.82, 0.22, 0.27, 1);
            panel.borderWidth = 1.8;
            panel.shadowEnabled = true;
            panel.shadowColor = rgba(0.78, 0.18, 0.24, 0.85);
            panel.shadowOffset = new Vec2(6, -5);
        } else {
            panel.fillColor = rgba(0.91, 0.93, 0.95, 0.88);
            panel.gradientRightColor = rgba(0.85, 0.88, 0.91, 0.84);
            panel.borderColor = rgba(0.68, 0.72, 0.77, 0.65);
            panel.borderWidth = 1.2;
            panel.shadowEnabled = false;
        }
        panel.redraw();
    }

    private getVol(s: SettingsData, idx: number): number {
        if (idx === 0) return s.masterVol;
        if (idx === 1) return s.bgmVol;
        if (idx === 2) return s.sfxVol;
        return s.uiVol;
    }

    private setVol(s: SettingsData, idx: number, val: number): void {
        if (idx === 0) s.masterVol = val;
        else if (idx === 1) s.bgmVol = val;
        else if (idx === 2) s.sfxVol = val;
        else s.uiVol = val;
    }

    private formatKeyCode(kc: KeyCode): string | null {
        if (kc >= KeyCode.KEY_A && kc <= KeyCode.KEY_Z) {
            return String.fromCharCode(65 + (kc - KeyCode.KEY_A));
        }
        if (kc >= KeyCode.DIGIT_0 && kc <= KeyCode.DIGIT_9) {
            return String.fromCharCode(48 + (kc - KeyCode.DIGIT_0));
        }
        switch (kc) {
            case KeyCode.SPACE: return 'SPACE';
            case KeyCode.SHIFT_LEFT:
            case KeyCode.SHIFT_RIGHT: return 'SHIFT';
            case KeyCode.CTRL_LEFT:
            case KeyCode.CTRL_RIGHT: return 'CTRL';
            case KeyCode.ALT_LEFT:
            case KeyCode.ALT_RIGHT: return 'ALT';
            case KeyCode.TAB: return 'TAB';
            case KeyCode.ENTER:
            case KeyCode.NUM_ENTER: return 'ENTER';
            case KeyCode.ARROW_UP: return 'UP';
            case KeyCode.ARROW_DOWN: return 'DOWN';
            case KeyCode.ARROW_LEFT: return 'LEFT';
            case KeyCode.ARROW_RIGHT: return 'RIGHT';
            default: return null;
        }
    }
}
