export enum MenuScreenId {
    MainMenu = 0,
    LoadMemory = 1,
    Options = 2,
}

export enum HudMode {
    MainMenu = 0,
    LoadSlots = 1,
    LoadActions = 2,
    OptionsGeneral = 3,
    OptionsKeybindings = 4,
}

export interface SaveSlotData {
    slotIndex: number;
    isEmpty: boolean;
    isLatest: boolean;
    locationZh: string;
    locationEn: string;
    timestamp: string;
    currentHp: number;
    maxHp: number;
    currency: number;
    syncPercent: number;
}

export interface SettingsData {
    masterVol: number;
    bgmVol: number;
    sfxVol: number;
    uiVol: number;
    language: number; // 0 = 简体中文, 1 = English
    cameraFeedback: number; // 0=关闭, 1=轻微, 2=正常, 3=强烈
    characterOutline: boolean;
}

export interface KeyBindingEntry {
    actionId: string;
    labelZh: string;
    labelEn: string;
    keyLabel: string;
    gamepadStickOrButton: string;
    hasDPad: boolean;
    dpadDirection: number; // 0=Left, 1=Right, 2=Up, 3=Down
}

export interface MenuSaveContainer {
    slots: SaveSlotData[];
    settings: SettingsData;
    bindings: KeyBindingEntry[];
}

const PERCEPTUAL_PERCENTS = [0, 16, 27, 38, 49, 59, 68, 76, 84, 89, 100];
const STORAGE_KEY = 'zero_project_cocos_menu_v1';

export function toDisplayPercent(step: number): number {
    const idx = Math.max(0, Math.min(10, Math.round(step)));
    return PERCEPTUAL_PERCENTS[idx];
}

export function toLinearGain(step: number): number {
    return toDisplayPercent(step) / 100;
}

export function getSlotLocation(slot: SaveSlotData, isZh: boolean): string {
    return isZh ? slot.locationZh : slot.locationEn;
}

export function getSlotTag(slot: SaveSlotData): string {
    return `SLOT ${slot.slotIndex < 10 ? '0' + slot.slotIndex : slot.slotIndex}`;
}

export class MenuStateStore {
    public data: MenuSaveContainer;
    private dataListeners: Array<() => void> = [];
    private settingsListeners: Array<() => void> = [];

    public get isZh(): boolean {
        return this.data.settings.language === 0;
    }

    constructor(loadFromStorage = false) {
        let loaded: MenuSaveContainer | null = null;
        if (loadFromStorage && typeof localStorage !== 'undefined') {
            try {
                const raw = localStorage.getItem(STORAGE_KEY);
                if (raw) {
                    loaded = JSON.parse(raw) as MenuSaveContainer;
                }
            } catch {
                loaded = null;
            }
        }

        if (
            loaded &&
            Array.isArray(loaded.slots) &&
            loaded.slots.length >= 3 &&
            loaded.settings &&
            Array.isArray(loaded.bindings) &&
            loaded.bindings.length > 0
        ) {
            this.data = loaded;
        } else {
            this.data = {
                slots: MenuStateStore.createDefaultSlots(),
                settings: MenuStateStore.createDefaultSettings(),
                bindings: MenuStateStore.createDefaultBindings(),
            };
        }
    }

    public onDataChanged(cb: () => void): void {
        this.dataListeners.push(cb);
    }

    public onSettingsChanged(cb: () => void): void {
        this.settingsListeners.push(cb);
    }

    public notifyDataChanged(): void {
        for (const cb of this.dataListeners) cb();
    }

    public notifySettingsChanged(): void {
        this.save();
        for (const cb of this.settingsListeners) cb();
    }

