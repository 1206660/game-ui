import {
    _decorator,
    AudioClip,
    Component,
    EffectAsset,
    EventKeyboard,
    EventMouse,
    Font,
    Input,
    KeyCode,
    Label,
    Material,
    Node,
    Sprite,
    SpriteFrame,
    Texture2D,
    UITransform,
    Vec4,
    input,
    profiler,
    resources,
    view,
} from 'cc';
import { MenuAudioManager } from './audio/MenuAudioManager';
import { HudMode, MenuScreenId, MenuStateStore, toLinearGain } from './data/MenuDataModels';
import { BottomHudBar } from './screens/BottomHudBar';
import { IntroOverlayController } from './screens/IntroOverlayController';
import { LoadMemoryHost, LoadMemoryScreen } from './screens/LoadMemoryScreen';
import { MainMenuHost, MainMenuScreen } from './screens/MainMenuScreen';
import { OptionsHost, OptionsScreen } from './screens/OptionsScreen';
import { Crystal3DCanvas, CrystalVisualState } from './ui/Crystal3DCanvas';
import { rgba } from './ui/SlantedPanel';
import {
    COL_CRIMSON,
    FontSet,
    createLabelNode,
    createRectBox,
    createSlantedPanelNode,
    createUiNode,
    createVectorIconNode,
} from './ui/UIBuilder';
import { VectorIconType } from './ui/VectorIcon';

const { ccclass } = _decorator;

@ccclass('ZeroProjectApp')
export class ZeroProjectApp extends Component implements MainMenuHost, LoadMemoryHost, OptionsHost {
    private store!: MenuStateStore;
    private audioManager!: MenuAudioManager;

    private mistMaterial: Material | null = null;
    private introMaterial: Material | null = null;

    private introController!: IntroOverlayController;
    private mainMenuScreen!: MainMenuScreen;
    private loadMemoryScreen!: LoadMemoryScreen;
    private optionsScreen!: OptionsScreen;
    private bottomHudBar!: BottomHudBar;

    private cursorGroupNode!: Node;
    private cursorArrowNode!: Node;
    private cursorCrystal!: Crystal3DCanvas;

    private modalOverlayRoot!: Node;
    private modalTitleLabel!: Label;
    private modalBodyLabel!: Label;
    private modalCloseLabel!: Label;

    private activeScreen: MenuScreenId = MenuScreenId.MainMenu;
    private cursorY = -252;
    private purgeTint = 0;
    private targetPurgeTint = 0;
    private ready = false;

    protected start(): void {
        profiler?.hideStats();
        this.loadAllResources().catch((err) => {
            console.error('[ZeroProjectApp] Failed to load resources:', err);
        });
    }

