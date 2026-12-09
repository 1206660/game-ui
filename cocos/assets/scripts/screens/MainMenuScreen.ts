import { _decorator, Component, KeyCode, Label, Node, UIOpacity, Vec2 } from 'cc';
import { MenuAudioManager } from '../audio/MenuAudioManager';
import { MenuScreenId, MenuStateStore } from '../data/MenuDataModels';
import { SlantedPanel, rgba } from '../ui/SlantedPanel';
import {
    COL_CRIMSON,
    COL_HAIRLINE,
    COL_TEXT_DARK,
    COL_TEXT_MUTED,
    FontSet,
    createLabelNode,
    createRectBox,
    createSlantedPanelNode,
    createUiNode,
    createVectorIconNode,
} from '../ui/UIBuilder';
import { VectorIcon, VectorIconType } from '../ui/VectorIcon';

const { ccclass } = _decorator;

interface MenuButtonItem {
    index: number;
    node: Node;
    y: number;
    panel: SlantedPanel;
    leftIcon: VectorIcon;
    primaryLabel: Label;
    secondaryLabel: Label;
    isContinue: boolean;
}

export interface MainMenuHost {
    openScreen(id: MenuScreenId, snapCursor?: boolean): void;
    notifyCursorImpulse(): void;
    showStatusModal(title: string, body: string): void;
    exitGame(): void;
}

@ccclass('MainMenuScreen')
export class MainMenuScreen extends Component {
    public contentOpacity: UIOpacity | null = null;
    private versionLabel: Label | null = null;
    private items: MenuButtonItem[] = [];

    private bannerGroupNode: Node | null = null;
    private bannerPanel: SlantedPanel | null = null;
    private bannerLabel: Label | null = null;

    private host: MainMenuHost | null = null;
    private store: MenuStateStore | null = null;
    private audio: MenuAudioManager | null = null;

    private selectedIndex = 4;
    private bannerY = -252;
    private targetBannerY = -252;
    private glitchTimer = 0;

    public get currentSelectedIndex(): number {
        return this.selectedIndex;
    }

