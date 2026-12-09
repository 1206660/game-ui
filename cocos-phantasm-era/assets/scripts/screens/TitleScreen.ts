import {
  Color,
  Component,
  Graphics,
  HorizontalTextAlignment,
  Node,
  Sprite,
  SpriteFrame,
  Tween,
  UIOpacity,
  UITransform,
  Vec3,
  tween,
} from 'cc';
import { PhantasmGameState } from '../data/PhantasmModels';
import {
  PE_COLORS,
  PhantasmFonts,
  animatePopIn,
  attachButton,
  createIcon,
  createLabel,
  createNode,
  createRoundedCard,
  createSprite,
} from '../ui/PhantasmUIBuilder';

export interface TitleScreenCallbacks {
  onStartGame: () => void;
  onToggleMute: () => boolean;
  onOpenExit: () => void;
  onShowNotice: (msg: string) => void;
  onHover: () => void;
}

class TitleBootFX extends Component {
  private _gfx: Graphics | null = null;
  private _elapsed = 0;
  private _active = false;
  private _clickRippleAge = -1;
  private _clickX = 0;
  private _clickY = -280;
  private _motes: { x: number; y: number; r: number; sp: number; ph: number }[] = [];

  protected onLoad(): void {
    this._gfx = this.getComponent(Graphics) ?? this.addComponent(Graphics);
    const ut = this.getComponent(UITransform) ?? this.addComponent(UITransform);
    ut.setContentSize(1920, 1080);
    for (let i = 0; i < 24; i++) {
      this._motes.push({
        x: ((i * 197) % 1840) - 920,
        y: ((i * 131) % 980) - 490,
        r: 3 + (i % 4) * 2.2,
        sp: 14 + (i % 5) * 6,
        ph: i * 0.7,
      });
    }
  }

  public resetBoot(): void {
    this._elapsed = 0;
    this._active = true;
    this._clickRippleAge = -1;
  }

  public triggerClickRipple(x = 0, y = -280): void {
    this._clickX = x;
    this._clickY = y;
    this._clickRippleAge = 0;
  }

  protected update(dt: number): void {
    if (!this._gfx || !this._active) return;
    this._elapsed += dt;
    if (this._clickRippleAge >= 0) {
      this._clickRippleAge += dt;
    }

    const g = this._gfx;
    g.clear();
    const t = this._elapsed;

    // 1. Floating sunlit acid-lime / gold motes
    for (const m of this._motes) {
      const yy = ((m.y + t * m.sp + 540) % 1080) - 540;
      const xx = m.x + Math.sin(t * 0.9 + m.ph) * 22;
      const alpha = Math.floor(38 + 38 * Math.sin(t * 1.4 + m.ph));
      g.fillColor = new Color(216, 238, 36, alpha);
      g.circle(xx, yy, m.r);
      g.fill();
    }

    // 2. Orbital lime comet sweep (t = 0.75s .. 2.25s)
    if (t >= 0.75 && t <= 2.35) {
      const u = Math.min(1, (t - 0.75) / 1.5);
      const trailSteps = 18;
      for (let i = 0; i <= trailSteps; i++) {
        const subU = Math.max(0, u - (trailSteps - i) * 0.022);
        const ang = -0.35 + subU * 4.45;
        const px = Math.cos(ang) * (540 * (1 - subU * 0.85));
        const py = 100 + Math.sin(ang) * (250 * (1 - subU * 0.85));
        const ratio = i / trailSteps;
        const radius = 3 + ratio * 15;
        const alpha = Math.floor(ratio * ratio * 195);
        g.fillColor = new Color(208, 240, 20, alpha);
        g.circle(px, py, radius);
        g.fill();
      }
      // Bright white-lime comet head
      const angH = -0.35 + u * 4.45;
      const hx = Math.cos(angH) * (540 * (1 - u * 0.85));
      const hy = 100 + Math.sin(angH) * (250 * (1 - u * 0.85));
      g.fillColor = new Color(255, 255, 230, 245);
      g.circle(hx, hy, 12);
      g.fill();
    }

    // 3. Central energy orb collapse & title shockwave flare (t = 2.15s .. 3.15s)
    if (t >= 2.15 && t <= 3.15) {
      const k = (t - 2.15) / 1.0;
      const fade = 1.0 - k;
      const orbR = k < 0.35 ? 18 + (k / 0.35) * 95 : 113 + (k - 0.35) * 80;
      g.fillColor = new Color(210, 238, 16, Math.floor(175 * fade));
      g.circle(0, 96, orbR);
      g.fill();
      g.fillColor = new Color(245, 255, 195, Math.floor(220 * fade * fade));
      g.circle(0, 96, orbR * 0.45);
      g.fill();

      // Thin expanding precision halo ring
      g.strokeColor = new Color(224, 244, 30, Math.floor(215 * fade));
      g.lineWidth = 3.2;
      g.circle(0, 96, 40 + k * 460);
      g.stroke();
    }

    // 4. Start-click lime-cyan ripple flare
    if (this._clickRippleAge >= 0 && this._clickRippleAge < 0.7) {
      const k = this._clickRippleAge / 0.7;
      g.strokeColor = new Color(199, 224, 9, Math.floor(230 * (1 - k)));
      g.lineWidth = 4.0 * (1 - k * 0.5);
      g.circle(this._clickX, this._clickY, 16 + k * 150);
      g.stroke();
      g.strokeColor = new Color(46, 220, 235, Math.floor(190 * (1 - k)));
      g.lineWidth = 2.5;
      g.circle(this._clickX, this._clickY, 8 + k * 96);
      g.stroke();
    }
  }
}

