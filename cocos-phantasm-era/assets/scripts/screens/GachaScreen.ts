import {
  BlockInputEvents,
  Color,
  EffectAsset,
  HorizontalTextAlignment,
  Label,
  Node,
  SpriteFrame,
  Tween,
  UIOpacity,
  Vec3,
  tween,
} from 'cc';
import { PhantasmGameState } from '../data/PhantasmModels';
import { AcidShape } from '../ui/AcidShape';
import {
  CharacterRevealFX,
  PE_COLORS,
  PhantasmFonts,
  animatePopIn,
  attachButton,
  createChamferCard,
  createIcon,
  createLabel,
  createNode,
  createRoundedCard,
  createSprite,
  createWrappedLabel,
} from '../ui/PhantasmUIBuilder';

export interface GachaScreenCallbacks {
  onPull: (count: number, cost: number) => void;
  onShowNotice: (msg: string) => void;
  onHover: () => void;
}

/**
 * Gacha Recruitment screen with 2-stage dynamic Trio bloom entrance, staggered pool tabs,
 * featured name chip cascade, and interactive pull result modal.
 */
export class GachaScreen {
  public readonly root: Node;
  private _state: PhantasmGameState;
  private _leftList!: Node;
  private _poolCards: Node[] = [];
  private _poolHighlightNodes: Node[] = [];
  private _trioHolder!: Node;
  private _trioReveal!: CharacterRevealFX;
  private _poolTitleLbl!: Label;
  private _poolSubLbl!: Label;
  private _poolBadgeLbl!: Label;
  private _countdownLbl!: Label;
  private _pityLbl!: Label;
  private _featuredChips: Node[] = [];
  private _featuredLbls: Label[] = [];
  private _bottomStrip!: Node;
  private _resultOverlay!: Node;
  private _resultBodyLbl!: Label;
  private _resultTitleLbl!: Label;

