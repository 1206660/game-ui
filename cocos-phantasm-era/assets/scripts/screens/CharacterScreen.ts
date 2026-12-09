import { Color, EffectAsset, HorizontalTextAlignment, Label, Node, Sprite, SpriteFrame, Tween, UIOpacity, UITransform, Vec3, tween } from 'cc';
import { PhantasmGameState } from '../data/PhantasmModels';
import { AcidShape } from '../ui/AcidShape';
import {
  CharacterRevealFX,
  PE_COLORS,
  PhantasmFonts,
  animateCountUp,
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

export interface CharacterScreenCallbacks {
  onLevelUp: () => void;
  onPromote: () => void;
  onShowNotice: (msg: string) => void;
  onHover: () => void;
}

/**
 * Character detail screen with pixel-sparkle operator materialization, rolling numeric stats,
 * staggered 6-star reveal, skill pop-ins, and lime CTA wipe.
 */
export class CharacterScreen {
  public readonly root: Node;
  private _state: PhantasmGameState;
  private _artMap: Map<string, SpriteFrame>;
  private _standeeSprite!: Sprite;
  private _standeeNode!: Node;
  private _standeeReveal!: CharacterRevealFX;
  private _leftPanel!: Node;
  private _rightPanel!: Node;
  private _lvLbl!: Label;
  private _lvFill!: Node;
  private _nameLbl!: Label;
  private _codeLbl!: Label;
  private _atkLbl!: Label;
  private _defLbl!: Label;
  private _intLbl!: Label;
  private _hpLbl!: Label;
  private _skillDescLbl!: Label;
  private _starNodes: Node[] = [];
  private _skillCards: Node[] = [];
  private _promoBtn!: Node;
  private _avatarCards: Node[] = [];
  private _avatarHighlights: Node[] = [];
  private _skillHighlights: Node[] = [];
  private _selectedSkillIdx = 0;

  constructor(
    parent: Node,
    state: PhantasmGameState,
    fonts: PhantasmFonts,
    artMap: Map<string, SpriteFrame>,
    revealEffect: EffectAsset | null,
    cb: CharacterScreenCallbacks,
  ) {
    this._state = state;
    this._artMap = artMap;
    this.root = createNode('CharacterScreen', parent, 0, 0, 1920, 1080);

    // 1. LEFT OBSIDIAN OPERATOR CAROUSEL (x = -730, y = -22, w = 360, h = 860)
    this._leftPanel = createChamferCard('LeftCarousel', this.root, -730, -22, 360, 860, PE_COLORS.cardDark, PE_COLORS.borderDark, 22, 16);
    createLabel(this._leftPanel, 'THEEND', 0, 392, 320, 46, 34, new Color(55, 62, 50, 180), fonts.serifBold, HorizontalTextAlignment.CENTER, true);
    createLabel(this._leftPanel, 'ROSTER // 干员档案', 0, 355, 300, 24, 15, PE_COLORS.limePale, fonts.sans);

    for (let i = 0; i < state.characters.length; i++) {
      const ch = state.characters[i];
      const cy = 240 - i * 142;
      const item = createChamferCard(`CharSlot_${i}`, this._leftPanel, 0, cy, 316, 124, new Color(28, 31, 28, 245), new Color(68, 72, 64, 210), 14, 10);
      const hi = createRoundedCard(`Hi_${i}`, item, -148, 0, 8, 92, 4, PE_COLORS.lime);
      this._avatarHighlights.push(hi);
      this._avatarCards.push(item);

      const avBox = createRoundedCard(`Av_${i}`, item, -92, 0, 88, 88, 12, PE_COLORS.cardDarkSoft, PE_COLORS.borderSoft);
      createSprite('Img', avBox, artMap.get(ch.avatarKey) ?? null, 0, 0, 82, 82);
      createLabel(item, ch.name, 42, 18, 160, 34, 24, PE_COLORS.textLight, fonts.sans, HorizontalTextAlignment.LEFT, true);
      createLabel(item, `LV ${ch.level}  •  ★${ch.stars}`, 42, -16, 160, 26, 16, PE_COLORS.limePale, fonts.sans, HorizontalTextAlignment.LEFT);
      attachButton(
        item,
        () => {
          this._state.selectedCharIndex = i;
          this._selectedSkillIdx = 0;
          this.refresh(true);
          cb.onShowNotice(`已切换干员档案：${ch.name}`);
        },
        cb.onHover,
      );
    }

    const tutBtn = createRoundedCard('BtnTutorial', this._leftPanel, -78, -372, 148, 56, 14, new Color(36, 40, 36, 255), PE_COLORS.borderSoft);
    createLabel(tutBtn, '教学', 0, 0, 120, 34, 22, PE_COLORS.textLight, fonts.sans, HorizontalTextAlignment.CENTER, true);
    attachButton(tutBtn, () => cb.onShowNotice('干员战术教学视频模块已就绪'), cb.onHover);

    const outfitBtn = createRoundedCard('BtnOutfit', this._leftPanel, 78, -372, 148, 56, 14, new Color(36, 40, 36, 255), PE_COLORS.lime);
    createLabel(outfitBtn, '服饰', 0, 0, 120, 34, 22, PE_COLORS.limeBright, fonts.sans, HorizontalTextAlignment.CENTER, true);
    attachButton(outfitBtn, () => cb.onShowNotice('已装备默认「初始战术服」'), cb.onHover);

    // 2. CENTER STANDEE (with CharacterRevealFX)
    const halo = createNode('CharHaloBg', this.root, -170, 50, 560, 560);
    halo.addComponent(AcidShape).drawRing(250, 3, new Color(46, 198, 214, 110));
    this._standeeNode = createNode('CharStandeeNode', this.root, -170, -40, 680, 940);
    this._standeeSprite = createSprite('CharStandeeSprite', this._standeeNode, artMap.get('char_detail_pistols') ?? null, 0, 0, 680, 940);
    this._standeeReveal = new CharacterRevealFX(this._standeeSprite, revealEffect, 28, 48);

    // 3. RIGHT DETAIL INFO PANEL (x = 528, y = -22, w = 740, h = 860)
    this._rightPanel = createChamferCard('RightCharPanel', this.root, 528, -22, 740, 860, new Color(246, 248, 242, 245), PE_COLORS.borderSoft, 26, 20);

    this._nameLbl = createLabel(this._rightPanel, '克里希思', -135, 355, 360, 68, 54, PE_COLORS.textDark, fonts.sans, HorizontalTextAlignment.LEFT, true);
    this._codeLbl = createLabel(this._rightPanel, 'KRISYS // TACTICAL', -135, 304, 360, 28, 17, PE_COLORS.textMuted, fonts.sans, HorizontalTextAlignment.LEFT);

    for (let s = 0; s < 6; s++) {
      const star = createIcon(this._rightPanel, 'star4', -296 + s * 34, 258, 24, PE_COLORS.lime);
      this._starNodes.push(star.node);
    }
    const tag1 = createRoundedCard('Tag1', this._rightPanel, -65, 258, 72, 30, 8, PE_COLORS.cardDark);
    createLabel(tag1, '盾击', 0, 0, 66, 24, 16, PE_COLORS.limeBright, fonts.sans);
    const tag2 = createRoundedCard('Tag2', this._rightPanel, 18, 258, 72, 30, 8, PE_COLORS.cardDark);
    createLabel(tag2, '控制', 0, 0, 66, 24, 16, PE_COLORS.textLight, fonts.sans);

    const lvCol = createRoundedCard('LvMeterCard', this._rightPanel, 245, 268, 164, 210, 16, PE_COLORS.cardDark, PE_COLORS.lime);
    createLabel(lvCol, 'LV', -38, 66, 50, 28, 20, PE_COLORS.limePale, fonts.sans);
    this._lvLbl = createLabel(lvCol, '86', 22, 58, 90, 56, 46, PE_COLORS.limeBright, fonts.sans, HorizontalTextAlignment.RIGHT, true);
    createRoundedCard('LvTrack', lvCol, 0, 10, 128, 12, 6, new Color(46, 52, 44, 255));
    this._lvFill = createRoundedCard('LvFill', lvCol, -12, 10, 104, 12, 6, PE_COLORS.lime);
    const upBtn = createRoundedCard('BtnLevelUp', lvCol, 0, -54, 128, 48, 12, PE_COLORS.lime);
    createLabel(upBtn, '提升 UP', 0, 0, 118, 32, 20, PE_COLORS.textDark, fonts.sans, HorizontalTextAlignment.CENTER, true);
    attachButton(
      upBtn,
      () => {
        const cur = this._state.characters[this._state.selectedCharIndex];
        if (cur.level < cur.maxLevel) {
          cur.level += 1;
          cur.atk += 14;
          cur.def += 6;
          cur.hp += 9;
          this.refresh(false);
          cb.onLevelUp();
        } else {
          cb.onShowNotice(`${cur.name} 已达到当前阶段等级上限 LV.${cur.maxLevel}`);
        }
      },
      cb.onHover,
    );

    createLabel(this._rightPanel, '基础能力 // BASE STATS', -160, 186, 320, 30, 20, PE_COLORS.textDark, fonts.sans, HorizontalTextAlignment.LEFT, true);

    const statDefs: { title: string; icon: 'atk' | 'def' | 'int' | 'hp'; x: number; y: number }[] = [
      { title: '攻击', icon: 'atk', x: -165, y: 120 },
      { title: '防御', icon: 'def', x: 75, y: 120 },
      { title: '智慧', icon: 'int', x: -165, y: 46 },
      { title: '体力', icon: 'hp', x: 75, y: 46 },
    ];
    const statLabels: Label[] = [];
    for (const sd of statDefs) {
      const box = createRoundedCard(`Stat_${sd.title}`, this._rightPanel, sd.x, sd.y, 224, 60, 12, Color.WHITE, PE_COLORS.borderSoft);
      createIcon(box, sd.icon, -78, 0, 24, PE_COLORS.textDark);
      createLabel(box, sd.title, -20, 0, 80, 28, 20, PE_COLORS.textMuted, fonts.sans, HorizontalTextAlignment.LEFT);
      const val = createLabel(box, '0', 62, 0, 88, 34, 26, PE_COLORS.textDark, fonts.sans, HorizontalTextAlignment.RIGHT, true);
      statLabels.push(val);
    }
    this._atkLbl = statLabels[0];
    this._defLbl = statLabels[1];
    this._intLbl = statLabels[2];
    this._hpLbl = statLabels[3];

    const traits = ['境界之眼', '蛇恐'];
    for (let t = 0; t < traits.length; t++) {
      const tr = createRoundedCard(`Trait_${t}`, this._rightPanel, -165 + t * 240, -34, 224, 48, 12, new Color(224, 228, 214, 240), PE_COLORS.borderSoft);
      createIcon(tr, 'lock', -78, 0, 18, PE_COLORS.textMuted);
      createLabel(tr, traits[t], 10, 0, 140, 28, 18, PE_COLORS.textMuted, fonts.sans, HorizontalTextAlignment.LEFT, true);
      attachButton(tr, () => cb.onShowNotice(`特质「${traits[t]}」将在晋升后自动觉醒解锁。`), cb.onHover);
    }

    createLabel(this._rightPanel, '技能 // TACTICAL SKILLS', -160, -96, 340, 30, 20, PE_COLORS.textDark, fonts.sans, HorizontalTextAlignment.LEFT, true);
    for (let k = 0; k < 3; k++) {
      const skCard = createChamferCard(`Skill_${k}`, this._rightPanel, -195 + k * 195, -182, 178, 114, PE_COLORS.cardDark, PE_COLORS.borderDark, 14, 10);
      const hi = createRoundedCard(`SkHi_${k}`, skCard, 0, 50, 150, 6, 3, PE_COLORS.lime);
      this._skillHighlights.push(hi);
      this._skillCards.push(skCard);
      createIcon(skCard, k === 0 ? 'atk' : k === 1 ? 'shield' : 'crosshair', -48, 14, 26, PE_COLORS.limeBright);
      createLabel(skCard, `RANK 1`, 24, 14, 90, 26, 16, PE_COLORS.limePale, fonts.sans, HorizontalTextAlignment.RIGHT, true);
      const skName = ['脉冲双星', '相位立场', '临界封锁'][k];
      createLabel(skCard, skName, 0, -24, 156, 30, 19, PE_COLORS.textLight, fonts.sans, HorizontalTextAlignment.CENTER, true);
      attachButton(
        skCard,
        () => {
          this._selectedSkillIdx = k;
          this.refresh(false);
        },
        cb.onHover,
      );
    }

    const skDescBox = createRoundedCard('SkillDescBox', this._rightPanel, 0, -274, 650, 52, 10, Color.WHITE, PE_COLORS.borderSoft);
    this._skillDescLbl = createWrappedLabel(skDescBox, '', 0, 0, 620, 44, 16, PE_COLORS.textDark, fonts.sans, HorizontalTextAlignment.LEFT);

    this._promoBtn = createChamferCard('BtnPromote', this._rightPanel, 0, -358, 650, 74, PE_COLORS.lime, new Color(135, 155, 6, 255), 18, 14);
    createLabel(this._promoBtn, '晋升', -32, 0, 180, 46, 32, PE_COLORS.textDark, fonts.sans, HorizontalTextAlignment.CENTER, true);
    const slashesP = createNode('PromoSlashes', this._promoBtn, 92, 0, 84, 24);
    slashesP.addComponent(AcidShape).drawDiagonalSlashes(84, 24, 5, PE_COLORS.textDark, 3.5, 12);
    attachButton(
      this._promoBtn,
      () => {
        const ch = this._state.characters[this._state.selectedCharIndex];
        ch.atk += 28;
        ch.def += 12;
        this.refresh(false);
        cb.onPromote();
      },
      cb.onHover,
    );

    this.refresh(false);
  }

  public refresh(animateCharChange = false): void {
    const ch = this._state.characters[this._state.selectedCharIndex];
    this._nameLbl.string = ch.name;
    this._codeLbl.string = ch.codename;
    this._lvLbl.string = `${ch.level}`;

    const sf = this._artMap.get(ch.standeeKey);
    if (sf) {
      this._standeeSprite.spriteFrame = sf;
      const ut = this._standeeSprite.node.getComponent(UITransform);
      if (ch.standeeKey === 'char_gacha_trio') {
        ut?.setContentSize(760, 460);
      } else if (ch.standeeKey === 'char_lobby_sniper') {
        ut?.setContentSize(490, 955);
      } else {
        ut?.setContentSize(680, 940);
      }
    }

    const ratio = Math.min(1, ch.level / ch.maxLevel);
    if (animateCharChange) {
      this.playStandeeReveal();
      this.playStatsCountUp(ch);
      Tween.stopAllByTarget(this._lvFill);
      this._lvFill.setScale(new Vec3(0.05, 1, 1));
      tween(this._lvFill).delay(0.12).to(0.45, { scale: new Vec3(ratio, 1, 1) }, { easing: 'cubicOut' }).start();
    } else {
      this._atkLbl.string = `${ch.atk}`;
      this._defLbl.string = `${ch.def}`;
      this._intLbl.string = `${ch.int}`;
      this._hpLbl.string = `${ch.hp}`;
      this._lvFill.setScale(new Vec3(ratio, 1, 1));
    }

    for (let i = 0; i < this._avatarHighlights.length; i++) {
      this._avatarHighlights[i].active = i === this._state.selectedCharIndex;
    }
    for (let k = 0; k < this._skillHighlights.length; k++) {
      this._skillHighlights[k].active = k === this._selectedSkillIdx;
    }
    const activeSkill = ch.skills[this._selectedSkillIdx] ?? ch.skills[0];
    this._skillDescLbl.string = `[${activeSkill.name}] ${activeSkill.desc}`;
  }

  private playStatsCountUp(ch: { atk: number; def: number; int: number; hp: number }): void {
    animateCountUp(this._atkLbl, ch.atk, 0.52, 0.12);
    animateCountUp(this._defLbl, ch.def, 0.52, 0.16);
    animateCountUp(this._intLbl, ch.int, 0.52, 0.2);
    animateCountUp(this._hpLbl, ch.hp, 0.52, 0.24);
  }

  private playStandeeReveal(): void {
    Tween.stopAllByTarget(this._standeeNode);
    this._standeeNode.setPosition(new Vec3(-170, -68, 0));
    this._standeeNode.setScale(new Vec3(1.05, 1.05, 1));
    this._standeeReveal.play(0.55, 28, 48);
    tween(this._standeeNode)
      .to(0.46, { position: new Vec3(-170, -40, 0), scale: new Vec3(1, 1, 1) }, { easing: 'cubicOut' })
      .call(() => {
        tween(this._standeeNode)
          .repeatForever(
            tween()
              .to(3.0, { position: new Vec3(-170, -32, 0) }, { easing: 'sineInOut' })
              .to(3.0, { position: new Vec3(-170, -40, 0) }, { easing: 'sineInOut' }),
          )
          .start();
      })
      .start();
  }

  public show(): void {
    this.root.active = true;
    const op = this.root.getComponent(UIOpacity) ?? this.root.addComponent(UIOpacity);
    op.opacity = 255;

    animatePopIn(this._leftPanel, 0.04, -120, 0, 1.0, 0.34);
    this._avatarCards.forEach((c, idx) => animatePopIn(c, 0.12 + idx * 0.055, -50, 0, 0.96, 0.3));

    animatePopIn(this._rightPanel, 0.06, 120, 0, 1.0, 0.36);
    this._starNodes.forEach((st, idx) => animatePopIn(st, 0.18 + idx * 0.04, 0, 10, 0.35, 0.25));
    this._skillCards.forEach((sk, idx) => animatePopIn(sk, 0.26 + idx * 0.06, 0, -24, 0.88, 0.3));

    Tween.stopAllByTarget(this._promoBtn);
    this._promoBtn.setScale(new Vec3(0.15, 1, 1));
    tween(this._promoBtn).delay(0.3).to(0.36, { scale: new Vec3(1, 1, 1) }, { easing: 'cubicOut' }).start();

    this.refresh(true);
  }

  public hide(): void {
    Tween.stopAllByTarget(this._standeeNode);
    this.root.active = false;
  }
}