/**
 * Title screen faithfully matching BV1hjkxz1EM8 sheet1 (t=0.0s .. 5.25s):
 * Pull-back camera + white mist dissolve -> orbital lime comet -> center flare ->
 * frameless stylized 幻梦纪元 + PHANTASM ERA -> staggered 16+ orange CADPA badge,
 * top-right slim white vertical utility bar, and hairline-flanked 点击进入游戏.
 */
export class TitleScreen {
  public readonly root: Node;
  private _bgSprite: Sprite;
  private _mistOverlay: Node;
  private _mistOp: UIOpacity;
  private _bootFx: TitleBootFX;
  private _titleGroup: Node;
  private _titleOp: UIOpacity;
  private _ctaRow: Node;
  private _ctaOp: UIOpacity;
  private _utilBar: Node;
  private _cadpaGroup: Node;
  private _uidNode: Node;
  private _startedClick = false;

  constructor(
    parent: Node,
    state: PhantasmGameState,
    fonts: PhantasmFonts,
    artMap: Map<string, SpriteFrame>,
    cb: TitleScreenCallbacks,
  ) {
    this.root = createNode('TitleScreen', parent, 0, 0, 1920, 1080);

    // 1. Sunlit sci-fi ring city backdrop
    this._bgSprite = createSprite('TitleBg', this.root, artMap.get('bg_title_city') ?? null, 0, 0, 1920, 1080);

    // 2. White startup mist veil
    this._mistOverlay = createRoundedCard('BootMist', this.root, 0, 0, 1920, 1080, 0, new Color(245, 248, 240, 255));
    this._mistOp = this._mistOverlay.addComponent(UIOpacity);

    // 3. Comet + orb flare + motes VFX layer
    const fxNode = createNode('TitleBootFX', this.root, 0, 0, 1920, 1080);
    this._bootFx = fxNode.addComponent(TitleBootFX);

    // 4. Frameless Title Typography Group ("幻梦纪元" + "PHANTASM ERA")
    this._titleGroup = createNode('TitleGroup', this.root, 0, 92, 1100, 260);
    this._titleOp = this._titleGroup.addComponent(UIOpacity);

    // Vibrant acid-lime angular shadow layer
    createLabel(
      this._titleGroup,
      '幻 梦 纪 元',
      -7,
      14,
      1020,
      150,
      112,
      new Color(199, 224, 9, 235),
      fonts.serifBold,
      HorizontalTextAlignment.CENTER,
      true,
    );
    // Crisp obsidian front Chinese title
    createLabel(
      this._titleGroup,
      '幻 梦 纪 元',
      0,
      20,
      1020,
      150,
      112,
      new Color(22, 24, 22, 255),
      fonts.serifBold,
      HorizontalTextAlignment.CENTER,
      true,
    );
    // Spaced PHANTASM ERA subtitle + hairline ornament
    createRoundedCard('SubRuleL', this._titleGroup, -235, -70, 96, 2, 1, new Color(36, 40, 34, 175));
    createLabel(
      this._titleGroup,
      'P H A N T A S M   E R A',
      0,
      -70,
      460,
      44,
      26,
      new Color(32, 36, 32, 235),
      fonts.serif,
      HorizontalTextAlignment.CENTER,
      true,
    );
    createRoundedCard('SubRuleR', this._titleGroup, 235, -70, 96, 2, 1, new Color(36, 40, 34, 175));

    // Full-screen interactive hotspot
    const triggerEnter = () => {
      if (this._startedClick) return;
      this._startedClick = true;
      this._bootFx.triggerClickRipple(0, -280);
      Tween.stopAllByTarget(this._bgSprite.node);
      tween(this._bgSprite.node).to(0.45, { scale: new Vec3(1.16, 1.16, 1) }, { easing: 'cubicIn' }).start();
      cb.onStartGame();
    };

    const skyClick = createNode('SkyStartHotspot', this.root, 0, -40, 1520, 760);
    attachButton(skyClick, triggerEnter, undefined, 1.0);

    // 5. Sleek flanking-line CTA ("———— 点击进入游戏 ————") matching sheet1
    this._ctaRow = createNode('BtnStartGame', this.root, 0, -280, 620, 56);
    this._ctaOp = this._ctaRow.addComponent(UIOpacity);
    createRoundedCard('CtaLineL', this._ctaRow, -185, 0, 170, 2, 1, new Color(32, 36, 32, 185));
    createLabel(
      this._ctaRow,
      '点击进入游戏',
      0,
      0,
      210,
      42,
      25,
      new Color(24, 28, 24, 245),
      fonts.sans,
      HorizontalTextAlignment.CENTER,
      true,
    );
    createRoundedCard('CtaLineR', this._ctaRow, 185, 0, 170, 2, 1, new Color(32, 36, 32, 185));
    attachButton(this._ctaRow, triggerEnter, cb.onHover);

    // 6. Top-right slim off-white vertical 4-icon bar matching sheet1
    this._utilBar = createRoundedCard(
      'TitleUtilBar',
      this.root,
      904,
      362,
      54,
      236,
      12,
      new Color(246, 248, 242, 232),
      new Color(160, 166, 152, 190),
    );
    const icons: { kind: 'power' | 'mute' | 'mic' | 'settings'; y: number; fn: () => void }[] = [
      { kind: 'power', y: 82, fn: cb.onOpenExit },
      {
        kind: 'mute',
        y: 28,
        fn: () => {
          const muted = cb.onToggleMute();
          cb.onShowNotice(muted ? '音效已静音' : '音效已开启');
        },
      },
      { kind: 'mic', y: -28, fn: () => cb.onShowNotice('语音战术频道待命中') },
      { kind: 'settings', y: -82, fn: () => cb.onShowNotice('画质设置：极高 60FPS // 抗锯齿开启') },
    ];
    for (const item of icons) {
      const b = createNode(`Util_${item.kind}`, this._utilBar, 0, item.y, 44, 44);
      createIcon(b, item.kind, 0, 0, 21, item.kind === 'power' ? PE_COLORS.textDark : new Color(48, 52, 46, 255));
      attachButton(b, item.fn, cb.onHover);
    }

    // 7. Bottom-left warm orange-amber 16+ CADPA badge matching sheet1
    this._cadpaGroup = createNode('CadpaGroup', this.root, -870, -456, 86, 102);
    const cadpa = createRoundedCard(
      'CadpaBadge',
      this._cadpaGroup,
      0,
      0,
      78,
      96,
      10,
      new Color(242, 152, 28, 255),
      new Color(255, 255, 255, 230),
    );
    createLabel(cadpa, '16+', 0, 16, 70, 42, 30, Color.WHITE, fonts.sans, HorizontalTextAlignment.CENTER, true);
    createLabel(cadpa, 'CADPA\n适龄提示', 0, -24, 72, 34, 12, Color.WHITE, fonts.sans, HorizontalTextAlignment.CENTER, true);
    attachButton(
      cadpa,
      () => cb.onShowNotice('CADPA 16+ 适龄提示：本游戏适用于年满16周岁及以上的用户，请注意合理安排游戏时间。'),
      cb.onHover,
    );

    // 8. Bottom-right UID tag
    this._uidNode = createLabel(
      this.root,
      `UID:${state.fullUid}`,
      760,
      -490,
      320,
      28,
      17,
      new Color(244, 246, 240, 235),
      fonts.sans,
      HorizontalTextAlignment.RIGHT,
      true,
    ).node;
  }

