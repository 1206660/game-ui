import { Color, EffectAsset, HorizontalTextAlignment, Label, Node, SpriteFrame, Tween, UIOpacity, Vec3, tween } from 'cc';
import { PhantasmGameState } from '../data/PhantasmModels';
import { AcidShape } from '../ui/AcidShape';
import { RadialProgressRing } from '../ui/RadialProgressRing';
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

export interface LobbyScreenCallbacks {
  onOpenCharacter: () => void;
  onOpenGacha: () => void;
  onOpenBattle: () => void;
  onOpenExit: () => void;
  onShowNotice: (msg: string) => void;
  onTouchHero: () => void;
  onHover: () => void;
}

/**
 * Main Lobby Hub with staggered entrance choreography, pixel-sparkle hero materialization,
 * lime promo wipe flash, and spinning 0% -> 37% Battle telemetry ring matching BV1hjkxz1EM8.
 */
export class LobbyScreen {
  public readonly root: Node;
  private _heroNode: Node;
  private _heroReveal: CharacterRevealFX;
  private _haloRing: Node;
  private _battleRing: RadialProgressRing;
  private _battlePctLbl: Label;
  private _promoFlash: Node;
  private _chatLbl!: Label;
  private _leftStagger: Node[] = [];
  private _rightStagger: Node[] = [];
  private _state: PhantasmGameState;

