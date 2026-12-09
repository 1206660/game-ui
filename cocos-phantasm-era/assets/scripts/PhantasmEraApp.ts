import {
  _decorator,
  Color,
  Component,
  EffectAsset,
  Font,
  HorizontalTextAlignment,
  Label,
  Material,
  Node,
  profiler,
  resources,
  Sprite,
  SpriteFrame,
  Tween,
  UIOpacity,
  Vec4,
  tween,
  view,
} from 'cc';
import { PhantasmAudio } from './audio/PhantasmAudio';
import { PhantasmGameState, PhantasmScreenId } from './data/PhantasmModels';
import { BattleScreen } from './screens/BattleScreen';
import { CharacterScreen } from './screens/CharacterScreen';
import { ExitModal } from './screens/ExitModal';
import { GachaScreen } from './screens/GachaScreen';
import { LobbyScreen } from './screens/LobbyScreen';
import { TitleScreen } from './screens/TitleScreen';
import { TopResourceBar } from './screens/TopResourceBar';
import { PE_COLORS, PhantasmFonts, createLabel, createNode, createRoundedCard, createSprite } from './ui/PhantasmUIBuilder';

const { ccclass } = _decorator;

interface PhantasmDebugHandle {
  goTo: (target: PhantasmScreenId | 'exit') => void;
  replayBoot: () => void;
  setWipeProgress: (p: number, mode?: number) => void;
  getState: () => Record<string, unknown>;
}

declare global {
  interface Window {
    __phantasm?: PhantasmDebugHandle;
  }
}

/**
 * Root orchestrator for 《幻梦纪元 PHANTASM ERA》 (Cocos Creator 3.8.8 replica of BV1hjkxz1EM8).
 */
@ccclass('PhantasmEraApp')
export class PhantasmEraApp extends Component {
  private _state = new PhantasmGameState();
  private _fonts: PhantasmFonts = { sans: null, serif: null, serifBold: null };
  private _artMap: Map<string, SpriteFrame> = new Map();
  private _whiteSf: SpriteFrame | null = null;
  private _backdropMat: Material | null = null;
  private _wipeMat: Material | null = null;
  private _revealEffect: EffectAsset | null = null;
  private _backdropNode!: Node;
  private _wipeNode!: Node;

  private _audio!: PhantasmAudio;
  private _topBar!: TopResourceBar;
  private _titleScreen!: TitleScreen;
  private _lobbyScreen!: LobbyScreen;
  private _characterScreen!: CharacterScreen;
  private _gachaScreen!: GachaScreen;
  private _battleScreen!: BattleScreen;
  private _exitModal!: ExitModal;

  private _toastNode!: Node;
  private _toastOp!: UIOpacity;
  private _toastLbl!: Label;

  private _currentScreen: PhantasmScreenId = 'title';
  private _elapsed = 0;
  private _wipeProgress = 0;
  private _wipeStyleMode = 0;
  private _wipeMode: 'idle' | 'in' | 'hold' | 'out' | 'manual' = 'idle';
  private _wipeHoldTimer = 0;
  private _pendingScreen: PhantasmScreenId | null = null;
  private _ready = false;

  protected start(): void {
    profiler?.hideStats();
    this._audio = this.node.addComponent(PhantasmAudio);
    this._audio.init();
    this.preloadAssets();
  }

  private preloadAssets(): void {
    let pending = 0;
    const done = () => {
      pending--;
      if (pending <= 0) {
        this.buildSceneGraph();
      }
    };

    const loadFont = (path: string, assign: (f: Font) => void) => {
      pending++;
      resources.load(path, Font, (_e, f) => {
        if (f) assign(f);
        done();
      });
    };
    const loadSf = (key: string, path: string) => {
      pending++;
      resources.load(path, SpriteFrame, (_e, sf) => {
        if (sf) this._artMap.set(key, sf);
        done();
      });
    };

    loadFont('fonts/HeitiSCMedium', (f) => (this._fonts.sans = f));
    loadFont('fonts/GeorgiaSerif', (f) => (this._fonts.serif = f));
    loadFont('fonts/GeorgiaBold', (f) => (this._fonts.serifBold = f));

    pending++;
    resources.load('textures/white/spriteFrame', SpriteFrame, (_e, sf) => {
      if (sf) this._whiteSf = sf;
      done();
    });

    const artKeys = [
      'bg_title_city',
      'bg_stage_lab',
      'banner_event',
      'char_lobby_sniper',
      'char_detail_pistols',
      'char_gacha_trio',
      'avatar_01',
      'avatar_02',
      'avatar_03',
      'avatar_04',
    ];
    for (const k of artKeys) {
      loadSf(k, `art/${k}/spriteFrame`);
    }

    pending++;
    resources.load('shaders/LobbyBackdrop', EffectAsset, (_e, ea) => {
      if (ea) {
        const mat = new Material();
        mat.initialize({ effectAsset: ea });
        this._backdropMat = mat;
      }
      done();
    });

    pending++;
    resources.load('shaders/PixelWipeTransition', EffectAsset, (_e, ea) => {
      if (ea) {
        const mat = new Material();
        mat.initialize({ effectAsset: ea });
        this._wipeMat = mat;
      }
      done();
    });

    pending++;
    resources.load('shaders/CharacterReveal', EffectAsset, (_e, ea) => {
      if (ea) {
        this._revealEffect = ea;
      }
      done();
    });
  }

