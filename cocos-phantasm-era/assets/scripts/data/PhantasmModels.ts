export type PhantasmScreenId = 'title' | 'lobby' | 'character' | 'gacha' | 'battle';

export interface CharacterProfile {
  id: string;
  name: string;
  codename: string;
  level: number;
  maxLevel: number;
  stars: number;
  tags: string[];
  atk: number;
  def: number;
  int: number;
  hp: number;
  traits: { name: string; locked: boolean }[];
  skills: { name: string; rank: number; desc: string }[];
  standeeKey: string;
  avatarKey: string;
}

export interface GachaPoolData {
  id: string;
  title: string;
  subtitle: string;
  period: string;
  badge: string;
  countdown: string;
  featuredNames: string[];
  singleCost: number;
  tenCost: number;
}

export interface BattleStageItem {
  code: string;
  title: string;
  recommendedLv: number;
  unlocked: boolean;
  cleared: boolean;
  dropQty: number;
  sweepCost: number;
  battleCost: number;
}

export interface BattleCategoryData {
  id: string;
  title: string;
  tag: string;
  subtitle: string;
  rewardName: string;
  stages: BattleStageItem[];
}

export class PhantasmGameState {
  public uid = '874541175';
  public fullUid = '8745411751020';
  public commanderLevel = 76;
  public commanderName = 'PROF. 薇薇安莉亚';
  public stamina = 72;
  public staminaMax = 160;
  public credits = 874541;
  public crystals = 4825;
  public battleProgressPct = 37;
  public gachaRemaining = 27;
  public gachaMax = 90;
  public selectedCharIndex = 0;
  public selectedGachaPoolIndex = 1;
  public selectedBattleCategoryIndex = 1;
  public selectedStageIndex = 0;
  public isMuted = false;

  public chatMessages: { sender: string; text: string }[] = [
    { sender: '幻想牛', text: '新限定招募「特别招募」今日双倍概率，27发保底稳稳拿下！' },
    { sender: '宝多', text: '药品调查 EP 02 刷完直接够晋升材料了，效率拉满。' },
  ];

  public characters: CharacterProfile[] = [
    {
      id: 'krisys',
      name: '克里希思',
      codename: 'KRISYS // TACTICAL',
      level: 86,
      maxLevel: 90,
      stars: 6,
      tags: ['盾击', '控制'],
      atk: 792,
      def: 295,
      int: 83,
      hp: 194,
      traits: [
        { name: '境界之眼', locked: true },
        { name: '蛇恐', locked: true },
      ],
      skills: [
        { name: '脉冲双星', rank: 1, desc: '双枪连射造成 185% 动能伤害并附加破盾标记。' },
        { name: '相位立场', rank: 1, desc: '展开量子护壁吸收 320 点伤害，持续 6 秒。' },
        { name: '临界封锁', rank: 1, desc: '对目标区域施加 2.4 秒强控制并降低 30% 防御。' },
      ],
      standeeKey: 'char_detail_pistols',
      avatarKey: 'avatar_01',
    },
    {
      id: 'menios',
      name: '美尼奥斯',
      codename: 'MENIOS // SNIPER',
      level: 80,
      maxLevel: 90,
      stars: 6,
      tags: ['狙击', '穿透'],
      atk: 915,
      def: 184,
      int: 112,
      hp: 162,
      traits: [
        { name: '零度瞄准', locked: false },
        { name: '夜枭协议', locked: true },
      ],
      skills: [
        { name: '轨炮穿刺', rank: 2, desc: '蓄力射击贯穿一条直线上所有敌方单位。' },
        { name: '战术迷彩', rank: 1, desc: '进入 4 秒光学隐匿并提升 28% 暴击率。' },
        { name: '终焉光环', rank: 1, desc: '锁定弱点发动超远距轨道精确打击。' },
      ],
      standeeKey: 'char_lobby_sniper',
      avatarKey: 'avatar_02',
    },
    {
      id: 'penelope',
      name: '佩列洛佩',
      codename: 'PENELOPE // RECON',
      level: 74,
      maxLevel: 90,
      stars: 5,
      tags: ['侦察', '支援'],
      atk: 648,
      def: 240,
      int: 138,
      hp: 188,
      traits: [
        { name: '全息视界', locked: false },
        { name: '频谱重构', locked: false },
      ],
      skills: [
        { name: '棱镜扫描', rank: 1, desc: '标记全体敌方弱点并提升我方暴击伤害。' },
        { name: '量子矩阵', rank: 1, desc: '部署增幅域恢复全队 18 点能量。' },
        { name: '谐振过载', rank: 1, desc: '引爆范围内所有标记造成群攻脉冲。' },
      ],
      standeeKey: 'char_gacha_trio',
      avatarKey: 'avatar_03',
    },
    {
      id: 'katia',
      name: '卡迪娅',
      codename: 'KATIA // ASSAULT',
      level: 78,
      maxLevel: 90,
      stars: 6,
      tags: ['突袭', '爆发'],
      atk: 860,
      def: 210,
      int: 96,
      hp: 175,
      traits: [
        { name: '紫晶核心', locked: false },
        { name: '幻梦行者', locked: true },
      ],
      skills: [
        { name: '折跃斩击', rank: 2, desc: '瞬间切入后排造成高额多段斩击。' },
        { name: '暗影回响', rank: 1, desc: '闪避下一次致命伤害并返还 40% 能量。' },
        { name: '纪元崩解', rank: 1, desc: '引爆幻梦领域造成毁灭性范围终结。' },
      ],
      standeeKey: 'char_detail_pistols',
      avatarKey: 'avatar_04',
    },
  ];