  constructor(
    parent: Node,
    state: PhantasmGameState,
    fonts: PhantasmFonts,
    artMap: Map<string, SpriteFrame>,
    revealEffect: EffectAsset | null,
    cb: LobbyScreenCallbacks,
  ) {
    this._state = state;
    this.root = createNode('LobbyScreen', parent, 0, 0, 1920, 1080);

    // 0. Subtle THEEND editorial background watermark behind hero
    createLabel(
      this.root,
      'THEEND',
      -10,
      36,
      1180,
      180,
      154,
      new Color(195, 204, 178, 55),
      fonts.serifBold,
      HorizontalTextAlignment.CENTER,
      true,
    );

    // 1. Subtle architectural radial halo behind center standee
    this._haloRing = createNode('LobbyCenterHalo', this.root, -20, 40, 620, 620);
    this._haloRing.addComponent(AcidShape).drawRing(295, 2.5, new Color(185, 208, 18, 125));

    // 2. Center Hero Standee with CharacterReveal shader materialization
    this._heroNode = createNode('HeroStandee', this.root, -20, -30, 500, 978);
    const heroSp = createSprite('HeroSprite', this._heroNode, artMap.get('char_lobby_sniper') ?? null, 0, 0, 500, 978);
    this._heroReveal = new CharacterRevealFX(heroSp, revealEffect, 24, 48);
    attachButton(this._heroNode, cb.onTouchHero, undefined, 0.99);

    // 3. LEFT COLUMN (x = -675)
    // 3a. Commander Profile Card (top-left)
    const profCard = createChamferCard(
      'CommanderProfile',
      this.root,
      -675,
      454,
      476,
      106,
      PE_COLORS.cardWhite,
      PE_COLORS.borderSoft,
      18,
      14,
    );
    const tri = createNode('ProfTriBar', profCard, 120, 46, 170, 6);
    tri.addComponent(AcidShape).drawTriColorBar(170, 6);

    const avFrame = createRoundedCard('AvatarBox', profCard, -182, 0, 82, 82, 12, PE_COLORS.cardDark, PE_COLORS.lime);
    createSprite('AvatarImg', avFrame, artMap.get('avatar_02') ?? null, 0, 0, 74, 74);

    const lvPill = createRoundedCard('LvPill', profCard, -98, 22, 66, 28, 8, PE_COLORS.lime);
    createLabel(lvPill, `LV ${state.commanderLevel}`, 0, 0, 60, 24, 16, PE_COLORS.textDark, fonts.sans, HorizontalTextAlignment.CENTER, true);
    createLabel(
      profCard,
      state.commanderName,
      54,
      20,
      240,
      34,
      23,
      PE_COLORS.textDark,
      fonts.sans,
      HorizontalTextAlignment.LEFT,
      true,
    );
    createLabel(
      profCard,
      `UID:${state.uid}`,
      18,
      -18,
      260,
      26,
      16,
      PE_COLORS.textMuted,
      fonts.sans,
      HorizontalTextAlignment.LEFT,
    );
    attachButton(profCard, () => cb.onShowNotice(`指挥官档案：${state.commanderName} (LV.${state.commanderLevel})`), cb.onHover);
    this._leftStagger.push(profCard);

    // 3b. Event Promo Mini-Banner ("美尼奥斯 UP!!") + acid-lime horizontal wipe flash
    const promo = createChamferCard(
      'MiniPromoBanner',
      this.root,
      -675,
      316,
      476,
      138,
      PE_COLORS.cardDark,
      PE_COLORS.lime,
      20,
      12,
    );
    createSprite('PromoImg', promo, artMap.get('banner_event') ?? null, 88, 0, 290, 132, new Color(255, 255, 255, 210));
    createRoundedCard('PromoLeftFade', promo, -108, 0, 254, 134, 6, new Color(16, 18, 17, 232));
    const upBadge = createRoundedCard('UpBadge', promo, -162, 34, 108, 26, 6, PE_COLORS.lime);
    createLabel(upBadge, '限时概率UP', 0, 0, 100, 22, 14, PE_COLORS.textDark, fonts.sans, HorizontalTextAlignment.CENTER, true);
    createLabel(promo, '美尼奥斯 UP!!', -95, -4, 230, 38, 26, PE_COLORS.textLight, fonts.sans, HorizontalTextAlignment.LEFT, true);
    createLabel(promo, '点击前往限定招募 >>', -95, -38, 230, 24, 15, PE_COLORS.limePale, fonts.sans, HorizontalTextAlignment.LEFT);
    this._promoFlash = createRoundedCard('PromoFlash', promo, 0, 0, 470, 132, 10, new Color(210, 238, 16, 230));
    this._promoFlash.addComponent(UIOpacity).opacity = 0;
    attachButton(promo, cb.onOpenGacha, cb.onHover);
    this._leftStagger.push(promo);

    // 3c. Three Stacked Navigation Cards: 活动公告 / 成就 / 目的点
    const navItems = [
      { title: '活动公告', sub: 'NOTICE // 03', y: 192, accent: true, msg: '活动公告：版本 3.8「幻梦纪元」登录赠礼活动火热进行中！' },
      { title: '成就', sub: 'TROPHY // 68%', y: 112, accent: false, msg: '成就总览：已完成 42 / 62 项战术档案目标。' },
      { title: '目的点', sub: 'WAYPOINT // S-04', y: 32, accent: false, msg: '当前主线目的点：推进药品调查 EP 03 净化任务。' },
    ];
    for (const item of navItems) {
      const card = createChamferCard(
        `Nav_${item.title}`,
        this.root,
        -675,
        item.y,
        476,
        66,
        item.accent ? new Color(26, 29, 25, 244) : PE_COLORS.cardWhite,
        item.accent ? PE_COLORS.lime : PE_COLORS.borderSoft,
        14,
        10,
      );
      createRoundedCard('Dot', card, -206, 0, 10, 28, 4, item.accent ? PE_COLORS.lime : PE_COLORS.textDark);
      createLabel(
        card,
        item.title,
        -75,
        0,
        220,
        36,
        22,
        item.accent ? PE_COLORS.textLight : PE_COLORS.textDark,
        fonts.sans,
        HorizontalTextAlignment.LEFT,
        true,
      );
      createLabel(
        card,
        item.sub,
        125,
        0,
        170,
        26,
        15,
        item.accent ? PE_COLORS.limePale : PE_COLORS.textMuted,
        fonts.sans,
        HorizontalTextAlignment.RIGHT,
      );
      attachButton(card, () => cb.onShowNotice(item.msg), cb.onHover);
      this._leftStagger.push(card);
    }

    // 3d. Live Chat Box ("幻想牛" / "宝多")
    const chatCard = createChamferCard(
      'ChatPreviewBox',
      this.root,
      -675,
      -175,
      476,
      276,
      new Color(246, 248, 242, 238),
      PE_COLORS.borderSoft,
      18,
      18,
    );
    const chatHeader = createRoundedCard('ChatHeader', chatCard, 0, 108, 456, 36, 8, new Color(24, 26, 24, 242));
    createLabel(chatHeader, '公共战术频道 // LIVE CHAT', -92, 0, 250, 26, 15, PE_COLORS.lime, fonts.sans, HorizontalTextAlignment.LEFT, true);
    const sendBtn = createRoundedCard('BtnQuickChat', chatHeader, 174, 0, 92, 26, 6, PE_COLORS.lime);
    createLabel(sendBtn, '发送信号', 0, 0, 86, 22, 14, PE_COLORS.textDark, fonts.sans, HorizontalTextAlignment.CENTER, true);
    attachButton(
      sendBtn,
      () => {
        state.chatMessages.push({ sender: '薇薇安莉亚', text: '各小队注意，准备进入药品调查双倍行动！' });
        if (state.chatMessages.length > 3) state.chatMessages.shift();
        this.refreshChat();
        cb.onShowNotice('已向公共战术频道发送指令信号');
      },
      cb.onHover,
    );

    this._chatLbl = createWrappedLabel(
      chatCard,
      '',
      0,
      -20,
      432,
      188,
      18,
      PE_COLORS.textDark,
      fonts.sans,
      HorizontalTextAlignment.LEFT,
    );
    this.refreshChat();
    this._leftStagger.push(chatCard);

    createLabel(
      this.root,
      'SECTOR ARCHIVE // NEURAL LINK CONNECTED',
      -675,
      -348,
      470,
      26,
      14,
      PE_COLORS.textMuted,
      fonts.sans,
      HorizontalTextAlignment.LEFT,
    );

    // 4. RIGHT BENTO GRID
    const utilStrip = createRoundedCard(
      'RightUtilStrip',
      this.root,
      675,
      400,
      446,
      48,
      14,
      new Color(246, 248, 242, 232),
      PE_COLORS.borderSoft,
    );
    const topIcons: { kind: 'trophy' | 'card' | 'settings'; x: number; fn: () => void }[] = [
      { kind: 'trophy', x: -145, fn: () => cb.onShowNotice('赛季排行榜：第 14 名 (战力评分 98,420)') },
      { kind: 'card', x: -55, fn: () => cb.onShowNotice('指挥官名片已复制至战术剪贴板') },
      { kind: 'settings', x: 35, fn: cb.onOpenExit },
    ];
    for (const ic of topIcons) {
      const b = createNode(`TopIcon_${ic.kind}`, utilStrip, ic.x, 0, 74, 38);
      createIcon(b, ic.kind, 0, 0, 22, PE_COLORS.textDark);
      attachButton(b, ic.fn, cb.onHover);
    }
    createLabel(utilStrip, 'SYSTEM // MENU', 142, 0, 140, 24, 14, PE_COLORS.textMuted, fonts.sans, HorizontalTextAlignment.RIGHT);
    this._rightStagger.push(utilStrip);

    // 4b. Row 1 Left: 活动
    const actTile = createChamferCard('Bento_Events', this.root, 538, 274, 174, 170, PE_COLORS.cardWhite, PE_COLORS.borderSoft, 18, 12);
    createRoundedCard('ActBadge', actTile, -42, 52, 62, 22, 6, PE_COLORS.lime);
    createLabel(actTile, 'EVENT', -42, 52, 60, 20, 12, PE_COLORS.textDark, fonts.sans, HorizontalTextAlignment.CENTER, true);
    createLabel(actTile, '活动', 0, -14, 150, 44, 30, PE_COLORS.textDark, fonts.sans, HorizontalTextAlignment.CENTER, true);
    createLabel(actTile, '2项进行中', 0, -50, 150, 24, 15, PE_COLORS.textMuted, fonts.sans);
    attachButton(actTile, () => cb.onShowNotice('限时活动「夏夜星巡」与「双倍调查」均已开启！'), cb.onHover);

    // 4c. Row 1 Right: Heroic Circular "战斗 THEEND 37%" Bento Card
    const battleCard = createChamferCard('Bento_Battle', this.root, 770, 236, 256, 246, PE_COLORS.cardDark, PE_COLORS.lime, 24, 24);
    const ringNode = createNode('BattleRing', battleCard, 0, 10, 210, 210);
    this._battleRing = ringNode.addComponent(RadialProgressRing);
    this._battleRing.configure(84, 12, state.battleProgressPct / 100);
    createLabel(battleCard, 'THEEND', 0, 42, 160, 22, 13, PE_COLORS.limePale, fonts.serifBold, HorizontalTextAlignment.CENTER, true);
    createLabel(battleCard, '战斗', 0, 10, 160, 42, 30, PE_COLORS.textLight, fonts.sans, HorizontalTextAlignment.CENTER, true);
    this._battlePctLbl = createLabel(battleCard, `${state.battleProgressPct}%`, 0, -24, 160, 30, 22, PE_COLORS.limeBright, fonts.sans, HorizontalTextAlignment.CENTER, true);
    createLabel(battleCard, 'SORTIE // EP 02', 0, -96, 220, 24, 14, PE_COLORS.limePale, fonts.sans);
    attachButton(battleCard, cb.onOpenBattle, cb.onHover);

    // 4d. Row 2 Left: 角色
    const charTile = createChamferCard('Bento_Character', this.root, 538, 118, 174, 114, PE_COLORS.lime, PE_COLORS.borderDark, 16, 10);
    createIcon(charTile, 'star4', -48, 22, 22, PE_COLORS.textDark);
    createLabel(charTile, '角色', 8, 8, 120, 42, 28, PE_COLORS.textDark, fonts.sans, HorizontalTextAlignment.CENTER, true);
    createLabel(charTile, 'OPERATOR // 4', 0, -28, 150, 22, 13, PE_COLORS.textDark, fonts.sans);
    attachButton(charTile, cb.onOpenCharacter, cb.onHover);

    // 4e. Row 3 Left: 邮件
    const mailTile = createChamferCard('Bento_Mail', this.root, 538, -18, 174, 132, PE_COLORS.cardWhite, PE_COLORS.borderSoft, 16, 12);
    createIcon(mailTile, 'mail', 0, 24, 30, PE_COLORS.textDark);
    createLabel(mailTile, '邮件', 0, -14, 140, 38, 25, PE_COLORS.textDark, fonts.sans, HorizontalTextAlignment.CENTER, true);
    createLabel(mailTile, '3 封未读', 0, -44, 140, 22, 14, PE_COLORS.textMuted, fonts.sans);
    attachButton(
      mailTile,
      () => {
        state.crystals += 160;
        cb.onShowNotice('已领取系统维护补偿邮件：幻梦结晶 +160');
      },
      cb.onHover,
    );

    // 4f. Row 3 Right: 招募
    const gachaTile = createChamferCard('Bento_Gacha', this.root, 770, 4, 256, 176, PE_COLORS.cardDark, PE_COLORS.lime, 20, 14);
    createIcon(gachaTile, 'gacha', -72, 28, 36, PE_COLORS.lime);
    createLabel(gachaTile, '特别招募 UP', 36, 34, 160, 24, 15, PE_COLORS.limePale, fonts.sans);
    createLabel(gachaTile, '招募', 0, -14, 200, 48, 34, PE_COLORS.textLight, fonts.sans, HorizontalTextAlignment.CENTER, true);
    const slashesG = createNode('GachaSlashes', gachaTile, 0, -56, 160, 20);
    slashesG.addComponent(AcidShape).drawDiagonalSlashes(160, 20, 7, PE_COLORS.lime, 3, 14);
    attachButton(gachaTile, cb.onOpenGacha, cb.onHover);

    // 4g. Row 4: 任务 & 好友
    const taskTile = createChamferCard('Bento_Tasks', this.root, 538, -168, 174, 134, PE_COLORS.cardWhite, PE_COLORS.borderSoft, 14, 14);
    createIcon(taskTile, 'task', 0, 24, 28, PE_COLORS.textDark);
    createLabel(taskTile, '任务', 0, -14, 140, 36, 25, PE_COLORS.textDark, fonts.sans, HorizontalTextAlignment.CENTER, true);
    createLabel(taskTile, 'DAILY 5/6', 0, -44, 140, 22, 13, PE_COLORS.textMuted, fonts.sans);
    attachButton(taskTile, () => cb.onShowNotice('每日战术任务进度：5/6 已完成，点击一键领取！'), cb.onHover);

    const friendTile = createChamferCard('Bento_Friends', this.root, 770, -168, 256, 134, PE_COLORS.cardWhite, PE_COLORS.borderSoft, 14, 14);
    createIcon(friendTile, 'friends', -64, 12, 32, PE_COLORS.textDark);
    createLabel(friendTile, '好友', 22, 12, 140, 40, 26, PE_COLORS.textDark, fonts.sans, HorizontalTextAlignment.LEFT, true);
    createLabel(friendTile, '在线助战：14 位', 0, -34, 210, 24, 15, PE_COLORS.textMuted, fonts.sans);
    attachButton(friendTile, () => cb.onShowNotice('当前共有 14 位好友支援干员在线可用。'), cb.onHover);

    this._rightStagger.push(battleCard, actTile, charTile, gachaTile, mailTile, taskTile, friendTile);

    // 4h. Row 5: 商城 / 背包 / 公会
    const smallTiles: { title: string; icon: 'shop' | 'bag' | 'guild'; x: number; w: number; msg: string }[] = [
      { title: '商城', icon: 'shop', x: 519, w: 136, msg: '军需商城：今日折扣补给箱已刷新。' },
      { title: '背包', icon: 'bag', x: 670, w: 136, msg: '战术仓库：当前持有突破材料 48 类。' },
      { title: '公会', icon: 'guild', x: 825, w: 146, msg: '幻梦协会「THEEND」：成员 28/30 在线。' },
    ];
    for (const st of smallTiles) {
      const tile = createChamferCard(`Bento_${st.title}`, this.root, st.x, -322, st.w, 128, PE_COLORS.cardDarkSoft, PE_COLORS.borderDark, 14, 10);
      createIcon(tile, st.icon, 0, 24, 28, PE_COLORS.lime);
      createLabel(tile, st.title, 0, -24, st.w - 16, 36, 22, PE_COLORS.textLight, fonts.sans, HorizontalTextAlignment.CENTER, true);
      attachButton(tile, () => cb.onShowNotice(st.msg), cb.onHover);
      this._rightStagger.push(tile);
    }
  }