  private buildSceneGraph(): void {
    // 1. Full-screen Shader Backdrop Layer
    const bgSp = createSprite('ShaderBackdrop', this.node, this._whiteSf, 0, 0, 1920, 1080, Color.WHITE);
    this._backdropNode = bgSp.node;
    if (this._backdropMat) {
      bgSp.customMaterial = this._backdropMat;
    }

    // 2. Screen Container Layer
    const screenLayer = createNode('ScreenLayer', this.node, 0, 0, 1920, 1080);

    const onHover = () => this._audio.playSfx('hover');
    const showNotice = (msg: string) => this.showToast(msg);

    this._titleScreen = new TitleScreen(screenLayer, this._state, this._fonts, this._artMap, {
      onStartGame: () => {
        this._audio.playSfx('confirm');
        this.transitionTo('lobby');
      },
      onToggleMute: () => this._audio.toggleMute(),
      onOpenExit: () => {
        this._audio.playSfx('click');
        this._exitModal.show();
      },
      onShowNotice: showNotice,
      onHover,
    });

    this._lobbyScreen = new LobbyScreen(screenLayer, this._state, this._fonts, this._artMap, this._revealEffect, {
      onOpenCharacter: () => {
        this._audio.playSfx('click');
        this.transitionTo('character');
      },
      onOpenGacha: () => {
        this._audio.playSfx('click');
        this.transitionTo('gacha');
      },
      onOpenBattle: () => {
        this._audio.playSfx('click');
        this.transitionTo('battle');
      },
      onOpenExit: () => {
        this._audio.playSfx('click');
        this._exitModal.show();
      },
      onShowNotice: (msg) => {
        this._audio.playSfx('click');
        this._topBar.refresh();
        showNotice(msg);
      },
      onTouchHero: () => {
        this._audio.playSfx('confirm');
        showNotice('「美尼奥斯」：指挥官，今天的战术部署随时可以开始！');
      },
      onHover,
    });

    this._characterScreen = new CharacterScreen(screenLayer, this._state, this._fonts, this._artMap, this._revealEffect, {
      onLevelUp: () => {
        this._audio.playSfx('levelup');
        const ch = this._state.characters[this._state.selectedCharIndex];
        showNotice(`${ch.name} 强化至 LV.${ch.level}！（攻击 ${ch.atk} / 防御 ${ch.def}）`);
      },
      onPromote: () => {
        this._audio.playSfx('confirm');
        const ch = this._state.characters[this._state.selectedCharIndex];
        showNotice(`${ch.name} 晋升序列完成！全属性大幅增强`);
      },
      onShowNotice: (msg) => {
        this._audio.playSfx('click');
        showNotice(msg);
      },
      onHover,
    });

    this._gachaScreen = new GachaScreen(screenLayer, this._state, this._fonts, this._artMap, this._revealEffect, {
      onPull: (count, cost) => {
        this._audio.playSfx('gacha');
        if (this._state.crystals < cost) {
          this._state.crystals += 3200;
        }
        this._state.crystals -= cost;
        this._state.gachaRemaining = Math.max(1, this._state.gachaRemaining - count);
        this._topBar.refresh();
      },
      onShowNotice: (msg) => {
        this._audio.playSfx('click');
        showNotice(msg);
      },
      onHover,
    });

    this._battleScreen = new BattleScreen(screenLayer, this._state, this._fonts, this._artMap, {
      onSweep: (cost, dropQty, rewardName) => {
        this._audio.playSfx('confirm');
        if (this._state.stamina < cost) {
          this._state.stamina = this._state.staminaMax;
        }
        this._state.stamina -= cost;
        this._state.credits += 6500;
        this._topBar.refresh();
        showNotice(`战术扫荡完成！获得「${rewardName}」×${dropQty} · 信用点 +6500`);
      },
      onStartSortie: (cost, stageIndex) => {
        this._audio.playSfx('confirm');
        if (this._state.stamina < cost) {
          this._state.stamina = this._state.staminaMax;
        }
        this._state.stamina -= cost;
        const cat = this._state.battleCategories[this._state.selectedBattleCategoryIndex];
        const stage = cat.stages[stageIndex];
        stage.cleared = true;
        if (stageIndex + 1 < cat.stages.length) {
          cat.stages[stageIndex + 1].unlocked = true;
        }
        this._state.battleProgressPct = Math.min(100, this._state.battleProgressPct + 5);
        this._topBar.refresh();
        showNotice(`作战胜利！${stage.code}「${stage.title}」已通关并解锁下一区域`);
      },
      onShowNotice: (msg) => {
        this._audio.playSfx('click');
        showNotice(msg);
      },
      onHover,
    });

    // 3. Top Resource Bar Layer
    const topLayer = createNode('TopBarLayer', this.node, 0, 0, 1920, 1080);
    this._topBar = new TopResourceBar(topLayer, this._state, this._fonts, {
      onBack: () => {
        this._audio.playSfx('click');
        this.transitionTo('lobby');
      },
      onHome: () => {
        this._audio.playSfx('click');
        this.transitionTo('lobby');
      },
      onInfo: () => {
        this._audio.playSfx('click');
        showNotice('《幻梦纪元》Cocos Creator 3.8.8 交互复刻演示版');
      },
      onRefillStamina: () => {
        this._audio.playSfx('confirm');
        this._state.stamina = Math.min(this._state.staminaMax, this._state.stamina + 30);
        this._topBar.refresh();
        showNotice('理智药剂注入成功：体力 +30');
      },
      onAddCredits: () => {
        this._audio.playSfx('confirm');
        this._state.credits += 10000;
        this._topBar.refresh();
        showNotice('后勤补给到账：信用点 +10,000');
      },
      onAddCrystals: () => {
        this._audio.playSfx('confirm');
        this._state.crystals += 640;
        this._topBar.refresh();
        showNotice('幻梦结晶充值模拟：结晶 +640');
      },
      onToggleAudio: () => {
        const muted = this._audio.toggleMute();
        showNotice(muted ? '音效已静音' : '音效已开启');
      },
      onOpenSettings: () => {
        this._audio.playSfx('click');
        this._exitModal.show();
      },
      onHover,
    });

    // 4. Global Toast Notification Banner
    const toastLayer = createNode('ToastLayer', this.node, 0, 0, 1920, 1080);
    this._toastNode = createRoundedCard('ToastCard', toastLayer, 0, 412, 760, 52, 26, new Color(18, 20, 18, 240), PE_COLORS.lime);
    this._toastOp = this._toastNode.addComponent(UIOpacity);
    this._toastLbl = createLabel(this._toastNode, '', 0, 0, 720, 36, 20, PE_COLORS.limeBright, this._fonts.sans, HorizontalTextAlignment.CENTER, true);
    this._toastNode.active = false;

    // 5. Exit Confirmation Modal Layer
    const modalLayer = createNode('ModalLayer', this.node, 0, 0, 1920, 1080);
    this._exitModal = new ExitModal(modalLayer, this._fonts, {
      onCancel: () => {
        this._audio.playSfx('cancel');
        this._exitModal.hide();
      },
      onConfirm: () => {
        this._audio.playSfx('confirm');
        this._exitModal.hide();
        this.transitionTo('title');
      },
      onHover,
    });

    // 6. Full-screen Pixel Wipe Shader Overlay Layer
    const wipeSp = createSprite('PixelWipeOverlay', this.node, this._whiteSf, 0, 0, 1920, 1080, Color.WHITE);
    this._wipeNode = wipeSp.node;
    if (this._wipeMat) {
      wipeSp.customMaterial = this._wipeMat;
    }
    this._wipeNode.active = false;

    this.applyScreenImmediate('title');
    this._ready = true;

    window.__phantasm = {
      goTo: (target) => {
        if (target === 'exit') {
          this.applyScreenImmediate('lobby');
          this._wipeMode = 'idle';
          this._wipeNode.active = false;
          this._exitModal.show();
          return;
        }
        this._exitModal.hide();
        this._wipeMode = 'idle';
        this._wipeNode.active = false;
        this.applyScreenImmediate(target);
      },
      replayBoot: () => {
        this._exitModal.hide();
        this._wipeMode = 'idle';
        this._wipeNode.active = false;
        this.applyScreenImmediate('title');
      },
      setWipeProgress: (p: number, mode: number = 0) => {
        if (p <= 0 || p >= 2) {
          this._wipeMode = 'idle';
          this._wipeNode.active = false;
        } else {
          this._wipeMode = 'manual';
          this._wipeProgress = p;
          this._wipeStyleMode = mode;
          this._wipeNode.active = true;
          this.syncWipeUniform();
        }
      },
      getState: () => ({
        screen: this._currentScreen,
        exitModalOpen: this._exitModal.root.active,
        stamina: this._state.stamina,
        credits: this._state.credits,
        crystals: this._state.crystals,
        gachaRemaining: this._state.gachaRemaining,
        charLevel: this._state.characters[this._state.selectedCharIndex].level,
      }),
    };
  }