    private async loadAllResources(): Promise<void> {
        const [
            serifFont,
            serifBoldFont,
            cjkFont,
            whiteSf,
            mistEffect,
            introEffect,
            bgmFirstLight,
            sfxHover,
            sfxConfirm,
            sfxCancel,
            sfxTab,
            sfxSlider,
            sfxPurge,
            sfxIntro,
        ] = await Promise.all([
            this.loadRes<Font>('fonts/GeorgiaSerif'),
            this.loadRes<Font>('fonts/GeorgiaBold'),
            this.loadRes<Font>('fonts/HeitiSCMedium'),
            this.loadRes<SpriteFrame>('textures/white/spriteFrame'),
            this.loadRes<EffectAsset>('shaders/MistBackground'),
            this.loadRes<EffectAsset>('shaders/IntroOverlay'),
            this.loadRes<AudioClip>('audio/FirstLightParticles'),
            this.loadRes<AudioClip>('audio/sfx_hover'),
            this.loadRes<AudioClip>('audio/sfx_confirm'),
            this.loadRes<AudioClip>('audio/sfx_cancel'),
            this.loadRes<AudioClip>('audio/sfx_tab'),
            this.loadRes<AudioClip>('audio/sfx_slider'),
            this.loadRes<AudioClip>('audio/sfx_purge'),
            this.loadRes<AudioClip>('audio/sfx_intro'),
        ]);

        const fonts: FontSet = { serif: serifFont, serifBold: serifBoldFont, cjk: cjkFont };
        const clips: Record<string, AudioClip> = {};
        if (bgmFirstLight) clips['FirstLightParticles'] = bgmFirstLight;
        if (sfxHover) clips['sfx_hover'] = sfxHover;
        if (sfxConfirm) clips['sfx_confirm'] = sfxConfirm;
        if (sfxCancel) clips['sfx_cancel'] = sfxCancel;
        if (sfxTab) clips['sfx_tab'] = sfxTab;
        if (sfxSlider) clips['sfx_slider'] = sfxSlider;
        if (sfxPurge) clips['sfx_purge'] = sfxPurge;
        if (sfxIntro) clips['sfx_intro'] = sfxIntro;

        this.store = new MenuStateStore(false);
        this.store.onSettingsChanged(() => this.onSettingsChanged());

        const audioNode = createUiNode('MenuAudioManager', this.node, 0, 0, 10, 10);
        this.audioManager = audioNode.addComponent(MenuAudioManager);
        this.audioManager.initialize(this.store.data.settings, clips);

        // 1. Mist Background
        const mistNode = createUiNode('MistBackground', this.node, 0, 0, 1920, 1080);
        const mistSprite = mistNode.addComponent(Sprite);
        mistSprite.sizeMode = Sprite.SizeMode.CUSTOM;
        if (whiteSf) mistSprite.spriteFrame = whiteSf;
        if (mistEffect) {
            this.mistMaterial = new Material();
            this.mistMaterial.initialize({ effectAsset: mistEffect });
            mistSprite.customMaterial = this.mistMaterial;
        }

        // 2. Screens
        const mainNode = createUiNode('MainMenuScreen', this.node, 0, 0, 1920, 1080);
        this.mainMenuScreen = mainNode.addComponent(MainMenuScreen);
        this.mainMenuScreen.build(this, this.store, this.audioManager, fonts);

        const loadNode = createUiNode('LoadMemoryScreen', this.node, 0, 0, 1920, 1080);
        this.loadMemoryScreen = loadNode.addComponent(LoadMemoryScreen);
        this.loadMemoryScreen.build(this, this.store, this.audioManager, fonts);

        const optNode = createUiNode('OptionsScreen', this.node, 0, 0, 1920, 1080);
        this.optionsScreen = optNode.addComponent(OptionsScreen);
        this.optionsScreen.build(this, this.store, this.audioManager, fonts);

        // 3. Bottom HUD Bar
        const hudNode = createUiNode('BottomHudBar', this.node, 0, -468, 1920, 110);
        this.bottomHudBar = hudNode.addComponent(BottomHudBar);
        this.bottomHudBar.build(fonts);

        // 4. Intro Overlay
        const introNode = createUiNode('IntroOverlay', this.node, 0, 0, 1920, 1080);
        const introSprite = introNode.addComponent(Sprite);
        introSprite.sizeMode = Sprite.SizeMode.CUSTOM;
        if (whiteSf) introSprite.spriteFrame = whiteSf;
        if (introEffect) {
            this.introMaterial = new Material();
            this.introMaterial.initialize({ effectAsset: introEffect });
            introSprite.customMaterial = this.introMaterial;
        }
        this.introController = introNode.addComponent(IntroOverlayController);
        this.introController.overlayNode = introNode;
        this.introController.overlayMaterial = this.introMaterial;
        this.introController.mainMenuOpacity = this.mainMenuScreen.contentOpacity;
        this.introController.audioManager = this.audioManager;

        introNode.on(Node.EventType.TOUCH_END, () => {
            this.audioManager.tryStartBgm();
            this.introController.handlePointerSkip();
        });

        // 5. Left-Rail 3D Crystal Cursor
        this.cursorGroupNode = createUiNode('LeftRailCrystalCursor', this.node, -815, -252, 160, 96);
        const crystalNode = createUiNode('CrystalWidget', this.cursorGroupNode, -52, 0, 96, 96);
        this.cursorCrystal = crystalNode.addComponent(Crystal3DCanvas);
        this.cursorCrystal.showOrbitalRing = false;

        const arrow = createVectorIconNode('CursorArrow', this.cursorGroupNode, 14, 0, 58, 14, VectorIconType.PointerArrow, COL_CRIMSON);
        arrow.strokeWidth = 2.4;
        arrow.redraw();
        this.cursorArrowNode = arrow.node;

        this.introController.cursorGroupNode = this.cursorGroupNode;
        this.introController.crystalWidgetNode = crystalNode;
        this.introController.cursorArrowNode = this.cursorArrowNode;
        this.introController.crystalCanvas = this.cursorCrystal;

        // 6. Status Modal Overlay
        this.buildStatusModal(fonts);

        // Input bindings
        input.on(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.on(Input.EventType.MOUSE_MOVE, this.onMouseMove, this);
        this.node.on(Node.EventType.TOUCH_END, () => this.audioManager.tryStartBgm());

        this.ready = true;
        this.openScreen(MenuScreenId.MainMenu, true);
        this.bottomHudBar.node.active = false;
        this.introController.beginIntro(() => {
            this.bottomHudBar.node.active = true;
        });

        // Expose helper for browser visual verification
        if (typeof window !== 'undefined') {
            (window as unknown as Record<string, unknown>).__zeroProject = {
                configure: (opts: {
                    showIntro?: boolean;
                    screen?: number;
                    mainIndex?: number;
                    loadSlot?: number;
                    loadActionFocus?: boolean;
                    loadActionIdx?: number;
                    optionsTab?: number;
                    optionsRow?: number;
                }) => this.configureForCapture(opts),
            };
        }
    }

    private loadRes<T>(path: string): Promise<T | null> {
        return new Promise((resolve) => {
            resources.load(path, (err, asset) => {
                if (err) {
                    console.warn(`[ZeroProjectApp] Optional/missing resource '${path}':`, err.message);
                    resolve(null);
                    return;
                }
                resolve(asset as unknown as T);
            });
        });
    }

    private buildStatusModal(fonts: FontSet): void {
        this.modalOverlayRoot = createRectBox('StatusModalOverlay', this.node, 0, 0, 1920, 1080, rgba(0.05, 0.07, 0.10, 0.65)).node;
        const card = createSlantedPanelNode('ModalCard', this.modalOverlayRoot, 0, 0, 680, 260, 16);
        card.useGradient = true;
        card.fillColor = rgba(0.13, 0.16, 0.20, 0.98);
        card.gradientRightColor = rgba(0.18, 0.22, 0.27, 0.98);
        card.borderColor = COL_CRIMSON;
        card.borderWidth = 2;
        card.shadowEnabled = true;
        card.shadowColor = rgba(0.76, 0.18, 0.24, 0.8);
        card.redraw();

        this.modalTitleLabel = createLabelNode('ModalTitle', card.node, 0, 68, 580, 48, 'CONTINUE', fonts.serif, 34, Label.HorizontalAlign.CENTER, rgba(1, 1, 1, 1));
        this.modalBodyLabel = createLabelNode('ModalBody', card.node, 0, 6, 580, 70, 'Loading...', fonts.cjk, 23, Label.HorizontalAlign.CENTER, rgba(0.88, 0.91, 0.95, 1));

        const okBtn = createSlantedPanelNode('OkBtn', card.node, 0, -72, 240, 48, 12);
        okBtn.fillColor = COL_CRIMSON;
        okBtn.borderColor = rgba(1, 1, 1, 1);
        okBtn.redraw();
        this.modalCloseLabel = createLabelNode('OkLabel', okBtn.node, 0, 0, 220, 40, '确定  [ESC]', fonts.cjk, 20, Label.HorizontalAlign.CENTER, rgba(1, 1, 1, 1));
        okBtn.node.on(Node.EventType.TOUCH_END, () => this.hideStatusModal());

        this.modalOverlayRoot.active = false;
    }

    private onMouseMove(event: EventMouse): void {
        if (!this.ready || !this.mistMaterial) return;
        const loc = event.getUILocation();
        const sz = view.getVisibleSize();
        const nx = (loc.x / Math.max(1, sz.width) - 0.5) * 2;
        const ny = (loc.y / Math.max(1, sz.height) - 0.5) * 2;
        this.mistMaterial.setProperty('parallax', new Vec4(nx, ny, 0, 0));
    }

    private onKeyDown(event: EventKeyboard): void {
        if (!this.ready) return;
        this.audioManager.tryStartBgm();

        if (!this.introController.isFinished) {
            this.introController.handleKeyDown(event.keyCode);
            return;
        }

        if (this.modalOverlayRoot.active) {
            if (event.keyCode === KeyCode.ESCAPE || event.keyCode === KeyCode.ENTER || event.keyCode === KeyCode.NUM_ENTER) {
                this.hideStatusModal();
            }
            return;
        }

        switch (this.activeScreen) {
            case MenuScreenId.MainMenu:
                this.mainMenuScreen.handleKeyDown(event.keyCode);
                break;
            case MenuScreenId.LoadMemory:
                this.loadMemoryScreen.handleKeyDown(event.keyCode);
                break;
            case MenuScreenId.Options:
                this.optionsScreen.handleKeyDown(event.keyCode);
                break;
        }
    }

    protected update(dt: number): void {
        if (!this.ready) return;

        if (this.mistMaterial) {
            this.purgeTint += (this.targetPurgeTint - this.purgeTint) * Math.min(1, dt * 8);
            this.mistMaterial.setProperty('purgeTint', this.purgeTint);
        }

        if (this.introController.isFinished) {
            this.refreshCursorVisibility();
            if (this.cursorGroupNode.active) {
                const targetY = this.getActiveRowY();
                this.cursorY += (targetY - this.cursorY) * Math.min(1, dt * 18);
                const x = this.activeScreen === MenuScreenId.MainMenu ? -815 : -805;
                this.cursorGroupNode.setPosition(x, this.cursorY, 0);
            }
        }
    }

    public openScreen(id: MenuScreenId, snapCursor = false): void {
        this.activeScreen = id;
        this.mainMenuScreen.node.active = id === MenuScreenId.MainMenu;
        this.loadMemoryScreen.node.active = id === MenuScreenId.LoadMemory;
        this.optionsScreen.node.active = id === MenuScreenId.Options;

        switch (id) {
            case MenuScreenId.MainMenu:
                this.setLeftCrystalState(CrystalVisualState.Normal);
                this.updateBackgroundPurgeTint(0);
                this.mainMenuScreen.onShow(snapCursor);
                this.setHudMode(HudMode.MainMenu);
                break;
            case MenuScreenId.LoadMemory:
                this.loadMemoryScreen.onShow();
                break;
            case MenuScreenId.Options:
                this.setLeftCrystalState(CrystalVisualState.Normal);
                this.updateBackgroundPurgeTint(0);
                this.optionsScreen.onShow();
                break;
        }

        this.refreshCursorVisibility();
        if (snapCursor) {
            this.cursorY = this.getActiveRowY();
            const x = this.activeScreen === MenuScreenId.MainMenu ? -815 : -805;
            this.cursorGroupNode.setPosition(x, this.cursorY, 0);
        }
    }

    public refreshCursorVisibility(): void {
        if (!this.introController.isFinished) return;
        const showCrystal = this.activeScreen !== MenuScreenId.Options || this.optionsScreen.showLeftRailCrystal;
        this.cursorGroupNode.active = showCrystal;
        this.cursorArrowNode.active = true;
    }

    public setHudMode(mode: HudMode): void {
        this.bottomHudBar.setMode(mode, this.store.isZh);
    }

    public setLeftCrystalState(state: CrystalVisualState, immediate = false): void {
        if (immediate) this.cursorCrystal.applyStateImmediate(state, 28);
        else this.cursorCrystal.setState(state);
    }

    public notifyCursorImpulse(): void {
        this.cursorCrystal.triggerSpinImpulse();
    }

    public updateBackgroundPurgeTint(target: number): void {
        this.targetPurgeTint = target;
    }

    public showStatusModal(title: string, body: string): void {
        this.modalOverlayRoot.active = true;
        this.modalTitleLabel.string = title;
        this.modalBodyLabel.string = body;
        this.modalCloseLabel.string = this.store.isZh ? '确定  [ESC]' : 'OK  [ESC]';
    }

    public hideStatusModal(): void {
        this.audioManager.playCancel();
        this.modalOverlayRoot.active = false;
    }

    public exitGame(): void {
        this.showStatusModal(
            this.store.isZh ? '退出游戏' : 'EXIT',
            this.store.isZh ? 'Web 预览模式下无法直接关闭标签页，按 ESC 返回菜单。' : 'Press ESC to return to the menu.'
        );
    }

    private getActiveRowY(): number {
        switch (this.activeScreen) {
            case MenuScreenId.MainMenu: return this.mainMenuScreen.getSelectedItemY();
            case MenuScreenId.LoadMemory: return this.loadMemoryScreen.getSelectedRowY();
            case MenuScreenId.Options: return this.optionsScreen.getSelectedRowY();
        }
    }

    private onSettingsChanged(): void {
        this.audioManager.applyVolumes();
        if (this.bottomHudBar.spectrumVisualizer) {
            const s = this.store.data.settings;
            this.bottomHudBar.spectrumVisualizer.gainScale = toLinearGain(s.masterVol) * toLinearGain(s.bgmVol);
        }
        const hudMode = this.activeScreen === MenuScreenId.LoadMemory
            ? (this.loadMemoryScreen.isInActionFocus ? HudMode.LoadActions : HudMode.LoadSlots)
            : (this.activeScreen === MenuScreenId.Options
                ? (this.optionsScreen.currentTab === 1 ? HudMode.OptionsKeybindings : HudMode.OptionsGeneral)
                : HudMode.MainMenu);
        this.setHudMode(hudMode);
    }

    public configureForCapture(opts: {
        showIntro?: boolean;
        screen?: number;
        mainIndex?: number;
        loadSlot?: number;
        loadActionFocus?: boolean;
        loadActionIdx?: number;
        optionsTab?: number;
        optionsRow?: number;
    }): void {
        if (!this.ready) return;
        this.modalOverlayRoot.active = false;

        if (opts.showIntro) {
            this.openScreen(MenuScreenId.MainMenu, true);
            this.introController.setProgressForCapture(0);
            this.cursorGroupNode.active = true;
            this.cursorArrowNode.active = false;
            this.cursorCrystal.applyStateImmediate(CrystalVisualState.Intro, 24);
            this.bottomHudBar.node.active = false;
            return;
        }

        this.bottomHudBar.node.active = true;
        this.introController.setProgressForCapture(1);

        const scr = (opts.screen ?? 0) as MenuScreenId;
        this.activeScreen = scr;
        this.mainMenuScreen.node.active = scr === MenuScreenId.MainMenu;
        this.loadMemoryScreen.node.active = scr === MenuScreenId.LoadMemory;
        this.optionsScreen.node.active = scr === MenuScreenId.Options;

        if (scr === MenuScreenId.MainMenu) {
            this.mainMenuScreen.selectIndexImmediate(opts.mainIndex ?? 4);
            this.setHudMode(HudMode.MainMenu);
            this.setLeftCrystalState(CrystalVisualState.Normal, true);
            this.purgeTint = this.targetPurgeTint = 0;
        } else if (scr === MenuScreenId.LoadMemory) {
            const slotIdx = opts.loadSlot ?? 0;
            const actFocus = !!opts.loadActionFocus;
            const actIdx = opts.loadActionIdx ?? 0;
            this.loadMemoryScreen.setStateImmediate(slotIdx, actFocus, actIdx);
            const cState = this.store.data.slots[slotIdx].isEmpty
                ? CrystalVisualState.Empty
                : (actFocus && actIdx === 1 ? CrystalVisualState.PurgeArmed : CrystalVisualState.Normal);
            this.setLeftCrystalState(cState, true);
            this.purgeTint = this.targetPurgeTint = cState === CrystalVisualState.PurgeArmed ? 1 : 0;
        } else if (scr === MenuScreenId.Options) {
            const tab = opts.optionsTab ?? 0;
            this.optionsScreen.setTabImmediate(tab, opts.optionsRow ?? 0);
            this.setLeftCrystalState(CrystalVisualState.Normal, true);
            this.purgeTint = this.targetPurgeTint = 0;
        }

        if (this.mistMaterial) {
            this.mistMaterial.setProperty('purgeTint', this.purgeTint);
        }

        const showCursor = scr !== MenuScreenId.Options || (opts.optionsTab ?? 0) === 0;
        this.cursorGroupNode.active = showCursor;
        if (showCursor) {
            this.cursorY = this.getActiveRowY();
            const x = scr === MenuScreenId.MainMenu ? -815 : -805;
            this.cursorGroupNode.setPosition(x, this.cursorY, 0);
            const cUt = this.cursorCrystal.node.getComponent(UITransform);
            if (cUt) cUt.setContentSize(96, 96);
            this.cursorCrystal.node.setPosition(-52, 0, 0);
            this.cursorArrowNode.active = true;
        }
        this.bottomHudBar.spectrumVisualizer?.applySnapshot(0.55);
    }

    protected onDestroy(): void {
        input.off(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.off(Input.EventType.MOUSE_MOVE, this.onMouseMove, this);
    }
}