    public save(): void {
        if (typeof localStorage === 'undefined') return;
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
        } catch {
            // ignore storage quota failures
        }
    }

    public resetKeybindingsToDefaults(): void {
        this.data.bindings = MenuStateStore.createDefaultBindings();
        this.save();
        this.notifyDataChanged();
    }

    public getOccupiedSlotCount(): number {
        let count = 0;
        for (const s of this.data.slots) {
            if (!s.isEmpty) count++;
        }
        return count;
    }

    public getLatestSlot(): SaveSlotData | null {
        for (const s of this.data.slots) {
            if (!s.isEmpty && s.isLatest) return s;
        }
        for (const s of this.data.slots) {
            if (!s.isEmpty) return s;
        }
        return null;
    }

    public deleteSlot(index: number): void {
        if (index < 0 || index >= this.data.slots.length) return;
        const slot = this.data.slots[index];
        slot.isEmpty = true;
        slot.isLatest = false;
        slot.locationZh = '空槽位';
        slot.locationEn = 'Empty Slot';
        slot.timestamp = '--';
        slot.currentHp = 0;
        slot.currency = 0;
        slot.syncPercent = 0;

        let hasLatest = false;
        for (const s of this.data.slots) {
            if (!s.isEmpty && s.isLatest) hasLatest = true;
        }
        if (!hasLatest) {
            for (const s of this.data.slots) {
                if (!s.isEmpty) {
                    s.isLatest = true;
                    break;
                }
            }
        }

        this.save();
        this.notifyDataChanged();
    }

    public getLanguageDisplay(): string {
        return this.isZh ? '简体中文' : 'English';
    }

    public getCameraFeedbackDisplay(): string {
        const idx = Math.max(0, Math.min(3, this.data.settings.cameraFeedback));
        if (this.isZh) {
            return ['关闭', '轻微', '正常', '强烈'][idx];
        }
        return ['Off', 'Subtle', 'Normal', 'Strong'][idx];
    }

    public getOutlineDisplay(): string {
        if (this.isZh) return this.data.settings.characterOutline ? '开启' : '关闭';
        return this.data.settings.characterOutline ? 'On' : 'Off';
    }

    public static createDefaultSettings(): SettingsData {
        return {
            masterVol: 10,
            bgmVol: 8,
            sfxVol: 9,
            uiVol: 9,
            language: 0,
            cameraFeedback: 2,
            characterOutline: true,
        };
    }

    public static createDefaultSlots(): SaveSlotData[] {
        return [
            {
                slotIndex: 1,
                isEmpty: false,
                isLatest: true,
                locationZh: '向日葵花田',
                locationEn: 'Sunflower Field',
                timestamp: '2025-11-27 17:00',
                currentHp: 50,
                maxHp: 50,
                currency: 1280,
                syncPercent: 100,
            },
            {
                slotIndex: 2,
                isEmpty: false,
                isLatest: false,
                locationZh: '测试庭院',
                locationEn: 'Test Courtyard',
                timestamp: '2025-11-27 05:00',
                currentHp: 38,
                maxHp: 50,
                currency: 420,
                syncPercent: 100,
            },
            {
                slotIndex: 3,
                isEmpty: true,
                isLatest: false,
                locationZh: '空槽位',
                locationEn: 'Empty Slot',
                timestamp: '--',
                currentHp: 0,
                maxHp: 50,
                currency: 0,
                syncPercent: 0,
            },
        ];
    }

    public static createDefaultBindings(): KeyBindingEntry[] {
        return [
            { actionId: 'left', labelZh: '向左', labelEn: 'Move Left', keyLabel: 'A', gamepadStickOrButton: 'L', hasDPad: true, dpadDirection: 0 },
            { actionId: 'right', labelZh: '向右', labelEn: 'Move Right', keyLabel: 'D', gamepadStickOrButton: 'L', hasDPad: true, dpadDirection: 1 },
            { actionId: 'up', labelZh: '向上', labelEn: 'Look Up', keyLabel: 'W', gamepadStickOrButton: 'L', hasDPad: true, dpadDirection: 2 },
            { actionId: 'down', labelZh: '向下 / 蹲下', labelEn: 'Down / Crouch', keyLabel: 'S', gamepadStickOrButton: 'L', hasDPad: true, dpadDirection: 3 },
            { actionId: 'walk', labelZh: '慢走（按住）', labelEn: 'Walk (Hold)', keyLabel: 'SHIFT', gamepadStickOrButton: 'LS', hasDPad: false, dpadDirection: 0 },
            { actionId: 'jump', labelZh: '跳跃', labelEn: 'Jump', keyLabel: 'SPACE', gamepadStickOrButton: 'A', hasDPad: false, dpadDirection: 0 },
            { actionId: 'attack', labelZh: '攻击', labelEn: 'Attack', keyLabel: 'J', gamepadStickOrButton: 'X', hasDPad: false, dpadDirection: 0 },
            { actionId: 'dash', labelZh: '冲刺', labelEn: 'Dash', keyLabel: 'K', gamepadStickOrButton: 'B', hasDPad: false, dpadDirection: 0 },
            { actionId: 'interact', labelZh: '交互', labelEn: 'Interact', keyLabel: 'E', gamepadStickOrButton: 'Y', hasDPad: false, dpadDirection: 0 },
            { actionId: 'feather', labelZh: '烟羽形态（按住）', labelEn: 'Feather Form (Hold)', keyLabel: 'C', gamepadStickOrButton: 'RB', hasDPad: false, dpadDirection: 0 },
            { actionId: 'laser', labelZh: '激光（临时技能）', labelEn: 'Laser (Temp Skill)', keyLabel: 'L', gamepadStickOrButton: 'LB', hasDPad: false, dpadDirection: 0 },
        ];
    }
}