  private transitionTo(target: PhantasmScreenId): void {
    if (this._wipeMode === 'in' || this._wipeMode === 'hold' || this._wipeMode === 'out') return;

    // Pick exact transition shader mode matching BV1hjkxz1EM8:
    // 1.0 = Title->Lobby white bloom + big white mosaic shatter
    // 2.0 = Sub-screen -> Lobby fast horizontal kinetic light streaks
    // 0.0 = Lobby -> Character / Gacha / Battle / Title heavy black/white pixel block wave
    if (this._currentScreen === 'title' && target === 'lobby') {
      this._wipeStyleMode = 1;
    } else if (target === 'lobby' && this._currentScreen !== 'title') {
      this._wipeStyleMode = 2;
    } else {
      this._wipeStyleMode = 0;
    }

    this._pendingScreen = target;
    this._wipeProgress = 0;
    this._wipeHoldTimer = 0;
    this._wipeMode = 'in';
    this._wipeNode.active = true;
    this._audio.playSfx('wipe');
    this.syncWipeUniform();
  }

  private applyScreenImmediate(id: PhantasmScreenId): void {
    this._currentScreen = id;
    this._titleScreen.hide();
    this._lobbyScreen.hide();
    this._characterScreen.hide();
    this._gachaScreen.hide();
    this._battleScreen.hide();

    switch (id) {
      case 'title':
        this._titleScreen.show();
        this._topBar.root.active = false;
        break;
      case 'lobby':
        this._lobbyScreen.show();
        this._topBar.root.active = true;
        this._topBar.setSubNavVisible(false);
        this._topBar.refresh();
        break;
      case 'character':
        this._characterScreen.show();
        this._topBar.root.active = true;
        this._topBar.setSubNavVisible(true);
        this._topBar.refresh();
        break;
      case 'gacha':
        this._gachaScreen.show();
        this._topBar.root.active = true;
        this._topBar.setSubNavVisible(true);
        this._topBar.refresh();
        break;
      case 'battle':
        this._battleScreen.show();
        this._topBar.root.active = true;
        this._topBar.setSubNavVisible(true);
        this._topBar.refresh();
        break;
    }
  }