  constructor(
    parent: Node,
    state: PhantasmGameState,
    fonts: PhantasmFonts,
    artMap: Map<string, SpriteFrame>,
    revealEffect: EffectAsset | null,
    cb: GachaScreenCallbacks,
  ) {
    this._state = state;
    this.root = createNode('GachaScreen', parent, 0, 0, 1920, 1080);

    // 1. LEFT DARK POOL LIST (x = -736, y = -22, w = 352, h = 860)
    this._leftList = createChamferCard('GachaPoolList', this.root, -736, -22, 352, 860, PE_COLORS.cardDark, PE_COLORS.borderDark, 20, 16);
    createLabel(this._leftList, 'RECRUIT // 干员招募', 0, 392, 310, 30, 18, PE_COLORS.limePale, fonts.sans, HorizontalTextAlignment.CENTER, true);

    for (let i = 0; i < state.gachaPools.length; i++) {
      const p = state.gachaPools[i];
      const py = 282 - i * 116;
      const item = createChamferCard(`Pool_${i}`, this._leftList, 0, py, 316, 98, new Color(26, 29, 26, 244), new Color(68, 72, 64, 200), 14, 10);
      const hi = createRoundedCard(`PoolHi_${i}`, item, 0, 0, 316, 98, 10, new Color(199, 224, 9, 44), PE_COLORS.lime);
      this._poolHighlightNodes.push(hi);
      this._poolCards.push(item);

      const badge = createRoundedCard(`PoolBadge_${i}`, item, -92, 22, 92, 24, 6, i === 1 ? PE_COLORS.lime : new Color(56, 62, 52, 255));
      createLabel(badge, p.badge, 0, 0, 88, 22, 13, i === 1 ? PE_COLORS.textDark : PE_COLORS.textLight, fonts.sans, HorizontalTextAlignment.CENTER, true);
      createLabel(item, p.period, 74, 22, 140, 22, 13, PE_COLORS.limePale, fonts.sans, HorizontalTextAlignment.RIGHT);
      createLabel(item, p.title, -14, -14, 240, 34, 24, PE_COLORS.textLight, fonts.sans, HorizontalTextAlignment.LEFT, true);

      attachButton(
        item,
        () => {
          this._state.selectedGachaPoolIndex = i;
          this.refresh();
          this.playTrioEntrance();
          cb.onShowNotice(`切换招募卡池：「${p.title}」`);
        },
        cb.onHover,
      );
    }

    const depotBtn = createRoundedCard('BtnDepot', this._leftList, -78, -372, 148, 56, 14, new Color(36, 40, 36, 255), PE_COLORS.borderSoft);
    createLabel(depotBtn, '仓库', 0, 0, 120, 34, 22, PE_COLORS.textLight, fonts.sans, HorizontalTextAlignment.CENTER, true);
    attachButton(depotBtn, () => cb.onShowNotice('招募信标仓库：当前持有寻访凭证 12 枚'), cb.onHover);

    const exBtn = createRoundedCard('BtnExchange', this._leftList, 78, -372, 148, 56, 14, new Color(36, 40, 36, 255), PE_COLORS.lime);
    createLabel(exBtn, '兑换', 0, 0, 120, 34, 22, PE_COLORS.limeBright, fonts.sans, HorizontalTextAlignment.CENTER, true);
    attachButton(exBtn, () => cb.onShowNotice('寻访参数兑换商店：可用信标兑换 6★ 干员'), cb.onHover);

    // 2. RIGHT BANNER SHOWCASE (x = 186, y = -22, w = 1432, h = 860)
    const stage = createChamferCard('GachaShowcase', this.root, 186, -22, 1432, 860, PE_COLORS.cardWhite, PE_COLORS.borderSoft, 28, 22);

    createRoundedCard('LimeSplashBg', stage, 140, 20, 1080, 620, 32, new Color(233, 238, 198, 140));
    this._poolSubLbl = createLabel(
      stage,
      'SPECIAL RECRUITMENT',
      155,
      332,
      1060,
      110,
      82,
      new Color(214, 220, 196, 175),
      fonts.serifBold,
      HorizontalTextAlignment.CENTER,
      true,
    );

    // Trio character artwork with CharacterRevealFX
    this._trioHolder = createNode('TrioArtHolder', stage, 170, -18, 1060, 634);
    const trioSp = createSprite('TrioArtSprite', this._trioHolder, artMap.get('char_gacha_trio') ?? null, 0, 0, 1060, 634);
    this._trioReveal = new CharacterRevealFX(trioSp, revealEffect, 32, 24);

    // Top-left Banner Header & Timer
    const badgePill = createRoundedCard('ActiveBadgePill', stage, -616, 355, 114, 34, 8, PE_COLORS.cardDark);
    this._poolBadgeLbl = createLabel(badgePill, '新手', 0, 0, 104, 28, 18, PE_COLORS.limeBright, fonts.sans, HorizontalTextAlignment.CENTER, true);

    this._poolTitleLbl = createLabel(
      stage,
      '特别招募',
      -460,
      275,
      430,
      82,
      68,
      PE_COLORS.textDark,
      fonts.sans,
      HorizontalTextAlignment.LEFT,
      true,
    );
    const cdPill = createRoundedCard('CountdownPill', stage, -508, 202, 320, 38, 10, new Color(24, 26, 24, 232));
    this._countdownLbl = createLabel(cdPill, '23天18时42秒', 0, 0, 290, 28, 19, PE_COLORS.limePale, fonts.sans, HorizontalTextAlignment.CENTER, true);

    // Featured Trio Name Chips
    for (let f = 0; f < 3; f++) {
      const chip = createChamferCard(`FeatChip_${f}`, stage, -536, 98 - f * 66, 248, 52, new Color(20, 22, 20, 232), PE_COLORS.lime, 12, 8);
      createIcon(chip, 'star4', -92, 0, 18, PE_COLORS.limeBright);
      const fl = createLabel(chip, '克萝兰', 14, 0, 170, 32, 22, PE_COLORS.textLight, fonts.sans, HorizontalTextAlignment.LEFT, true);
      this._featuredChips.push(chip);
      this._featuredLbls.push(fl);
    }

    // Bottom Bar
    this._bottomStrip = createChamferCard('GachaBottomStrip', stage, 0, -356, 1372, 112, new Color(22, 24, 22, 244), PE_COLORS.borderDark, 18, 14);
    this._pityLbl = createLabel(
      this._bottomStrip,
      `剩余招募次数：${state.gachaRemaining} / ${state.gachaMax}`,
      -410,
      0,
      460,
      44,
      28,
      PE_COLORS.textLight,
      fonts.sans,
      HorizontalTextAlignment.LEFT,
      true,
    );

    const pull1Btn = createChamferCard('BtnPull1', this._bottomStrip, 165, 0, 300, 76, new Color(46, 50, 46, 255), PE_COLORS.borderSoft, 14, 10);
    createLabel(pull1Btn, '一次招募', -42, 0, 160, 40, 26, PE_COLORS.textLight, fonts.sans, HorizontalTextAlignment.CENTER, true);
    createIcon(pull1Btn, 'diamond', 62, 0, 22, PE_COLORS.cyanAccent);
    createLabel(pull1Btn, '160', 105, 0, 68, 32, 22, PE_COLORS.limePale, fonts.sans, HorizontalTextAlignment.LEFT, true);

    const pull10Btn = createChamferCard('BtnPull10', this._bottomStrip, 505, 0, 326, 76, PE_COLORS.lime, new Color(138, 160, 5, 255), 14, 10);
    createLabel(pull10Btn, '十次招募', -52, 0, 168, 40, 26, PE_COLORS.textDark, fonts.sans, HorizontalTextAlignment.CENTER, true);
    createIcon(pull10Btn, 'diamond', 52, 0, 22, PE_COLORS.textDark);
    createLabel(pull10Btn, '1600', 104, 0, 76, 32, 22, PE_COLORS.textDark, fonts.sans, HorizontalTextAlignment.LEFT, true);
    const pullSlashes = createNode('Pull10Slashes', pull10Btn, -138, 0, 28, 24);
    pullSlashes.addComponent(AcidShape).drawDiagonalSlashes(28, 24, 3, PE_COLORS.textDark, 3, 7);

    const triggerPull = (count: number, cost: number) => {
      cb.onPull(count, cost);
      this.refresh();
      this.showResultPopup(count);
    };
    attachButton(pull1Btn, () => triggerPull(1, 160), cb.onHover);
    attachButton(pull10Btn, () => triggerPull(10, 1600), cb.onHover);

    // 3. IN-SCREEN GACHA RESULT MODAL OVERLAY
    this._resultOverlay = createNode('GachaResultOverlay', this.root, 0, 0, 1920, 1080);
    this._resultOverlay.addComponent(BlockInputEvents);
    createRoundedCard('ResScrim', this._resultOverlay, 0, 0, 1920, 1080, 0, new Color(10, 12, 10, 185));
    const card = createChamferCard('ResCard', this._resultOverlay, 0, 0, 920, 440, new Color(244, 246, 238, 252), PE_COLORS.lime, 26, 20);
    const resTri = createNode('ResTri', card, 300, 206, 220, 10);
    resTri.addComponent(AcidShape).drawTriColorBar(220, 10);
    this._resultTitleLbl = createLabel(card, '招募结果 // SIGNAL ACQUIRED', 0, 155, 760, 48, 34, PE_COLORS.textDark, fonts.sans, HorizontalTextAlignment.CENTER, true);
    this._resultBodyLbl = createWrappedLabel(card, '', 0, 18, 780, 190, 23, PE_COLORS.textDark, fonts.sans, HorizontalTextAlignment.CENTER);
    const closeResBtn = createChamferCard('BtnCloseResult', card, 0, -145, 280, 64, PE_COLORS.cardDark, PE_COLORS.lime, 14, 10);
    createLabel(closeResBtn, '确认收下 ////', 0, 0, 240, 38, 24, PE_COLORS.limeBright, fonts.sans, HorizontalTextAlignment.CENTER, true);
    attachButton(closeResBtn, () => {
      this._resultOverlay.active = false;
    });
    this._resultOverlay.active = false;

    this.refresh();
  }