  public gachaPools: GachaPoolData[] = [
    {
      id: 'snowfall',
      title: '雪花飘落',
      subtitle: 'SNOWFALL CHRONICLE',
      period: '08.01 - 08.22',
      badge: '常驻限定',
      countdown: '14天06时18秒',
      featuredNames: ['美尼奥斯', '卡迪娅', '克里希思'],
      singleCost: 160,
      tenCost: 1600,
    },
    {
      id: 'special',
      title: '特别招募',
      subtitle: 'SPECIAL RECRUITMENT',
      period: '7.30-8.06',
      badge: '新手',
      countdown: '23天18时42秒',
      featuredNames: ['克萝兰', '佩列洛佩', '卡迪娅'],
      singleCost: 160,
      tenCost: 1600,
    },
    {
      id: 'redstone',
      title: '红石学班',
      subtitle: 'REDSTONE ACADEMY',
      period: '08.05 - 08.19',
      badge: 'UP提升',
      countdown: '09天11时04秒',
      featuredNames: ['克萝兰', '克里希思', '美尼奥斯'],
      singleCost: 160,
      tenCost: 1600,
    },
    {
      id: 'ion',
      title: '富力离子',
      subtitle: 'ION RESONANCE',
      period: '08.08 - 08.29',
      badge: '特选',
      countdown: '19天22时51秒',
      featuredNames: ['佩列洛佩', '卡迪娅', '美尼奥斯'],
      singleCost: 160,
      tenCost: 1600,
    },
    {
      id: 'white_empire',
      title: '白雪帝国',
      subtitle: 'WHITE EMPIRE',
      period: '常驻开放',
      badge: '常规池',
      countdown: '长期有效',
      featuredNames: ['美尼奥斯', '克里希思', '佩列洛佩'],
      singleCost: 160,
      tenCost: 1600,
    },
  ];