  private showToast(msg: string): void {
    this._toastLbl.string = msg;
    this._toastNode.active = true;
    Tween.stopAllByTarget(this._toastOp);
    this._toastOp.opacity = 0;
    tween(this._toastOp)
      .to(0.14, { opacity: 255 })
      .delay(1.8)
      .to(0.28, { opacity: 0 })
      .call(() => {
        this._toastNode.active = false;
      })
      .start();
  }

  private syncWipeUniform(): void {
    if (!this._wipeMat) return;
    this._wipeMat.setProperty('wipeParams', new Vec4(this._wipeProgress, 16.0, 9.0, this._wipeStyleMode));
  }

  protected update(dt: number): void {
    if (!this._ready) return;
    this._elapsed += dt;

    if (this._backdropMat && this._backdropNode.active) {
      const sz = view.getVisibleSize();
      const aspect = sz.height > 0 ? sz.width / sz.height : 1.7777;
      const mode = this._currentScreen === 'character' || this._currentScreen === 'battle' ? 1.0 : 0.0;
      this._backdropMat.setProperty('params', new Vec4(this._elapsed, aspect, mode, 0.0));
    }

    if (this._wipeMode === 'in') {
      const speed = this._wipeStyleMode === 1 ? 2.6 : this._wipeStyleMode === 2 ? 4.2 : 3.2;
      this._wipeProgress += dt * speed;
      if (this._wipeProgress >= 1.0) {
        this._wipeProgress = 1.0;
        if (this._pendingScreen) {
          this.applyScreenImmediate(this._pendingScreen);
          this._pendingScreen = null;
        }
        if (this._wipeStyleMode === 0) {
          this._wipeMode = 'hold';
          this._wipeHoldTimer = 0.11;
        } else {
          this._wipeMode = 'out';
        }
      }
      this.syncWipeUniform();
    } else if (this._wipeMode === 'hold') {
      this._wipeHoldTimer -= dt;
      if (this._wipeHoldTimer <= 0) {
        this._wipeMode = 'out';
      }
    } else if (this._wipeMode === 'out') {
      const speed = this._wipeStyleMode === 1 ? 2.1 : this._wipeStyleMode === 2 ? 4.2 : 3.4;
      this._wipeProgress += dt * speed;
      if (this._wipeProgress >= 2.0) {
        this._wipeProgress = 0;
        this._wipeMode = 'idle';
        this._wipeNode.active = false;
      } else {
        this.syncWipeUniform();
      }
    }
  }
}
