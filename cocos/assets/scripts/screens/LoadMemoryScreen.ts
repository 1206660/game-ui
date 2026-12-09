import { _decorator, Color, Component, Graphics, KeyCode, Label, Node, Vec2 } from 'cc';
import { MenuAudioManager } from '../audio/MenuAudioManager';
import { HudMode, MenuScreenId, MenuStateStore, getSlotLocation, getSlotTag } from '../data/MenuDataModels';
import { CornerBrackets } from '../ui/CornerBrackets';
import { Crystal3DCanvas, CrystalVisualState } from '../ui/Crystal3DCanvas';
import { SlantedPanel, rgba } from '../ui/SlantedPanel';
import {
    COL_CHARCOAL,
    COL_CRIMSON,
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
import { WaveMode, WaveformView } from '../ui/WaveformView';

const { ccclass } = _decorator;

interface SlotButtonItem {
    y: number;
    panel: SlantedPanel;
    arrowIcon: VectorIcon;
    codeLabel: Label;
    locationLabel: Label;
}

export interface LoadMemoryHost {
    openScreen(id: MenuScreenId, snapCursor?: boolean): void;
    setHudMode(mode: HudMode): void;
    setLeftCrystalState(state: CrystalVisualState, immediate?: boolean): void;
    notifyCursorImpulse(): void;
    updateBackgroundPurgeTint(target: number): void;
    showStatusModal(title: string, body: string): void;
}

@ccclass('LoadMemoryScreen')
export class LoadMemoryScreen extends Component {
    private headerPrimary: Label | null = null;
    private headerSecondary: Label | null = null;

    private slotButtons: SlotButtonItem[] = [];
    private returnY = -288;
    private returnPanel: SlantedPanel | null = null;
    private returnPrimary: Label | null = null;
    private returnSecondary: Label | null = null;

    private detailTitle: Label | null = null;
    private detailBadge: Label | null = null;
    private viewportBorderGfx: Graphics | null = null;
    private statusLabel: Label | null = null;
    private waveform: WaveformView | null = null;
    private previewCrystal: Crystal3DCanvas | null = null;

    private occupiedRowsGroup: Node | null = null;
    private timeLabel: Label | null = null;
    private timeValue: Label | null = null;
    private hpLabel: Label | null = null;
    private hpValue: Label | null = null;
    private currencyLabel: Label | null = null;
    private currencyValue: Label | null = null;
    private emptyMessagePanel: Node | null = null;
    private emptyMessageLabel: Label | null = null;

    private actionCornerBrackets: CornerBrackets | null = null;
    private loadActionPanel: SlantedPanel | null = null;
    private loadActionIcon: VectorIcon | null = null;
    private loadActionPrimary: Label | null = null;
    private loadActionSecondary: Label | null = null;
    private deleteActionPanel: SlantedPanel | null = null;
    private deleteActionIcon: VectorIcon | null = null;
    private deleteActionPrimary: Label | null = null;
    private deleteActionSecondary: Label | null = null;

    private host: LoadMemoryHost | null = null;
    private store: MenuStateStore | null = null;
    private audio: MenuAudioManager | null = null;

    private slotCursor = 0; // 0..2 slots, 3 return
    private inActionFocus = false;
    private actionIndex = 0; // 0 LOAD, 1 DELETE

    public get isInActionFocus(): boolean {
        return this.inActionFocus;
    }

    public build(host: LoadMemoryHost, store: MenuStateStore, audio: MenuAudioManager, fonts: FontSet): void {
        this.host = host;
        this.store = store;
        this.audio = audio;

        const hdr = createTopHeaderBar(this.node, fonts, 'LOAD MEMORY', '读取存档');
        this.headerPrimary = hdr.primaryLabel;
        this.headerSecondary = hdr.secondaryLabel;

        const rail = createVectorIconNode('LoadRail', this.node, -860, 200, 16, 220, VectorIconType.VerticalRailWithTicks, rgba(0.32, 0.36, 0.42, 0.45));
        rail.tickCount = 3;
        rail.redraw();

        const slotYs = [286, 198, 110];
        for (let i = 0; i < 3; i++) {
            const panel = createSlantedPanelNode(`SlotBtn_${i}`, this.node, -438, slotYs[i], 620, 66, 16);
            const arrow = createVectorIconNode('Arrow', panel.node, -276, 0, 12, 12, VectorIconType.TriangleRight, COL_CRIMSON);
            const codeLbl = createLabelNode('Code', panel.node, -170, 0, 170, 46, `SLOT 0${i + 1}`, fonts.serif, 27, Label.HorizontalAlign.LEFT, COL_TEXT_DARK);
            const locLbl = createLabelNode('Location', panel.node, 65, 0, 310, 46, '向日葵花田', fonts.cjk, 25, Label.HorizontalAlign.LEFT, COL_TEXT_MUTED);

            const idx = i;
            panel.node.on(Node.EventType.MOUSE_ENTER, () => this.onHoverSlot(idx));
            panel.node.on(Node.EventType.TOUCH_END, () => this.onClickSlot(idx));

            this.slotButtons.push({
                y: slotYs[i],
                panel,
                arrowIcon: arrow,
                codeLabel: codeLbl,
                locationLabel: locLbl,
            });
        }

        // Return button
        this.returnPanel = createSlantedPanelNode('ReturnBtn', this.node, -438, this.returnY, 620, 66, 16);
        this.returnPrimary = createLabelNode('Primary', this.returnPanel.node, -150, 0, 220, 46, '← RETURN', fonts.serif, 27, Label.HorizontalAlign.LEFT, COL_TEXT_DARK);
        this.returnSecondary = createLabelNode('Secondary', this.returnPanel.node, 85, 0, 260, 44, '返回主菜单', fonts.cjk, 24, Label.HorizontalAlign.LEFT, COL_TEXT_MUTED);
        this.returnPanel.node.on(Node.EventType.MOUSE_ENTER, () => this.onHoverSlot(3));
        this.returnPanel.node.on(Node.EventType.TOUCH_END, () => this.returnToMain());

        // Right Detail Card
        const card = createUiNode('DetailCard', this.node, 422, 20, 910, 700);

        const dHead = createRectBox('DetailHeader', card, 0, 286, 910, 68, COL_CHARCOAL).node;
        createRectBox('LeftStripe', dHead, -450, 0, 10, 68, COL_CRIMSON);
        this.detailTitle = createLabelNode('DetailTitle', dHead, -130, 0, 560, 52, '向日葵花田', fonts.cjk, 32, Label.HorizontalAlign.LEFT, rgba(1, 1, 1, 1));
        this.detailBadge = createLabelNode('DetailBadge', dHead, 320, 0, 200, 44, '最近游玩', fonts.cjk, 21, Label.HorizontalAlign.RIGHT, rgba(0.45, 0.84, 0.92, 1));

        // Telemetry Viewport
        const vp = createRectBox('TelemetryViewport', card, 0, 128, 910, 226, rgba(0.40, 0.44, 0.48, 0.92)).node;
        const borderNode = createUiNode('ViewportBorder', vp, 0, 0, 910, 226);
        this.viewportBorderGfx = borderNode.addComponent(Graphics);

        const crystalNode = createUiNode('PreviewCrystal', vp, -210, 0, 250, 210);
        this.previewCrystal = crystalNode.addComponent(Crystal3DCanvas);
        this.previewCrystal.showOrbitalRing = true;
        this.previewCrystal.applyStateImmediate(CrystalVisualState.Normal, 26);

        createRectBox('ViewportDivider', vp, 12, 0, 1.5, 175, rgba(0.85, 0.88, 0.92, 0.32));

        this.statusLabel = createLabelNode('StatusLabel', vp, 165, 72, 260, 36, 'SYNC 100%', fonts.serif, 21, Label.HorizontalAlign.LEFT, rgba(0.46, 0.86, 0.92, 1));

        const waveNode = createUiNode('Waveform', vp, 232, -16, 390, 118);
        this.waveform = waveNode.addComponent(WaveformView);
        this.waveform.setModeAndPhase(WaveMode.Sync, 0.6);

        // Occupied metadata rows
        this.occupiedRowsGroup = createUiNode('OccupiedRows', card, 0, -92, 910, 200);
        const r1 = this.createMetaRow(this.occupiedRowsGroup, 'RowTime', 64, rgba(0.92, 0.94, 0.96, 0.88), '保存时间', '2025-11-27 17:00', fonts);
        this.timeLabel = r1.label;
        this.timeValue = r1.value;
        const r2 = this.createMetaRow(this.occupiedRowsGroup, 'RowHP', 0, rgba(0.86, 0.89, 0.92, 0.86), '当前生命', '50 / 50', fonts);
        this.hpLabel = r2.label;
        this.hpValue = r2.value;
        const r3 = this.createMetaRow(this.occupiedRowsGroup, 'RowCurrency', -64, rgba(0.92, 0.94, 0.96, 0.88), '当前货币数量', '1280', fonts);
        this.currencyLabel = r3.label;
        this.currencyValue = r3.value;

        // Empty slot message box
        this.emptyMessagePanel = createRectBox('EmptyMessageBox', card, 0, -46, 910, 108, rgba(0.90, 0.92, 0.94, 0.84)).node;
        this.emptyMessageLabel = createLabelNode(
            'EmptyMsg', this.emptyMessagePanel, 20, 0, 820, 60, '此槽位无记忆记录，请切换其他槽位。', fonts.cjk, 23, Label.HorizontalAlign.LEFT, COL_TEXT_MUTED
        );
        this.emptyMessagePanel.active = false;

        // Bottom Action Row + Corner Brackets
        const actRow = createUiNode('ActionsRow', card, 0, -268, 910, 104);
        const brNode = createUiNode('ActionBrackets', actRow, 0, 0, 928, 108);
        this.actionCornerBrackets = brNode.addComponent(CornerBrackets);
        this.actionCornerBrackets.armLength = 22;
        this.actionCornerBrackets.thickness = 3.2;
        this.actionCornerBrackets.bracketColor = COL_CRIMSON;
        this.actionCornerBrackets.redraw();
        brNode.active = false;

        const loadBtn = this.createActionBtn(actRow, 'LoadBtn', -222, 'LOAD', '读取记忆', fonts);
        this.loadActionPanel = loadBtn.panel;
        this.loadActionIcon = loadBtn.icon;
        this.loadActionPrimary = loadBtn.primary;
        this.loadActionSecondary = loadBtn.secondary;
        loadBtn.panel.node.on(Node.EventType.MOUSE_ENTER, () => this.onHoverAction(0));
        loadBtn.panel.node.on(Node.EventType.TOUCH_END, () => this.executeAction(0));

        const delBtn = this.createActionBtn(actRow, 'DeleteBtn', 222, 'DELETE', '删除', fonts);
        this.deleteActionPanel = delBtn.panel;
        this.deleteActionIcon = delBtn.icon;
        this.deleteActionPrimary = delBtn.primary;
        this.deleteActionSecondary = delBtn.secondary;
        delBtn.panel.node.on(Node.EventType.MOUSE_ENTER, () => this.onHoverAction(1));
        delBtn.panel.node.on(Node.EventType.TOUCH_END, () => this.executeAction(1));

        this.store.onDataChanged(() => {
            if (this.node.activeInHierarchy) this.refreshAll();
        });
    }

    private createMetaRow(
        parent: Node,
        name: string,
        y: number,
        bgCol: Color,
        lblText: string,
        valText: string,
        fonts: FontSet
    ): { label: Label; value: Label } {
        const row = createRectBox(name, parent, 0, y, 910, 56, bgCol).node;
        const label = createLabelNode('Label', row, -260, 0, 340, 40, lblText, fonts.cjk, 22, Label.HorizontalAlign.LEFT, COL_TEXT_MUTED);
        const value = createLabelNode('Value', row, 240, 0, 360, 40, valText, fonts.cjk, 23, Label.HorizontalAlign.RIGHT, COL_TEXT_DARK);
        return { label, value };
    }

    private createActionBtn(
        parent: Node,
        name: string,
        x: number,
        primaryText: string,
        secondaryText: string,
        fonts: FontSet
    ): { panel: SlantedPanel; icon: VectorIcon; primary: Label; secondary: Label } {
        const panel = createSlantedPanelNode(name, parent, x, 0, 420, 68, 16);
        const icon = createVectorIconNode('Icon', panel.node, -168, 0, 13, 13, VectorIconType.DiamondHollow, COL_TEXT_DARK);
        const primary = createLabelNode('Primary', panel.node, -80, 0, 130, 42, primaryText, fonts.serif, 27, Label.HorizontalAlign.LEFT, COL_TEXT_DARK);
        const secondary = createLabelNode('Secondary', panel.node, 75, 0, 170, 40, secondaryText, fonts.cjk, 23, Label.HorizontalAlign.LEFT, COL_TEXT_MUTED);
        return { panel, icon, primary, secondary };
    }

    public onShow(): void {
        this.slotCursor = 0;
        this.inActionFocus = false;
        this.actionIndex = 0;
        this.refreshAll();
    }

    public setStateImmediate(slotIndex: number, actionFocus: boolean, actionIdx: number): void {
        if (!this.store) return;
        this.slotCursor = Math.max(0, Math.min(3, slotIndex));
        this.inActionFocus = actionFocus && this.slotCursor < 3 && !this.store.data.slots[this.slotCursor].isEmpty;
        this.actionIndex = Math.max(0, Math.min(1, actionIdx));
        this.refreshAll(true);
    }

    public getSelectedRowY(): number {
        if (this.slotCursor >= 0 && this.slotCursor < this.slotButtons.length) {
            return this.slotButtons[this.slotCursor].y;
        }
        return this.returnY;
    }

    public handleKeyDown(keyCode: KeyCode): void {
        if (!this.store) return;

        if (this.inActionFocus) {
            if (keyCode === KeyCode.ESCAPE) {
                this.inActionFocus = false;
                this.audio?.playCancel();
                this.refreshAll();
                return;
            }
            if (keyCode === KeyCode.ARROW_LEFT || keyCode === KeyCode.KEY_A) {
                this.setActionIndex(0);
            } else if (keyCode === KeyCode.ARROW_RIGHT || keyCode === KeyCode.KEY_D) {
                this.setActionIndex(1);
            } else if (keyCode === KeyCode.ENTER || keyCode === KeyCode.NUM_ENTER || keyCode === KeyCode.SPACE) {
                this.executeAction(this.actionIndex);
            }
            return;
        }

        if (keyCode === KeyCode.ESCAPE) {
            this.returnToMain();
            return;
        }

        let delta = 0;
        if (keyCode === KeyCode.ARROW_DOWN || keyCode === KeyCode.KEY_S) delta = 1;
        else if (keyCode === KeyCode.ARROW_UP || keyCode === KeyCode.KEY_W) delta = -1;

        if (delta !== 0) {
            this.slotCursor = (this.slotCursor + delta + 4) % 4;
            this.audio?.playHover();
            this.host?.notifyCursorImpulse();
            this.refreshAll();
            return;
        }

        if ((keyCode === KeyCode.ARROW_RIGHT || keyCode === KeyCode.ENTER || keyCode === KeyCode.NUM_ENTER || keyCode === KeyCode.SPACE) && this.slotCursor < 3) {
            const slot = this.store.data.slots[this.slotCursor];
            if (!slot.isEmpty) {
                this.inActionFocus = true;
                this.actionIndex = 0;
                this.audio?.playConfirm();
                this.refreshAll();
            }
        } else if (this.slotCursor === 3 && (keyCode === KeyCode.ENTER || keyCode === KeyCode.NUM_ENTER || keyCode === KeyCode.SPACE)) {
            this.returnToMain();
        }
    }

    private onHoverSlot(idx: number): void {
        if (this.inActionFocus || this.slotCursor === idx) return;
        this.slotCursor = idx;
        this.audio?.playHover();
        this.host?.notifyCursorImpulse();
        this.refreshAll();
    }

    private onClickSlot(idx: number): void {
        if (!this.store) return;
        this.slotCursor = idx;
        if (idx < 3 && !this.store.data.slots[idx].isEmpty) {
            this.inActionFocus = true;
            this.actionIndex = 0;
            this.audio?.playConfirm();
        } else {
            this.inActionFocus = false;
            this.audio?.playHover();
        }
        this.refreshAll();
    }

    private onHoverAction(actionIdx: number): void {
        if (!this.store) return;
        const slotIdx = Math.min(2, this.slotCursor);
        if (this.store.data.slots[slotIdx].isEmpty) return;
        if (!this.inActionFocus) this.inActionFocus = true;
        this.setActionIndex(actionIdx);
    }

    private setActionIndex(idx: number): void {
        if (this.actionIndex === idx && this.inActionFocus) return;
        this.actionIndex = idx;
        if (idx === 1) this.audio?.playPurge();
        else this.audio?.playHover();
        this.refreshAll();
    }

    private executeAction(idx: number): void {
        if (!this.store) return;
        const slotIdx = Math.min(2, this.slotCursor);
        const slot = this.store.data.slots[slotIdx];
        if (slot.isEmpty) return;

        const zh = this.store.isZh;
        if (idx === 0) {
            this.audio?.playConfirm();
            this.host?.showStatusModal(
                'LOAD MEMORY',
                zh ? `正在读取记忆：槽位 ${slot.slotIndex} · ${slot.locationZh}` : `Loading Memory: Slot ${slot.slotIndex} · ${slot.locationEn}`
            );
        } else {
            this.audio?.playPurge();
            this.store.deleteSlot(slotIdx);
            this.inActionFocus = false;
            this.actionIndex = 0;
            this.refreshAll();
        }
    }

    private returnToMain(): void {
        this.audio?.playCancel();
        this.host?.openScreen(MenuScreenId.MainMenu);
    }

    public refreshAll(immediateVisuals = false): void {
        if (!this.store) return;
        const zh = this.store.isZh;

        if (this.headerPrimary) this.headerPrimary.string = 'LOAD MEMORY';
        if (this.headerSecondary) this.headerSecondary.string = zh ? '读取存档' : 'Load Archive';
        if (this.returnPrimary) this.returnPrimary.string = '← RETURN';
        if (this.returnSecondary) this.returnSecondary.string = zh ? '返回主菜单' : 'Main Menu';

        for (let i = 0; i < this.slotButtons.length && i < this.store.data.slots.length; i++) {
            const slot = this.store.data.slots[i];
            const btn = this.slotButtons[i];
            const selected = this.slotCursor === i;

            btn.codeLabel.string = getSlotTag(slot);
            btn.locationLabel.string = getSlotLocation(slot, zh);

            if (selected && !this.inActionFocus) {
                btn.panel.useGradient = true;
                btn.panel.fillColor = rgba(0.13, 0.15, 0.18, 0.95);
                btn.panel.gradientRightColor = rgba(0.20, 0.23, 0.28, 0.94);
                btn.panel.borderEnabled = true;
                btn.panel.borderColor = rgba(0.80, 0.22, 0.27, 0.95);
                btn.panel.borderWidth = 1.8;
                btn.panel.shadowEnabled = true;
                btn.panel.shadowColor = rgba(0.76, 0.18, 0.24, 0.85);
                btn.panel.shadowOffset = new Vec2(6, -5);
                btn.panel.latticeEnabled = true;
                btn.panel.latticeColor = rgba(1, 1, 1, 0.15);
                btn.codeLabel.color = rgba(1, 1, 1, 1);
                btn.locationLabel.color = rgba(0.88, 0.91, 0.94, 1);
                btn.arrowIcon.node.active = true;
            } else {
                btn.panel.useGradient = true;
                btn.panel.fillColor = rgba(0.91, 0.93, 0.95, 0.88);
                btn.panel.gradientRightColor = rgba(0.85, 0.88, 0.91, 0.84);
                btn.panel.borderEnabled = true;
                btn.panel.borderColor = rgba(0.68, 0.72, 0.77, 0.65);
                btn.panel.borderWidth = 1.2;
                btn.panel.shadowEnabled = false;
                btn.panel.latticeEnabled = false;
                btn.codeLabel.color = selected ? COL_TEXT_DARK : rgba(0.18, 0.21, 0.26, 0.95);
                btn.locationLabel.color = COL_TEXT_MUTED;
                btn.arrowIcon.node.active = false;
            }
            btn.panel.redraw();
            btn.arrowIcon.redraw();
        }

        if (this.returnPanel && this.returnPrimary && this.returnSecondary) {
            const retSel = this.slotCursor === 3;
            this.returnPanel.useGradient = true;
            this.returnPanel.fillColor = retSel ? rgba(0.13, 0.15, 0.18, 0.95) : rgba(0.91, 0.93, 0.95, 0.88);
            this.returnPanel.gradientRightColor = retSel ? rgba(0.20, 0.23, 0.28, 0.94) : rgba(0.85, 0.88, 0.91, 0.84);
            this.returnPanel.borderColor = retSel ? rgba(0.80, 0.22, 0.27, 0.95) : rgba(0.68, 0.72, 0.77, 0.65);
            this.returnPanel.borderWidth = retSel ? 1.8 : 1.2;
            this.returnPanel.shadowEnabled = retSel;
            this.returnPanel.latticeEnabled = retSel;
            this.returnPrimary.color = retSel ? rgba(1, 1, 1, 1) : COL_TEXT_DARK;
            this.returnSecondary.color = retSel ? rgba(0.86, 0.89, 0.92, 1) : COL_TEXT_MUTED;
            this.returnPanel.redraw();
        }

        const displayIdx = this.slotCursor < 3 ? this.slotCursor : 0;
        const activeSlot = this.store.data.slots[displayIdx];
        const purgeArmed = this.inActionFocus && this.actionIndex === 1 && !activeSlot.isEmpty;

        if (this.detailTitle) {
            this.detailTitle.string = activeSlot.isEmpty
                ? (zh ? '空记忆槽位' : 'Empty Memory Slot')
                : getSlotLocation(activeSlot, zh);
        }

        if (this.detailBadge) {
            if (!activeSlot.isEmpty && activeSlot.isLatest) {
                this.detailBadge.string = zh ? '最近游玩' : 'LATEST';
                this.detailBadge.color = rgba(0.45, 0.84, 0.92, 1);
            } else {
                this.detailBadge.string = getSlotTag(activeSlot);
                this.detailBadge.color = rgba(0.65, 0.70, 0.75, 0.85);
            }
        }

        if (this.viewportBorderGfx) {
            const bCol = this.inActionFocus ? rgba(0.80, 0.18, 0.22, 1) : rgba(0.42, 0.46, 0.50, 0.85);
            paintRect(this.viewportBorderGfx, 910, 226, rgba(0, 0, 0, 0), bCol, this.inActionFocus ? 2.4 : 1.5);
        }

        const cState = activeSlot.isEmpty
            ? CrystalVisualState.Empty
            : (purgeArmed ? CrystalVisualState.PurgeArmed : CrystalVisualState.Normal);

        if (this.previewCrystal) {
            if (immediateVisuals) this.previewCrystal.applyStateImmediate(cState, purgeArmed ? 40 : 26);
            else this.previewCrystal.setState(cState, true);
        }

        if (this.statusLabel) {
            if (activeSlot.isEmpty) {
                this.statusLabel.string = 'NO SIGNAL';
                this.statusLabel.color = rgba(0.68, 0.72, 0.76, 0.75);
            } else if (purgeArmed) {
                this.statusLabel.string = 'PURGE ARMED';
                this.statusLabel.color = rgba(0.95, 0.42, 0.25, 1);
            } else {
                this.statusLabel.string = `SYNC ${activeSlot.syncPercent}%`;
                this.statusLabel.color = rgba(0.46, 0.86, 0.92, 1);
            }
        }

        if (this.waveform) {
            const wMode = activeSlot.isEmpty
                ? WaveMode.NoSignal
                : (purgeArmed ? WaveMode.PurgeArmed : WaveMode.Sync);
            if (immediateVisuals) this.waveform.setModeAndPhase(wMode, purgeArmed ? 1.4 : 0.6);
            else this.waveform.setModeAndPhase(wMode);
        }

        if (this.occupiedRowsGroup) this.occupiedRowsGroup.active = !activeSlot.isEmpty;
        if (this.emptyMessagePanel) this.emptyMessagePanel.active = activeSlot.isEmpty;

        if (!activeSlot.isEmpty) {
            if (this.timeLabel) this.timeLabel.string = zh ? '保存时间' : 'Saved Time';
            if (this.timeValue) this.timeValue.string = activeSlot.timestamp;
            if (this.hpLabel) this.hpLabel.string = zh ? '当前生命' : 'Current HP';
            if (this.hpValue) this.hpValue.string = `${activeSlot.currentHp} / ${activeSlot.maxHp}`;
            if (this.currencyLabel) this.currencyLabel.string = zh ? '当前货币数量' : 'Currency';
            if (this.currencyValue) this.currencyValue.string = `${activeSlot.currency}`;
        } else if (this.emptyMessageLabel) {
            this.emptyMessageLabel.string = zh
                ? '此槽位无记忆记录，请切换其他槽位。'
                : 'No memory record in this slot. Please select another slot.';
        }

        if (this.actionCornerBrackets) {
            this.actionCornerBrackets.node.active = this.inActionFocus;
            if (this.inActionFocus) this.actionCornerBrackets.redraw();
        }

        this.styleActionBtn(
            this.loadActionPanel, this.loadActionIcon, this.loadActionPrimary, this.loadActionSecondary,
            'LOAD', activeSlot.isEmpty ? (zh ? '无存档' : 'Empty') : (zh ? '读取记忆' : 'Load Memory'),
            !activeSlot.isEmpty, this.inActionFocus && this.actionIndex === 0, false
        );

        this.styleActionBtn(
            this.deleteActionPanel, this.deleteActionIcon, this.deleteActionPrimary, this.deleteActionSecondary,
            'DELETE', zh ? '删除' : 'Delete',
            !activeSlot.isEmpty, this.inActionFocus && this.actionIndex === 1, true
        );

        this.host?.setHudMode(this.inActionFocus ? HudMode.LoadActions : HudMode.LoadSlots);
        this.host?.setLeftCrystalState(cState, immediateVisuals);
        this.host?.updateBackgroundPurgeTint(purgeArmed ? 1 : 0);
    }

    private styleActionBtn(
        panel: SlantedPanel | null,
        icon: VectorIcon | null,
        primary: Label | null,
        secondary: Label | null,
        pText: string,
        sText: string,
        enabled: boolean,
        focused: boolean,
        isDelete: boolean
    ): void {
        if (!panel || !primary || !secondary) return;
        primary.string = pText;
        secondary.string = sText;

        if (!enabled) {
            panel.useGradient = false;
            panel.fillColor = rgba(0.86, 0.89, 0.92, 0.48);
            panel.borderColor = rgba(0.72, 0.76, 0.80, 0.40);
            panel.shadowEnabled = false;
            panel.latticeEnabled = false;
            primary.color = rgba(0.45, 0.49, 0.54, 0.55);
            secondary.color = rgba(0.48, 0.52, 0.57, 0.55);
            if (icon) {
                icon.iconType = VectorIconType.DiamondHollow;
                icon.iconColor = rgba(0.45, 0.49, 0.54, 0.55);
            }
        } else if (focused) {
            panel.useGradient = true;
            panel.fillColor = rgba(0.13, 0.15, 0.18, 0.96);
            panel.gradientRightColor = rgba(0.22, 0.24, 0.28, 0.95);
            panel.borderColor = rgba(0.82, 0.22, 0.27, 1);
            panel.borderWidth = 1.8;
            panel.shadowEnabled = true;
            panel.shadowColor = rgba(0.78, 0.18, 0.24, 0.88);
            panel.shadowOffset = new Vec2(6, -5);
            panel.latticeEnabled = true;
            panel.latticeColor = rgba(1, 1, 1, 0.16);
            primary.color = rgba(1, 1, 1, 1);
            secondary.color = rgba(0.90, 0.92, 0.95, 1);
            if (icon) {
                icon.iconType = VectorIconType.DiamondFilled;
                icon.iconColor = isDelete ? rgba(0.92, 0.26, 0.28, 1) : rgba(0.86, 0.24, 0.29, 1);
            }
        } else {
            panel.useGradient = true;
            panel.fillColor = rgba(0.92, 0.94, 0.96, 0.90);
            panel.gradientRightColor = rgba(0.86, 0.89, 0.92, 0.86);
            panel.borderColor = rgba(0.68, 0.72, 0.77, 0.68);
            panel.borderWidth = 1.2;
            panel.shadowEnabled = false;
            panel.latticeEnabled = false;
            primary.color = COL_TEXT_DARK;
            secondary.color = COL_TEXT_MUTED;
            if (icon) {
                icon.iconType = VectorIconType.DiamondHollow;
                icon.iconColor = rgba(0.22, 0.25, 0.30, 0.9);
            }
        }
        panel.redraw();
        icon?.redraw();
    }
}