  public battleCategories: BattleCategoryData[] = [
    {
      id: 'exp',
      title: '经验调查',
      tag: 'EXP',
      subtitle: '获取战术记录芯片，快速提升干员等级',
      rewardName: '战术记录 III',
      stages: [
        { code: 'EP 01', title: '外围巡检', recommendedLv: 40, unlocked: true, cleared: true, dropQty: 60, sweepCost: 40, battleCost: 10 },
        { code: 'EP 02', title: '枢纽解析', recommendedLv: 55, unlocked: true, cleared: true, dropQty: 100, sweepCost: 50, battleCost: 10 },
        { code: 'EP 03', title: '深层演算', recommendedLv: 70, unlocked: false, cleared: false, dropQty: 140, sweepCost: 60, battleCost: 10 },
        { code: 'EP 04', title: '量子回廊', recommendedLv: 80, unlocked: false, cleared: false, dropQty: 180, sweepCost: 60, battleCost: 10 },
        { code: 'EP 05', title: '核心演习', recommendedLv: 90, unlocked: false, cleared: false, dropQty: 220, sweepCost: 60, battleCost: 10 },
      ],
    },
    {
      id: 'meds',
      title: '药品调查',
      tag: '双倍掉落',
      subtitle: '收集高纯度生物稳定剂，突破干员技能与体能上限',
      rewardName: '活性稳定剂',
      stages: [
        { code: 'EP 01', title: '第一实验室', recommendedLv: 50, unlocked: true, cleared: true, dropQty: 90, sweepCost: 60, battleCost: 10 },
        { code: 'EP 02', title: '无菌隔离区', recommendedLv: 65, unlocked: true, cleared: true, dropQty: 180, sweepCost: 60, battleCost: 10 },
        { code: 'EP 03', title: '环状催化室', recommendedLv: 75, unlocked: false, cleared: false, dropQty: 260, sweepCost: 60, battleCost: 10 },
        { code: 'EP 04', title: '极夜培养槽', recommendedLv: 85, unlocked: false, cleared: false, dropQty: 340, sweepCost: 60, battleCost: 10 },
        { code: 'EP 05', title: '终末生体库', recommendedLv: 95, unlocked: false, cleared: false, dropQty: 420, sweepCost: 60, battleCost: 10 },
      ],
    },
    {
      id: 'credits',
      title: '金币调查',
      tag: 'CREDITS',
      subtitle: '回收旧纪元加密信用点，支持武装研发与商店采购',
      rewardName: '高密信用点',
      stages: [
        { code: 'EP 01', title: '金库外廊', recommendedLv: 45, unlocked: true, cleared: true, dropQty: 12000, sweepCost: 40, battleCost: 10 },
        { code: 'EP 02', title: '清算主厅', recommendedLv: 60, unlocked: true, cleared: false, dropQty: 24000, sweepCost: 50, battleCost: 10 },
        { code: 'EP 03', title: '零号保险柜', recommendedLv: 75, unlocked: false, cleared: false, dropQty: 36000, sweepCost: 60, battleCost: 10 },
        { code: 'EP 04', title: '卫星结算网', recommendedLv: 85, unlocked: false, cleared: false, dropQty: 48000, sweepCost: 60, battleCost: 10 },
        { code: 'EP 05', title: '中央主账本', recommendedLv: 92, unlocked: false, cleared: false, dropQty: 60000, sweepCost: 60, battleCost: 10 },
      ],
    },
    {
      id: 'promo',
      title: '晋升调查',
      tag: 'RANK UP',
      subtitle: '获取高阶军械认证徽章，开启干员晋升序列',
      rewardName: '晋升认证章',
      stages: [
        { code: 'EP 01', title: '试炼之门', recommendedLv: 55, unlocked: true, cleared: true, dropQty: 12, sweepCost: 50, battleCost: 10 },
        { code: 'EP 02', title: '白银阶梯', recommendedLv: 70, unlocked: false, cleared: false, dropQty: 24, sweepCost: 60, battleCost: 10 },
        { code: 'EP 03', title: '翡翠圣殿', recommendedLv: 80, unlocked: false, cleared: false, dropQty: 36, sweepCost: 60, battleCost: 10 },
        { code: 'EP 04', title: '苍穹塔顶', recommendedLv: 88, unlocked: false, cleared: false, dropQty: 48, sweepCost: 60, battleCost: 10 },
        { code: 'EP 05', title: '幻梦王座', recommendedLv: 96, unlocked: false, cleared: false, dropQty: 64, sweepCost: 60, battleCost: 10 },
      ],
    },
    {
      id: 'crystal',
      title: '水晶调查',
      tag: 'CRYSTAL',
      subtitle: '开采稀有幻梦结晶原矿，补给招募与科研配额',
      rewardName: '幻梦结晶',
      stages: [
        { code: 'EP 01', title: '晶脉裂隙', recommendedLv: 60, unlocked: true, cleared: true, dropQty: 80, sweepCost: 50, battleCost: 10 },
        { code: 'EP 02', title: '谐振矿坑', recommendedLv: 72, unlocked: false, cleared: false, dropQty: 160, sweepCost: 60, battleCost: 10 },
        { code: 'EP 03', title: '辉光穹顶', recommendedLv: 82, unlocked: false, cleared: false, dropQty: 240, sweepCost: 60, battleCost: 10 },
        { code: 'EP 04', title: '极点矿床', recommendedLv: 90, unlocked: false, cleared: false, dropQty: 320, sweepCost: 60, battleCost: 10 },
        { code: 'EP 05', title: '星核原矿', recommendedLv: 98, unlocked: false, cleared: false, dropQty: 480, sweepCost: 60, battleCost: 10 },
      ],
    },
  ];
}