    public build(host: MainMenuHost, store: MenuStateStore, audio: MenuAudioManager, fonts: FontSet): void {
        this.host = host;
        this.store = store;
        this.audio = audio;

        this.contentOpacity = this.node.addComponent(UIOpacity);

        // Top-left version bar flush left
        const verBar = createRectBox('VersionBar', this.node, -665, 456, 590, 42, rgba(0.15, 0.18, 0.22, 0.96)).node;
        this.versionLabel = createLabelNode(
            'VersionText', verBar, -70, 0, 360, 36, 'v0.1.1-dev1', fonts.serif, 22, Label.HorizontalAlign.LEFT, rgba(1, 1, 1, 1)
        );
        const sq = createVectorIconNode('VerSquare', verBar, 272, 0, 14, 14, VectorIconType.SquareHollow, COL_CRIMSON);
        sq.strokeWidth = 2;
        sq.redraw();

        // Title ZERO / PROJECT
        createLabelNode(
            'TitleZero', this.node, -600, 344, 580, 120, 'ZERO', fonts.serifBold, 106, Label.HorizontalAlign.LEFT, rgba(0.11, 0.14, 0.17, 1), true
        );
        createLabelNode(
            'TitleProject', this.node, -600, 254, 580, 90, 'PROJECT', fonts.serif, 74, Label.HorizontalAlign.LEFT, COL_CRIMSON
        );

        // Divider under PROJECT
        createRectBox('DividerCrimson', this.node, -815, 206, 290, 5, COL_CRIMSON);
        createRectBox('DividerGrey', this.node, -360, 206, 620, 2, COL_HAIRLINE);
        createVectorIconNode('DividerDiamond', this.node, -345, 206, 12, 12, VectorIconType.DiamondFilled, COL_CRIMSON);

        // Left vertical hairline rail
        const rail = createVectorIconNode('MainRail', this.node, -872, -32, 16, 440, VectorIconType.VerticalRailWithTicks, rgba(0.32, 0.36, 0.42, 0.45));
        rail.tickCount = 5;
        rail.redraw();

        const yPositions = [142, 52, -38, -128, -252];
        for (let i = 0; i < 5; i++) {
            const isCont = i === 4;
            const w = isCont ? 760 : 730;
            const h = isCont ? 102 : 68;
            const cx = isCont ? -396 : -410;
            const cy = yPositions[i];

            const panel = createSlantedPanelNode(`MenuBtn_${i}`, this.node, cx, cy, w, h, isCont ? 22 : 16);
            const btnNode = panel.node;

            const icon = createVectorIconNode(
                'Icon',
                btnNode,
                -w * 0.5 + 44,
                isCont ? 6 : 0,
                isCont ? 16 : 12,
                isCont ? 16 : 12,
                isCont ? VectorIconType.DiamondFilled : VectorIconType.TriangleRight,
                rgba(1, 1, 1, 1)
            );

            let primary: Label;
            let secondary: Label;
            if (isCont) {
                primary = createLabelNode('Primary', btnNode, 22, 16, w - 120, 54, 'CONTINUE', fonts.serif, 42, Label.HorizontalAlign.LEFT, rgba(1, 1, 1, 1));
                secondary = createLabelNode('Secondary', btnNode, 24, -24, w - 120, 34, '继续游戏', fonts.cjk, 24, Label.HorizontalAlign.LEFT, rgba(1, 1, 1, 1));
            } else {
                primary = createLabelNode('Primary', btnNode, -150, 0, 260, 48, 'ITEM', fonts.serif, 28, Label.HorizontalAlign.LEFT, COL_TEXT_DARK);
                secondary = createLabelNode('Secondary', btnNode, 120, 0, 280, 44, '项目', fonts.cjk, 24, Label.HorizontalAlign.LEFT, COL_TEXT_MUTED);
            }

            const idx = i;
            btnNode.on(Node.EventType.MOUSE_ENTER, () => this.selectIndex(idx, true));
            btnNode.on(Node.EventType.TOUCH_END, () => this.activateItem(idx));

            this.items.push({
                index: i,
                node: btnNode,
                y: cy,
                panel,
                leftIcon: icon,
                primaryLabel: primary,
                secondaryLabel: secondary,
                isContinue: isCont,
            });
        }

        // Right description banner + dashed ticks
        this.bannerGroupNode = createUiNode('DescriptionBannerGroup', this.node, 455, -252, 860, 70);
        const dashed = createVectorIconNode('DashedTicks', this.bannerGroupNode, -385, 0, 54, 10, VectorIconType.DashedLine, COL_CRIMSON);
        dashed.strokeWidth = 2.4;
        dashed.redraw();

        this.bannerPanel = createSlantedPanelNode('BannerCard', this.bannerGroupNode, 42, 0, 745, 66, 16);
        this.bannerPanel.useGradient = true;
        this.bannerPanel.fillColor = rgba(0.13, 0.15, 0.19, 0.96);
        this.bannerPanel.gradientRightColor = rgba(0.18, 0.21, 0.26, 0.94);
        this.bannerPanel.borderEnabled = true;
        this.bannerPanel.borderColor = rgba(0.80, 0.20, 0.25, 0.95);
        this.bannerPanel.borderWidth = 1.6;
        this.bannerPanel.shadowEnabled = true;
        this.bannerPanel.shadowColor = rgba(0.76, 0.18, 0.24, 0.85);
        this.bannerPanel.shadowOffset = new Vec2(6, -5);
        this.bannerPanel.redraw();

        createVectorIconNode('BannerDiamond', this.bannerPanel.node, -334, 0, 12, 12, VectorIconType.DiamondFilled, COL_CRIMSON);
        this.bannerLabel = createLabelNode(
            'BannerText', this.bannerPanel.node, 18, 0, 650, 48, '槽位 1 · 向日葵花田 · 2025-11-27 17:00', fonts.cjk, 24, Label.HorizontalAlign.LEFT, rgba(1, 1, 1, 1)
        );

        this.store.onDataChanged(() => this.refreshTexts());
    }

    public onShow(snapImmediately = false): void {
        this.refreshTexts();
        if (this.selectedIndex < 0 || this.selectedIndex >= this.items.length) {
            this.selectedIndex = 4;
        }
        this.applyVisuals(snapImmediately);
    }

    public selectIndexImmediate(index: number): void {
        this.selectedIndex = Math.max(0, Math.min(this.items.length - 1, index));
        this.refreshTexts();
        this.applyVisuals(true);
    }

    public selectIndex(index: number, playSound: boolean): void {
        const clamped = Math.max(0, Math.min(this.items.length - 1, index));
        if (this.selectedIndex === clamped) return;
        this.selectedIndex = clamped;
        this.glitchTimer = 0.16;
        if (playSound) this.audio?.playHover();
        this.applyVisuals(false);
        this.host?.notifyCursorImpulse();
    }