  private playTrioEntrance(): void {
    Tween.stopAllByTarget(this._trioHolder);
    this._trioHolder.setPosition(new Vec3(220, -34, 0));
    this._trioHolder.setScale(new Vec3(1.14, 1.14, 1));
    this._trioReveal.play(0.62, 32, 24);
    tween(this._trioHolder)
      .to(0.58, { position: new Vec3(170, -18, 0), scale: new Vec3(1, 1, 1) }, { easing: 'cubicOut' })
      .call(() => {
        tween(this._trioHolder)
          .repeatForever(
            tween()
              .to(3.4, { position: new Vec3(170, -10, 0) }, { easing: 'sineInOut' })
              .to(3.4, { position: new Vec3(170, -18, 0) }, { easing: 'sineInOut' }),
          )
          .start();
      })
      .start();
  }

  private showResultPopup(count: number): void {
    const pool = this._state.gachaPools[this._state.selectedGachaPoolIndex];
    const [a, b, c] = pool.featuredNames;
    if (count === 1) {
      this._resultTitleLbl.string = `单次招募完成 // ${pool.title}`;
      this._resultBodyLbl.string = `★★★★★★  SSR干员 「${a}」\n同步获得：幻梦契约书 ×1 · 高级战术芯片 ×2`;
    } else {
      this._resultTitleLbl.string = `十次招募完成 // ${pool.title}`;
      this._resultBodyLbl.string = `★★★★★★  SSR干员 「${a}」 ×1  (UP保底计数已更新)\n★★★★★   SR干员  「${b}」 ×2  · 「${c}」 ×1\n★★★★     R级战术支援档案 ×6`;
    }
    this._resultOverlay.active = true;
    const op = this._resultOverlay.getComponent(UIOpacity) ?? this._resultOverlay.addComponent(UIOpacity);
    op.opacity = 0;
    tween(op).to(0.18, { opacity: 255 }).start();
  }

