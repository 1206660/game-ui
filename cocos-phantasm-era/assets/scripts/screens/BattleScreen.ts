import { Color, HorizontalTextAlignment, Label, Node, SpriteFrame, Tween, UIOpacity, Vec3, tween } from 'cc';
import { PhantasmGameState } from '../data/PhantasmModels';
import { AcidShape } from '../ui/AcidShape';
import {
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
} from '../ui/PhantasmUIBuilder';

export interface BattleScreenCallbacks {
  onSweep: (staminaCost: number, dropQty: number, rewardName: string) => void;
  onStartSortie: (staminaCost: number, stageIndex: number) => void;
  onShowNotice: (msg: string) => void;
  onHover: () => void;
}

interface StageCardView {
  root: Node;
  highlight: Node;
  lockGroup: Node;
  statusLbl: Label;
  codeLbl: Label;
  titleLbl: Label;
  lvLbl: Label;
  dropLbl: Label;
}

/**
 * Battle / Investigation screen with staggered left categories, wiping lab banner,
 * wave-pop EP 01..EP 05 cards, and sliding bottom THEEND bar.
 */
export class BattleScreen {
  public readonly root: Node;
  private _state: PhantasmGameState;
  private _leftList!: Node;
  private _catCards: Node[] = [];
  private _catHighlights: Node[] = [];
  private _bannerFrame!: Node;
  private _bottomBar!: Node;
  private _bannerTitleLbl!: Label;
  private _bannerTagLbl!: Label;
  private _bannerSubLbl!: Label;
  private _dropSummaryLbl!: Label;
  private _sweepCostLbl!: Label;
  private _battleCostLbl!: Label;
  private _stageCards: StageCardView[] = [];

