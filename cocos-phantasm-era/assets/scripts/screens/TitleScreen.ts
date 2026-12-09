import { Color, HorizontalTextAlignment, Node, Sprite, SpriteFrame, Tween, UIOpacity, Vec3, tween } from 'cc';
import { PhantasmGameState } from '../data/PhantasmModels';
import { AcidShape } from '../ui/AcidShape';
import {
  PE_COLORS,
  PhantasmFonts,
  attachButton,
  createIcon,
  createLabel,
  createNode,
  createRoundedCard,
  createSprite,
  showNodeFade,
} from '../ui/PhantasmUIBuilder';

export interface TitleScreenCallbacks {
  onStartGame: () => void;
  onToggleMute: () => boolean;
  onOpenExit: () => void;
  onShowNotice: (msg: string) => void;
  onHover: () => void;
}

/**
 * Title screen matching BV1hjkxz1EM8 f_4.0.png:
 * Sunlit sci-fi ring-city backdrop, bold obsidian/acid-lime "幻梦纪元 / PHANTASM ERA",
 * pulsing "点击进入游戏", bottom-left 16+ CADPA badge, top-right 4-icon utility capsule.
 */
export class TitleScreen {
  public readonly root: Node;
  private _bgSprite: Sprite;
  private _ctaBtn: Node;
  private _ctaOpacity: UIOpacity;