  public playBootSequence(): void {
    this._startedClick = false;
    this.root.active = true;
    const rootOp = this.root.getComponent(UIOpacity) ?? this.root.addComponent(UIOpacity);
    rootOp.opacity = 255;

    this._bootFx.resetBoot();

    // Background pull-back (1.32 -> 1.0) then idle breathe
    const bgNode = this._bgSprite.node;
    Tween.stopAllByTarget(bgNode);
    bgNode.setScale(new Vec3(1.32, 1.32, 1));
    tween(bgNode)
      .to(1.25, { scale: new Vec3(1.0, 1.0, 1) }, { easing: 'cubicOut' })
      .call(() => {
        tween(bgNode)
          .repeatForever(
            tween()
              .to(9.0, { scale: new Vec3(1.045, 1.045, 1) }, { easing: 'sineInOut' })
              .to(9.0, { scale: new Vec3(1.0, 1.0, 1) }, { easing: 'sineInOut' }),
          )
          .start();
      })
      .start();

    // Mist veil dissolves (235 -> 0)
    Tween.stopAllByTarget(this._mistOp);
    this._mistOp.opacity = 235;
    tween(this._mistOp).to(1.15, { opacity: 0 }, { easing: 'cubicOut' }).start();

    // Title slam in at t=2.45s
    Tween.stopAllByTarget(this._titleGroup);
    Tween.stopAllByTarget(this._titleOp);
    this._titleOp.opacity = 0;
    this._titleGroup.setScale(new Vec3(1.24, 1.24, 1));
    tween(this._titleGroup).delay(2.45).to(0.45, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
    tween(this._titleOp).delay(2.45).to(0.32, { opacity: 255 }, { easing: 'cubicOut' }).start();

    // CADPA & Right util bar & CTA unfold at t=3.05s..3.5s
    animatePopIn(this._cadpaGroup, 3.05, 0, -48, 0.9, 0.35);
    animatePopIn(this._uidNode, 3.05, 40, 0, 1.0, 0.3);

    Tween.stopAllByTarget(this._utilBar);
    const barOp = this._utilBar.getComponent(UIOpacity) ?? this._utilBar.addComponent(UIOpacity);
    Tween.stopAllByTarget(barOp);
    this._utilBar.setScale(new Vec3(1, 0.05, 1));
    barOp.opacity = 0;
    tween(this._utilBar).delay(3.15).to(0.34, { scale: new Vec3(1, 1, 1) }, { easing: 'cubicOut' }).start();
    tween(barOp).delay(3.15).to(0.24, { opacity: 255 }).start();

    // Flanking CTA line unfold + gentle pulse
    Tween.stopAllByTarget(this._ctaRow);
    Tween.stopAllByTarget(this._ctaOp);
    this._ctaRow.setScale(new Vec3(0.05, 1, 1));
    this._ctaOp.opacity = 0;
    tween(this._ctaRow).delay(3.35).to(0.42, { scale: new Vec3(1, 1, 1) }, { easing: 'cubicOut' }).start();
    tween(this._ctaOp)
      .delay(3.35)
      .to(0.28, { opacity: 255 })
      .call(() => {
        tween(this._ctaOp)
          .repeatForever(
            tween()
              .to(1.05, { opacity: 145 }, { easing: 'sineInOut' })
              .to(1.05, { opacity: 255 }, { easing: 'sineInOut' }),
          )
          .start();
      })
      .start();
  }

  public show(): void {
    this.playBootSequence();
  }

  public hide(): void {
    this._startedClick = false;
    Tween.stopAllByTarget(this.root);
    this.root.active = false;
  }
}