  constructor(
    parent: Node,
    state: PhantasmGameState,
    fonts: PhantasmFonts,
    artMap: Map<string, SpriteFrame>,
    cb: BattleScreenCallbacks,
  ) {
    this._state = state;
    this.root = createNode('BattleScreen', parent, 0, 0, 1920, 1080);

    // 1. LEFT CATEGORY TABS
    this._leftList = createChamferCard('BattleCategoryList', this.root, -736, -22, 352, 860, PE_COLORS.cardDark, PE_COLORS.borderDark, 20, 16);
    createLabel(this._leftList, 'OPERATION // 战术调查', 0, 392, 310, 30, 18, PE_COLORS.limePale, fonts.sans, HorizontalTextAlignment.CENTER, true);

    for (let i = 0; i < state.battleCategories.length; i++) {
      const cat = state.battleCategories[i];
      const cy = 272 - i * 132;
      const item = createChamferCard(`Cat_${i}`, this._leftList, 0, cy, 316, 110, new Color(26, 29, 26, 244), new Color(68, 72, 64, 200), 14, 10);
      const hi = createRoundedCard(`CatHi_${i}`, item, 0, 0, 316, 110, 10, new Color(199, 224, 9, 44), PE_COLORS.lime);
      this._catHighlights.push(hi);
      this._catCards.push(item);

      const tagBg = createRoundedCard(`CatTag_${i}`, item, -82, 26, 114, 24, 6, i === 1 ? PE_COLORS.lime : new Color(56, 62, 52, 255));
      createLabel(tagBg, cat.tag, 0, 0, 108, 22, 13, i === 1 ? PE_COLORS.textDark : PE_COLORS.textLight, fonts.sans, HorizontalTextAlignment.CENTER, true);
      createLabel(item, cat.title, -14, -14, 240, 36, 26, PE_COLORS.textLight, fonts.sans, HorizontalTextAlignment.LEFT, true);

      attachButton(
        item,
        () => {
          this._state.selectedBattleCategoryIndex = i;
          this._state.selectedStageIndex = 0;
          this.refresh();
          cb.onShowNotice(`切换调查区域：「${cat.title}」`);
        },
        cb.onHover,
      );
    }

    // 2. RIGHT STAGE PANEL
    const rightPanel = createChamferCard('BattleRightPanel', this.root, 186, -22, 1432, 860, PE_COLORS.cardWhite, PE_COLORS.borderSoft, 28, 22);

    // 2a. Top Lab Stage Banner
    this._bannerFrame = createChamferCard('StageBannerFrame', rightPanel, 0, 244, 1384, 336, PE_COLORS.cardDark, PE_COLORS.borderDark, 22, 16);
    createSprite('LabBgSprite', this._bannerFrame, artMap.get('bg_stage_lab') ?? null, 180, 0, 1020, 330, new Color(255, 255, 255, 228));
    createRoundedCard('BannerLeftScrim', this._bannerFrame, -370, 0, 640, 332, 8, new Color(14, 16, 15, 236));
    const tri = createNode('BannerTriBar', this._bannerFrame, -520, 154, 240, 8);
    tri.addComponent(AcidShape).drawTriColorBar(240, 8);

    const bannerTagPill = createRoundedCard('BannerTagPill', this._bannerFrame, -562, 104, 134, 34, 8, PE_COLORS.lime);
    this._bannerTagLbl = createLabel(bannerTagPill, '双倍掉落', 0, 0, 126, 26, 17, PE_COLORS.textDark, fonts.sans, HorizontalTextAlignment.CENTER, true);
    this._bannerTitleLbl = createLabel(this._bannerFrame, '药品调查', -420, 34, 420, 74, 58, PE_COLORS.textLight, fonts.sans, HorizontalTextAlignment.LEFT, true);
    this._bannerSubLbl = createLabel(this._bannerFrame, '', -340, -48, 580, 36, 19, PE_COLORS.limePale, fonts.sans, HorizontalTextAlignment.LEFT);

    const bSlashes = createNode('BannerSlashes', this._bannerFrame, -530, -118, 220, 22);
    bSlashes.addComponent(AcidShape).drawDiagonalSlashes(220, 22, 9, PE_COLORS.lime, 4, 16);

    // 2b. EP 01 .. EP 05 Horizontal Stage Selector Row
    for (let s = 0; s < 5; s++) {
      const sx = -548 + s * 274;
      const card = createChamferCard(`StageCard_${s}`, rightPanel, sx, -76, 254, 244, Color.WHITE, PE_COLORS.borderSoft, 18, 14);
      const hi = createRoundedCard(`StageHi_${s}`, card, 0, 0, 254, 244, 14, new Color(199, 224, 9, 32), PE_COLORS.lime);

      const codeBg = createRoundedCard(`CodeBg_${s}`, card, -54, 82, 112, 34, 8, PE_COLORS.cardDark);
      const codeLbl = createLabel(codeBg, `EP 0${s + 1}`, 0, 0, 102, 26, 19, PE_COLORS.limeBright, fonts.sans, HorizontalTextAlignment.CENTER, true);
      const statusLbl = createLabel(card, '已通关', 64, 82, 96, 26, 14, PE_COLORS.textMuted, fonts.sans, HorizontalTextAlignment.RIGHT, true);
      const titleLbl = createLabel(card, '第一实验室', 0, 18, 220, 38, 26, PE_COLORS.textDark, fonts.sans, HorizontalTextAlignment.CENTER, true);
      const lvLbl = createLabel(card, '推荐 LV.50', 0, -24, 220, 26, 16, PE_COLORS.textMuted, fonts.sans);
      const dropLbl = createLabel(card, '掉落 ×90', 0, -68, 220, 30, 19, PE_COLORS.textDark, fonts.sans, HorizontalTextAlignment.CENTER, true);

      const lockGroup = createRoundedCard(`LockMask_${s}`, card, 0, 0, 254, 244, 14, new Color(24, 26, 24, 252), new Color(70, 74, 68, 255));
      createIcon(lockGroup, 'lock', 0, 22, 42, PE_COLORS.limePale);
      createLabel(lockGroup, `EP 0${s + 1}`, 0, -34, 180, 30, 22, PE_COLORS.textLight, fonts.sans, HorizontalTextAlignment.CENTER, true);
      createLabel(lockGroup, '前置通关解锁', 0, -68, 200, 24, 15, PE_COLORS.textMuted, fonts.sans);

      this._stageCards.push({ root: card, highlight: hi, lockGroup, statusLbl, codeLbl, titleLbl, lvLbl, dropLbl });

      attachButton(
        card,
        () => {
          const cat = this._state.battleCategories[this._state.selectedBattleCategoryIndex];
          const st = cat.stages[s];
          if (!st.unlocked) {
            cb.onShowNotice(`关卡 ${st.code} 尚未解锁，请先通关前置关卡！`);
            return;
          }
          this._state.selectedStageIndex = s;
          this.refresh();
        },
        cb.onHover,
      );
    }

    // 2c. Bottom Dark "THEEND" Action Bar
    this._bottomBar = createChamferCard('BattleBottomBar', rightPanel, 0, -342, 1384, 134, PE_COLORS.cardDark, PE_COLORS.borderDark, 18, 14);
    createLabel(this._bottomBar, 'THEEND', -538, 26, 260, 42, 32, new Color(68, 74, 60, 190), fonts.serifBold, HorizontalTextAlignment.LEFT, true);
    this._dropSummaryLbl = createLabel(this._bottomBar, '预期掉落：90 活性稳定剂', -368, -22, 600, 38, 26, PE_COLORS.textLight, fonts.sans, HorizontalTextAlignment.LEFT, true);

    const sweepBtn = createChamferCard('BtnSweep', this._bottomBar, 162, 0, 296, 82, new Color(46, 50, 46, 255), PE_COLORS.borderSoft, 14, 10);
    createLabel(sweepBtn, '战术扫荡', -40, 0, 160, 42, 27, PE_COLORS.textLight, fonts.sans, HorizontalTextAlignment.CENTER, true);
    createIcon(sweepBtn, 'lightning', 64, 0, 22, PE_COLORS.lime);
    this._sweepCostLbl = createLabel(sweepBtn, '60', 100, 0, 56, 32, 23, PE_COLORS.limePale, fonts.sans, HorizontalTextAlignment.LEFT, true);
    attachButton(
      sweepBtn,
      () => {
        const cat = this._state.battleCategories[this._state.selectedBattleCategoryIndex];
        const st = cat.stages[this._state.selectedStageIndex];
        cb.onSweep(st.sweepCost, st.dropQty, cat.rewardName);
        this.refresh();
      },
      cb.onHover,
    );

    const battleBtn = createChamferCard('BtnBattle', this._bottomBar, 504, 0, 336, 82, PE_COLORS.lime, new Color(138, 160, 5, 255), 14, 10);
    createLabel(battleBtn, '准备战斗', -44, 0, 170, 42, 28, PE_COLORS.textDark, fonts.sans, HorizontalTextAlignment.CENTER, true);
    createIcon(battleBtn, 'lightning', 62, 0, 22, PE_COLORS.textDark);
    this._battleCostLbl = createLabel(battleBtn, '10', 98, 0, 56, 32, 23, PE_COLORS.textDark, fonts.sans, HorizontalTextAlignment.LEFT, true);
    const slashesB = createNode('BattleSlashes', battleBtn, -142, 0, 28, 24);
    slashesB.addComponent(AcidShape).drawDiagonalSlashes(28, 24, 3, PE_COLORS.textDark, 3, 7);
    attachButton(
      battleBtn,
      () => {
        const cat = this._state.battleCategories[this._state.selectedBattleCategoryIndex];
        const idx = this._state.selectedStageIndex;
        const st = cat.stages[idx];
        cb.onStartSortie(st.battleCost, idx);
        this.refresh();
      },
      cb.onHover,
    );

    this.refresh();
  }