    public handleKeyDown(keyCode: KeyCode): void {
        let delta = 0;
        if (keyCode === KeyCode.ARROW_DOWN || keyCode === KeyCode.KEY_S) delta = 1;
        else if (keyCode === KeyCode.ARROW_UP || keyCode === KeyCode.KEY_W) delta = -1;

        if (delta !== 0) {
            const next = (this.selectedIndex + delta + this.items.length) % this.items.length;
            this.selectIndex(next, true);
        } else if (keyCode === KeyCode.ENTER || keyCode === KeyCode.NUM_ENTER || keyCode === KeyCode.SPACE) {
            this.activateItem(this.selectedIndex);
        }
    }

    public getSelectedItemY(): number {
        if (this.selectedIndex >= 0 && this.selectedIndex < this.items.length) {
            return this.items[this.selectedIndex].y;
        }
        return -252;
    }

    protected update(dt: number): void {
        if (this.bannerGroupNode) {
            this.bannerY += (this.targetBannerY - this.bannerY) * Math.min(1, dt * 16);
            this.bannerGroupNode.setPosition(455, this.bannerY, 0);
        }

        if (this.glitchTimer > 0) {
            this.glitchTimer = Math.max(0, this.glitchTimer - dt);
            const g = this.glitchTimer / 0.16;
            if (this.bannerPanel) {
                this.bannerPanel.glitchAmount = g * 0.6;
                this.bannerPanel.redraw();
            }
            const cur = this.items[this.selectedIndex];
            if (cur) {
                cur.panel.glitchAmount = g;
                cur.panel.redraw();
            }
        }
    }

    public refreshTexts(): void {
        if (!this.store) return;
        const zh = this.store.isZh;
        if (this.versionLabel) this.versionLabel.string = 'v0.1.1-dev1';
        if (this.items.length >= 5) {
            this.setItemText(this.items[0], 'NEW GAME', zh ? '开始新游戏' : 'Start a new journey');
            this.setItemText(this.items[1], 'LOAD', zh ? '读取存档' : 'Load memory archive');
            this.setItemText(this.items[2], 'SETTINGS', zh ? '设置' : 'System & controls');
            this.setItemText(this.items[3], 'EXIT', zh ? '退出' : 'Quit to desktop');
            this.setItemText(this.items[4], 'CONTINUE', zh ? '继续游戏' : 'Continue latest save');
        }
        this.updateBannerContent();
    }

    private setItemText(item: MenuButtonItem, primary: string, secondary: string): void {
        item.primaryLabel.string = primary;
        item.secondaryLabel.string = secondary;
    }

    private applyVisuals(snapImmediately: boolean): void {
        for (let i = 0; i < this.items.length; i++) {
            const item = this.items[i];
            const selected = i === this.selectedIndex;

            if (item.isContinue) {
                if (selected) {
                    item.panel.useGradient = true;
                    item.panel.fillColor = rgba(0.69, 0.14, 0.21, 0.96);
                    item.panel.gradientRightColor = rgba(0.84, 0.24, 0.29, 0.96);
                    item.panel.borderEnabled = true;
                    item.panel.borderColor = rgba(1, 1, 1, 0.82);
                    item.panel.borderWidth = 1.8;
                    item.panel.shadowEnabled = true;
                    item.panel.shadowColor = rgba(0.14, 0.16, 0.19, 0.92);
                    item.panel.shadowOffset = new Vec2(8, -6);
                    item.panel.latticeEnabled = true;
                    item.panel.latticeColor = rgba(1, 1, 1, 0.22);
                    item.panel.latticeSpacing = 24;
                    item.primaryLabel.color = rgba(1, 1, 1, 1);
                    item.secondaryLabel.color = rgba(0.98, 0.92, 0.92, 0.95);
                    item.leftIcon.node.active = true;
                    item.leftIcon.iconType = VectorIconType.DiamondFilled;
                    item.leftIcon.iconColor = rgba(1, 1, 1, 1);
                } else {
                    this.setUnselectedCard(item);
                    item.leftIcon.node.active = true;
                    item.leftIcon.iconType = VectorIconType.DiamondHollow;
                    item.leftIcon.iconColor = rgba(0.84, 0.24, 0.29, 0.9);
                }
            } else {
                if (selected) {
                    item.panel.useGradient = true;
                    item.panel.fillColor = rgba(0.13, 0.15, 0.18, 0.95);
                    item.panel.gradientRightColor = rgba(0.20, 0.23, 0.28, 0.94);
                    item.panel.borderEnabled = true;
                    item.panel.borderColor = rgba(0.80, 0.22, 0.27, 0.95);
                    item.panel.borderWidth = 1.8;
                    item.panel.shadowEnabled = true;
                    item.panel.shadowColor = rgba(0.76, 0.18, 0.24, 0.85);
                    item.panel.shadowOffset = new Vec2(6, -5);
                    item.panel.latticeEnabled = true;
                    item.panel.latticeColor = rgba(1, 1, 1, 0.15);
                    item.panel.latticeSpacing = 22;
                    item.primaryLabel.color = rgba(1, 1, 1, 1);
                    item.secondaryLabel.color = rgba(0.86, 0.89, 0.92, 0.95);
                    item.leftIcon.node.active = true;
                    item.leftIcon.iconType = VectorIconType.TriangleRight;
                    item.leftIcon.iconColor = rgba(0.86, 0.24, 0.29, 1);
                } else {
                    this.setUnselectedCard(item);
                    item.leftIcon.node.active = false;
                }
            }

            item.panel.glitchAmount = 0;
            item.panel.redraw();
            item.leftIcon.redraw();
        }

        this.updateBannerContent();
        this.targetBannerY = this.getSelectedItemY();
        if (snapImmediately && this.bannerGroupNode) {
            this.bannerY = this.targetBannerY;
            this.bannerGroupNode.setPosition(455, this.bannerY, 0);
        }
    }