  constructor(
    parent: Node,
    state: PhantasmGameState,
    fonts: PhantasmFonts,
    artMap: Map<string, SpriteFrame>,
    cb: TitleScreenCallbacks,
  ) {
    this.root = createNode('TitleScreen', parent, 0, 0, 1920, 1080);

    // Full-screen sunlit futuristic ring city
    this._bgSprite = createSprite('TitleBg', this.root, artMap.get('bg_title_city') ?? null, 0, 0, 1920, 1080);
    tween(this._bgSprite.node)
      .repeatForever(
        tween()
          .to(9.0, { scale: new Vec3(1.045, 1.045, 1) }, { easing: 'sineInOut' })
          .to(9.0, { scale: new Vec3(1.0, 1.0, 1) }, { easing: 'sineInOut' }),
      )
      .start();

    // Subtle editorial scrim band over upper sky to anchor typography
    createRoundedCard('TitleScrim', this.root, 0, 82, 1340, 290, 24, new Color(244, 246, 238, 175), new Color(255, 255, 255, 190));

    // Hairline lime top accent & diagonal hazard bar
    createRoundedCard('LimeRuleTop', this.root, 0, 214, 720, 4, 2, PE_COLORS.lime);
    const slashes = createNode('TitleSlashes', this.root, -490, 152, 120, 26);
    slashes.addComponent(AcidShape).drawDiagonalSlashes(120, 26, 6, PE_COLORS.lime, 4, 14);

    // Version micro tag
    createLabel(
      this.root,
      'PROTOCOL VER. 3.8 // SECTOR-09 ARCHIVE',
      0,
      190,
      620,
      26,
      16,
      PE_COLORS.textMuted,
      fonts.sans,
      HorizontalTextAlignment.CENTER,
    );

    // Acid-lime shadow layer + crisp black Chinese Title "幻 梦 纪 元"
    createLabel(
      this.root,
      '幻 梦 纪 元',
      6,
      116,
      960,
      130,
      98,
      PE_COLORS.lime,
      fonts.serifBold,
      HorizontalTextAlignment.CENTER,
      true,
    );
    createLabel(
      this.root,
      '幻 梦 纪 元',
      0,
      122,
      960,
      130,
      98,
      PE_COLORS.textDark,
      fonts.serifBold,
      HorizontalTextAlignment.CENTER,
      true,
    );

    // English editorial title "PHANTASM ERA"
    createLabel(
      this.root,
      'P H A N T A S M   E R A',
      0,
      22,
      820,
      54,
      34,
      PE_COLORS.textDark,
      fonts.serif,
      HorizontalTextAlignment.CENTER,
      true,
    );

    // Full-area clickable glass layer behind CTA so clicking sky also enters
    const skyClick = createNode('SkyStartHotspot', this.root, 0, -40, 1460, 720);
    attachButton(skyClick, cb.onStartGame, undefined, 1.0);

    // Bottom-center pulsing pill CTA "点击进入游戏"
    this._ctaBtn = createRoundedCard(
      'BtnStartGame',
      this.root,
      0,
      -285,
      410,
      72,
      36,
      new Color(18, 20, 18, 240),
      PE_COLORS.lime,
    );
    this._ctaOpacity = this._ctaBtn.addComponent(UIOpacity);
    createRoundedCard('PulseDotL', this._ctaBtn, -148, 0, 12, 12, 6, PE_COLORS.limeBright);
    createLabel(
      this._ctaBtn,
      '点击进入游戏',
      4,
      0,
      260,
      46,
      28,
      PE_COLORS.textLight,
      fonts.sans,
      HorizontalTextAlignment.CENTER,
      true,
    );
    createRoundedCard('PulseDotR', this._ctaBtn, 148, 0, 12, 12, 6, PE_COLORS.limeBright);
    attachButton(this._ctaBtn, cb.onStartGame, cb.onHover);

    tween(this._ctaOpacity)
      .repeatForever(
        tween()
          .to(1.05, { opacity: 175 }, { easing: 'sineInOut' })
          .to(1.05, { opacity: 255 }, { easing: 'sineInOut' }),
      )
      .start();

    // Top-right vertical 4-icon utility capsule (Power, Mute, Mic, Settings)
    const utilBar = createRoundedCard(
      'TitleUtilBar',
      this.root,
      892,
      345,
      64,
      276,
      32,
      new Color(20, 22, 20, 232),
      new Color(88, 94, 80, 200),
    );
    const icons: { kind: 'power' | 'mute' | 'mic' | 'settings'; y: number; fn: () => void }[] = [
      { kind: 'power', y: 96, fn: cb.onOpenExit },
      {
        kind: 'mute',
        y: 32,
        fn: () => {
          const muted = cb.onToggleMute();
          cb.onShowNotice(muted ? '音效已静音' : '音效已开启');
        },
      },
      { kind: 'mic', y: -32, fn: () => cb.onShowNotice('语音战术频道待命中') },
      { kind: 'settings', y: -96, fn: () => cb.onShowNotice('画质设置：极高 60FPS // 抗锯齿开启') },
    ];
    for (const item of icons) {
      const b = createNode(`Util_${item.kind}`, utilBar, 0, item.y, 48, 48);
      createIcon(b, item.kind, 0, 0, 24, item.kind === 'power' ? PE_COLORS.lime : PE_COLORS.textLight);
      attachButton(b, item.fn, cb.onHover);
    }

    // Bottom-left 16+ CADPA badge & health notice
    const cadpa = createRoundedCard(
      'CadpaBadge',
      this.root,
      -875,
      -465,
      78,
      94,
      10,
      PE_COLORS.cardDark,
      PE_COLORS.lime,
    );
    createLabel(cadpa, '16+', 0, 14, 70, 42, 28, PE_COLORS.limeBright, fonts.sans, HorizontalTextAlignment.CENTER, true);
    createLabel(cadpa, 'CADPA\n适龄提示', 0, -24, 72, 34, 12, PE_COLORS.textLight, fonts.sans, HorizontalTextAlignment.CENTER);
    attachButton(
      cadpa,
      () => cb.onShowNotice('CADPA 16+ 适龄提示：本游戏适用于年满16周岁及以上的用户，请注意合理安排游戏时间。'),
      cb.onHover,
    );

    createLabel(
      this.root,
      '(当前已使用0分钟，建议游玩30分钟)',
      -620,
      -490,
      410,
      28,
      16,
      new Color(32, 36, 30, 215),
      fonts.sans,
      HorizontalTextAlignment.LEFT,
    );

    // Bottom-right UID tag
    createLabel(
      this.root,
      `UID:${state.fullUid}`,
      760,
      -490,
      320,
      28,
      18,
      PE_COLORS.textDark,
      fonts.sans,
      HorizontalTextAlignment.RIGHT,
      true,
    );
  }

  public show(): void {
    showNodeFade(this.root, 0.25);
  }

  public hide(): void {
    Tween.stopAllByTarget(this.root);
    this.root.active = false;
  }
}
