import { Color, HorizontalTextAlignment, Label, Node } from 'cc';
import { PhantasmGameState } from '../data/PhantasmModels';
import {
  PE_COLORS,
  PhantasmFonts,
  attachButton,
  createIcon,
  createLabel,
  createNode,
  createRoundedCard,
} from '../ui/PhantasmUIBuilder';

export interface TopResourceBarCallbacks {
  onBack: () => void;
  onHome: () => void;
  onInfo: () => void;
  onRefillStamina: () => void;
  onAddCredits: () => void;
  onAddCrystals: () => void;
  onToggleAudio: () => void;
  onOpenSettings: () => void;
  onHover: () => void;
}

/**
 * Shared top telemetry bar:
 * - Left: 返回 | 主界面 | i pill when on sub-screens (Character/Gacha/Battle)
 * - Right: Trophy/Settings quick buttons + 体力 72/160 + | 金币 874541 + | 结晶 4825 +
 */
export class TopResourceBar {
  public readonly root: Node;
  private _navPill: Node;
  private _staminaLbl!: Label;
  private _creditsLbl!: Label;
  private _crystalsLbl!: Label;
  private _state: PhantasmGameState;

  constructor(
    parent: Node,
    state: PhantasmGameState,
    fonts: PhantasmFonts,
    cb: TopResourceBarCallbacks,
  ) {
    this._state = state;
    this.root = createNode('TopResourceBar', parent, 0, 492, 1920, 76);

    // 1. Sub-page back navigation pill (top-left, matching f_11.8 / f_17.2 / f_23.5)
    this._navPill = createRoundedCard(
      'SubNavPill',
      this.root,
      -768,
      0,
      308,
      46,
      23,
      new Color(24, 26, 24, 240),
      new Color(62, 66, 58, 220),
    );
    const backBtn = createNode('BtnBack', this._navPill, -96, 0, 96, 42);
    createIcon(backBtn, 'back', -26, 0, 18, PE_COLORS.textLight);
    createLabel(backBtn, '返回', 10, 0, 56, 30, 19, PE_COLORS.textLight, fonts.sans);
    attachButton(backBtn, cb.onBack, cb.onHover);

    createRoundedCard('Div1', this._navPill, -42, 0, 2, 22, 1, new Color(95, 100, 92, 200));

    const homeBtn = createNode('BtnHome', this._navPill, 22, 0, 110, 42);
    createIcon(homeBtn, 'home', -32, 0, 18, PE_COLORS.lime);
    createLabel(homeBtn, '主界面', 12, 0, 70, 30, 19, PE_COLORS.textLight, fonts.sans);
    attachButton(homeBtn, cb.onHome, cb.onHover);

    createRoundedCard('Div2', this._navPill, 84, 0, 2, 22, 1, new Color(95, 100, 92, 200));

    const infoBtn = createNode('BtnInfo', this._navPill, 118, 0, 44, 42);
    createIcon(infoBtn, 'info', 0, 0, 20, PE_COLORS.textLight);
    attachButton(infoBtn, cb.onInfo, cb.onHover);

    // 2. Quick utility icons beside currency pills on right-center
    const utilGroup = createNode('TopUtilGroup', this.root, 205, 0, 96, 44);
    const muteBtn = createRoundedCard('BtnMuteQuick', utilGroup, -24, 0, 40, 40, 12, PE_COLORS.cardWhite, PE_COLORS.borderSoft);
    createIcon(muteBtn, 'mute', 0, 0, 20, PE_COLORS.textDark);
    attachButton(muteBtn, cb.onToggleAudio, cb.onHover);

    const exitBtn = createRoundedCard('BtnExitQuick', utilGroup, 26, 0, 40, 40, 12, PE_COLORS.cardWhite, PE_COLORS.borderSoft);
    createIcon(exitBtn, 'power', 0, 0, 20, PE_COLORS.textDark);
    attachButton(exitBtn, cb.onOpenSettings, cb.onHover);

    // 3. Currency Pills (x = 385, 595, 800)
    this._staminaLbl = this.buildCurrencyPill(
      385,
      195,
      'lightning',
      PE_COLORS.lime,
      `${state.stamina}/${state.staminaMax}`,
      fonts,
      cb.onRefillStamina,
      cb.onHover,
    );
    this._creditsLbl = this.buildCurrencyPill(
      595,
      195,
      'coin',
      PE_COLORS.limeGold,
      `${state.credits}`,
      fonts,
      cb.onAddCredits,
      cb.onHover,
    );
    this._crystalsLbl = this.buildCurrencyPill(
      805,
      195,
      'diamond',
      PE_COLORS.cyanAccent,
      `${state.crystals}`,
      fonts,
      cb.onAddCrystals,
      cb.onHover,
    );
  }

  private buildCurrencyPill(
    x: number,
    w: number,
    icon: 'lightning' | 'coin' | 'diamond',
    iconCol: Color,
    initialText: string,
    fonts: PhantasmFonts,
    onPlus: () => void,
    onHover: () => void,
  ): Label {
    const pill = createRoundedCard(
      `Pill_${icon}`,
      this.root,
      x,
      0,
      w,
      44,
      22,
      new Color(246, 248, 242, 244),
      new Color(195, 202, 185, 220),
    );
    const badge = createRoundedCard(`IconBg_${icon}`, pill, -w * 0.5 + 24, 0, 32, 32, 16, new Color(22, 25, 22, 255));
    createIcon(badge, icon, 0, 0, 18, iconCol);

    const lbl = createLabel(
      pill,
      initialText,
      4,
      0,
      w - 92,
      30,
      20,
      PE_COLORS.textDark,
      fonts.sans,
      HorizontalTextAlignment.CENTER,
      true,
    );

    const plusBg = createRoundedCard(`Plus_${icon}`, pill, w * 0.5 - 22, 0, 30, 30, 15, PE_COLORS.cardDark);
    createIcon(plusBg, 'plus', 0, 0, 14, PE_COLORS.lime);
    attachButton(plusBg, onPlus, onHover);
    return lbl;
  }

  public setSubNavVisible(visible: boolean): void {
    this._navPill.active = visible;
  }

  public refresh(): void {
    this._staminaLbl.string = `${this._state.stamina}/${this._state.staminaMax}`;
    this._creditsLbl.string = `${this._state.credits}`;
    this._crystalsLbl.string = `${this._state.crystals}`;
  }
}