    private setUnselectedCard(item: MenuButtonItem): void {
        item.panel.useGradient = true;
        item.panel.fillColor = rgba(0.91, 0.93, 0.95, 0.88);
        item.panel.gradientRightColor = rgba(0.84, 0.87, 0.90, 0.84);
        item.panel.borderEnabled = true;
        item.panel.borderColor = rgba(0.68, 0.72, 0.77, 0.65);
        item.panel.borderWidth = 1.2;
        item.panel.shadowEnabled = false;
        item.panel.latticeEnabled = false;
        item.primaryLabel.color = COL_TEXT_DARK;
        item.secondaryLabel.color = COL_TEXT_MUTED;
    }

    private updateBannerContent(): void {
        if (!this.bannerLabel || !this.store) return;
        const zh = this.store.isZh;
        const count = this.store.getOccupiedSlotCount();
        const latest = this.store.getLatestSlot();

        switch (this.selectedIndex) {
            case 0:
                this.bannerLabel.string = zh ? '选择空槽位或覆盖已有存档开启新旅程' : 'Select an empty slot or overwrite a save to start';
                break;
            case 1:
                if (latest) {
                    this.bannerLabel.string = zh
                        ? `共 ${count} 份记忆档案（最近：槽位 ${latest.slotIndex} · ${latest.locationZh}）`
                        : `${count} memory archives (Latest: Slot ${latest.slotIndex} · ${latest.locationEn})`;
                } else {
                    this.bannerLabel.string = zh ? '当前没有已保存的记忆档案' : 'No saved memory archives found';
                }
                break;
            case 2:
                this.bannerLabel.string = zh ? '音频音量、语言、镜头反馈与键位绑定' : 'Audio volume, language, camera feedback & keybindings';
                break;
            case 3:
                this.bannerLabel.string = zh ? '退出游戏' : 'Exit game';
                break;
            default:
                if (latest) {
                    this.bannerLabel.string = zh
                        ? `槽位 ${latest.slotIndex} · ${latest.locationZh} · ${latest.timestamp}`
                        : `Slot ${latest.slotIndex} · ${latest.locationEn} · ${latest.timestamp}`;
                } else {
                    this.bannerLabel.string = zh ? '暂无可继续的记忆档案' : 'No memory archive available to continue';
                }
                break;
        }
    }

    private activateItem(index: number): void {
        this.selectedIndex = index;
        this.applyVisuals(false);
        this.audio?.playConfirm();

        if (!this.store || !this.host) return;
        const zh = this.store.isZh;

        switch (index) {
            case 0:
                this.host.showStatusModal(
                    zh ? '开启新旅程' : 'NEW GAME',
                    zh ? '正在初始化记忆同步序列 · 请选择初始记忆槽位...' : 'Initializing new memory sequence...'
                );
                break;
            case 1:
                this.host.openScreen(MenuScreenId.LoadMemory);
                break;
            case 2:
                this.host.openScreen(MenuScreenId.Options);
                break;
            case 3:
                this.host.exitGame();
                break;
            case 4: {
                const latest = this.store.getLatestSlot();
                const detail = latest
                    ? (zh
                        ? `正在载入槽位 ${latest.slotIndex}：${latest.locationZh} (${latest.timestamp})`
                        : `Loading Slot ${latest.slotIndex}: ${latest.locationEn} (${latest.timestamp})`)
                    : (zh ? '当前无可用存档' : 'No save slot available');
                this.host.showStatusModal('CONTINUE', detail);
                break;
            }
        }
    }
}