  public refreshChat(): void {
    const lines = this._state.chatMessages.map((m) => `[${m.sender}] ${m.text}`).join('\n');
    this._chatLbl.string = lines;
  }

  public show(): void {
    this.root.active = true;
    this.refreshChat();

    const rootOp = this.root.getComponent(UIOpacity) ?? this.root.addComponent(UIOpacity);
    rootOp.opacity = 255;

    // 1. Hero standee pixel-sparkle materialization + halo pop + idle breathe
    Tween.stopAllByTarget(this._haloRing);
    this._haloRing.setScale(new Vec3(0.65, 0.65, 1));
    tween(this._haloRing).delay(0.1).to(0.55, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();

    Tween.stopAllByTarget(this._heroNode);
    this._heroNode.setPosition(new Vec3(-20, -64, 0));
    this._heroNode.setScale(new Vec3(1.06, 1.06, 1));
    this._heroReveal.play(0.62, 24, 48);
    tween(this._heroNode)
      .to(0.52, { position: new Vec3(-20, -30, 0), scale: new Vec3(1, 1, 1) }, { easing: 'cubicOut' })
      .call(() => {
        tween(this._heroNode)
          .repeatForever(
            tween()
              .to(2.8, { position: new Vec3(-20, -22, 0), scale: new Vec3(1.01, 1.015, 1) }, { easing: 'sineInOut' })
              .to(2.8, { position: new Vec3(-20, -30, 0), scale: new Vec3(1, 1, 1) }, { easing: 'sineInOut' }),
          )
          .start();
      })
      .start();

    // 2. Left column cascade + bright lime wipe across promo card
    this._leftStagger.forEach((n, idx) => {
      animatePopIn(n, 0.08 + idx * 0.065, -72, 0, 0.98, 0.36);
    });

    const pFlashOp = this._promoFlash.getComponent(UIOpacity)!;
    Tween.stopAllByTarget(pFlashOp);
    Tween.stopAllByTarget(this._promoFlash);
    pFlashOp.opacity = 0;
    this._promoFlash.setScale(new Vec3(0.1, 1, 1));
    tween(pFlashOp).delay(0.18).set({ opacity: 245 }).to(0.32, { opacity: 0 }, { easing: 'cubicOut' }).start();
    tween(this._promoFlash).delay(0.18).to(0.28, { scale: new Vec3(1, 1, 1) }, { easing: 'cubicOut' }).start();

    // 3. Right Bento grid cascade + animated 0% -> target% Battle ring spin-up
    this._rightStagger.forEach((n, idx) => {
      animatePopIn(n, 0.1 + idx * 0.045, 56, -12, 0.94, 0.34);
    });
    this._battleRing.animateTo(this._state.battleProgressPct / 100, 0.85, (pct) => {
      this._battlePctLbl.string = `${pct}%`;
    });
  }

  public hide(): void {
    Tween.stopAllByTarget(this._heroNode);
    this.root.active = false;
  }
}