  public refresh(): void {
    const pool = this._state.gachaPools[this._state.selectedGachaPoolIndex];
    this._poolTitleLbl.string = pool.title;
    this._poolSubLbl.string = pool.subtitle;
    this._poolBadgeLbl.string = pool.badge;
    this._countdownLbl.string = pool.countdown;
    this._pityLbl.string = `剩余招募次数：${this._state.gachaRemaining} / ${this._state.gachaMax}`;

    for (let i = 0; i < 3; i++) {
      this._featuredLbls[i].string = pool.featuredNames[i] ?? '';
    }
    for (let i = 0; i < this._poolHighlightNodes.length; i++) {
      this._poolHighlightNodes[i].active = i === this._state.selectedGachaPoolIndex;
    }
  }

  public show(): void {
    this._resultOverlay.active = false;
    this.root.active = true;
    const op = this.root.getComponent(UIOpacity) ?? this.root.addComponent(UIOpacity);
    op.opacity = 255;

    animatePopIn(this._leftList, 0.04, -100, 0, 1.0, 0.34);
    this._poolCards.forEach((p, idx) => animatePopIn(p, 0.1 + idx * 0.05, -48, 0, 0.96, 0.28));

    this.playTrioEntrance();
    animatePopIn(this._poolTitleLbl.node, 0.14, -40, 14, 0.94, 0.36);
    this._featuredChips.forEach((ch, idx) => animatePopIn(ch, 0.22 + idx * 0.06, -54, 0, 0.96, 0.28));
    animatePopIn(this._bottomStrip, 0.28, 0, -48, 0.98, 0.32);

    this.refresh();
  }

  public hide(): void {
    Tween.stopAllByTarget(this._trioHolder);
    this.root.active = false;
  }
}