  public refresh(): void {
    const cat = this._state.battleCategories[this._state.selectedBattleCategoryIndex];
    this._bannerTitleLbl.string = cat.title;
    this._bannerTagLbl.string = cat.tag;
    this._bannerSubLbl.string = cat.subtitle;

    for (let i = 0; i < this._catHighlights.length; i++) {
      this._catHighlights[i].active = i === this._state.selectedBattleCategoryIndex;
    }

    const activeStage = cat.stages[this._state.selectedStageIndex] ?? cat.stages[0];
    this._dropSummaryLbl.string = `预期掉落：${activeStage.dropQty} ${cat.rewardName}`;
    this._sweepCostLbl.string = `${activeStage.sweepCost}`;
    this._battleCostLbl.string = `${activeStage.battleCost}`;

    for (let s = 0; s < this._stageCards.length; s++) {
      const st = cat.stages[s];
      const view = this._stageCards[s];
      view.codeLbl.string = st.code;
      view.titleLbl.string = st.title;
      view.lvLbl.string = `推荐 LV.${st.recommendedLv}`;
      view.dropLbl.string = `掉落 ×${st.dropQty}`;
      view.statusLbl.string = st.cleared ? '★ 已通关' : '已解锁';
      view.lockGroup.active = !st.unlocked;
      view.highlight.active = s === this._state.selectedStageIndex && st.unlocked;
    }
  }

  public show(): void {
    this.root.active = true;
    const op = this.root.getComponent(UIOpacity) ?? this.root.addComponent(UIOpacity);
    op.opacity = 255;

    animatePopIn(this._leftList, 0.04, -100, 0, 1.0, 0.34);
    this._catCards.forEach((c, idx) => animatePopIn(c, 0.1 + idx * 0.05, -48, 0, 0.96, 0.28));

    Tween.stopAllByTarget(this._bannerFrame);
    const bOp = this._bannerFrame.getComponent(UIOpacity) ?? this._bannerFrame.addComponent(UIOpacity);
    bOp.opacity = 0;
    this._bannerFrame.setScale(new Vec3(0.92, 1, 1));
    tween(this._bannerFrame).delay(0.1).to(0.36, { scale: new Vec3(1, 1, 1) }, { easing: 'cubicOut' }).start();
    tween(bOp).delay(0.1).to(0.28, { opacity: 255 }).start();

    this._stageCards.forEach((sc, idx) => animatePopIn(sc.root, 0.16 + idx * 0.055, 0, -34, 0.94, 0.3));
    animatePopIn(this._bottomBar, 0.28, 0, -44, 0.98, 0.32);

    this.refresh();
  }

  public hide(): void {
    this.root.active = false;
  }
}
