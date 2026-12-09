using System;
using System.Collections.Generic;
using System.IO;
using UnityEngine;

namespace ZeroProject.Data
{
    public enum MenuScreenId
    {
        MainMenu,
        LoadMemory,
        Options
    }

    public enum HudMode
    {
        MainMenu,
        LoadSlots,
        LoadActions,
        OptionsGeneral,
        OptionsKeybindings
    }

    [Serializable]
    public class SaveSlotData
    {
        public int slotIndex;
        public bool isEmpty;
        public bool isLatest;
        public string locationZh;
        public string locationEn;
        public string timestamp;
        public int currentHp;
        public int maxHp;
        public int currency;
        public int syncPercent;

        public string GetLocation(bool isZh) => isZh ? locationZh : locationEn;
        public string GetSlotTag() => $"SLOT {slotIndex:D2}";
    }

    [Serializable]
    public class SettingsData
    {
        public int masterVol = 10;
        public int bgmVol = 8;
        public int sfxVol = 9;
        public int uiVol = 9;
        public int language = 0; // 0 = 简体中文, 1 = English
        public int cameraFeedback = 2; // 0=关闭, 1=轻微, 2=正常, 3=强烈
        public bool characterOutline = true;

        private static readonly int[] PerceptualPercents =
        {
            0, 16, 27, 38, 49, 59, 68, 76, 84, 89, 100
        };

        public static int ToDisplayPercent(int step)
        {
            return PerceptualPercents[Mathf.Clamp(step, 0, 10)];
        }

        public static float ToLinearGain(int step)
        {
            return ToDisplayPercent(step) / 100f;
        }
    }

    [Serializable]
    public class KeyBindingEntry
    {
        public string actionId;
        public string labelZh;
        public string labelEn;
        public string keyLabel;
        public string gamepadStickOrButton;
        public bool hasDPad;
        public int dpadDirection; // 0=Left, 1=Right, 2=Up, 3=Down
    }

    [Serializable]
    public class MenuSaveContainer
    {
        public List<SaveSlotData> slots = new List<SaveSlotData>();
        public SettingsData settings = new SettingsData();
        public List<KeyBindingEntry> bindings = new List<KeyBindingEntry>();
    }

    public class MenuStateStore
    {
        public MenuSaveContainer Data { get; private set; }
        public bool IsZh => Data.settings.language == 0;

        public event Action OnDataChanged;
        public event Action OnSettingsChanged;

        private readonly string _savePath;

        public MenuStateStore(bool loadFromDisk = true)
        {
            _savePath = Path.Combine(Application.persistentDataPath, "zero_project_menu.json");
            if (loadFromDisk && File.Exists(_savePath))
            {
                try
                {
                    string json = File.ReadAllText(_savePath);
                    Data = JsonUtility.FromJson<MenuSaveContainer>(json);
                }
                catch
                {
                    Data = null;
                }
            }

            if (Data == null || Data.slots == null || Data.slots.Count < 3 || Data.bindings == null || Data.bindings.Count == 0)
            {
                ResetAllToDefaults(false);
            }
        }

        public void ResetAllToDefaults(bool save = true)
        {
            Data = new MenuSaveContainer
            {
                slots = CreateDefaultSlots(),
                settings = new SettingsData(),
                bindings = CreateDefaultBindings()
            };
            if (save) Save();
            OnDataChanged?.Invoke();
            OnSettingsChanged?.Invoke();
        }

        public void ResetKeybindingsToDefaults()
        {
            Data.bindings = CreateDefaultBindings();
            Save();
            OnDataChanged?.Invoke();
        }

        public void Save()
        {
            try
            {
                string json = JsonUtility.ToJson(Data, true);
                File.WriteAllText(_savePath, json);
            }
            catch (Exception e)
            {
                Debug.LogWarning($"[MenuStateStore] Failed to save: {e.Message}");
            }
        }

        public void NotifyDataChanged() => OnDataChanged?.Invoke();
        public void NotifySettingsChanged()
        {
            Save();
            OnSettingsChanged?.Invoke();
        }

        public int GetOccupiedSlotCount()
        {
            int count = 0;
            foreach (var s in Data.slots)
            {
                if (!s.isEmpty) count++;
            }
            return count;
        }

        public SaveSlotData GetLatestSlot()
        {
            foreach (var s in Data.slots)
            {
                if (!s.isEmpty && s.isLatest) return s;
            }
            foreach (var s in Data.slots)
            {
                if (!s.isEmpty) return s;
            }
            return null;
        }

        public void DeleteSlot(int index)
        {
            if (index < 0 || index >= Data.slots.Count) return;
            var slot = Data.slots[index];
            slot.isEmpty = true;
            slot.isLatest = false;
            slot.locationZh = "空槽位";
            slot.locationEn = "Empty Slot";
            slot.timestamp = "--";
            slot.currentHp = 0;
            slot.currentHp = 0;
            slot.currency = 0;
            slot.syncPercent = 0;

            bool hasLatest = false;
            foreach (var s in Data.slots)
            {
                if (!s.isEmpty && s.isLatest) hasLatest = true;
            }
            if (!hasLatest)
            {
                foreach (var s in Data.slots)
                {
                    if (!s.isEmpty)
                    {
                        s.isLatest = true;
                        break;
                    }
                }
            }

            Save();
            OnDataChanged?.Invoke();
        }

        public string GetLanguageDisplay() => IsZh ? "简体中文" : "English";

        public string GetCameraFeedbackDisplay()
        {
            int idx = Mathf.Clamp(Data.settings.cameraFeedback, 0, 3);
            if (IsZh)
            {
                switch (idx)
                {
                    case 0: return "关闭";
                    case 1: return "轻微";
                    case 2: return "正常";
                    default: return "强烈";
                }
            }
            switch (idx)
            {
                case 0: return "Off";
                case 1: return "Subtle";
                case 2: return "Normal";
                default: return "Strong";
            }
        }

        public string GetOutlineDisplay()
        {
            if (IsZh) return Data.settings.characterOutline ? "开启" : "关闭";
            return Data.settings.characterOutline ? "On" : "Off";
        }

        public static List<SaveSlotData> CreateDefaultSlots()
        {
            return new List<SaveSlotData>
            {
                new SaveSlotData
                {
                    slotIndex = 1,
                    isEmpty = false,
                    isLatest = true,
                    locationZh = "向日葵花田",
                    locationEn = "Sunflower Field",
                    timestamp = "2025-11-27 17:00",
                    currentHp = 50,
                    maxHp = 50,
                    currency = 1280,
                    syncPercent = 100
                },
                new SaveSlotData
                {
                    slotIndex = 2,
                    isEmpty = false,
                    isLatest = false,
                    locationZh = "测试庭院",
                    locationEn = "Test Courtyard",
                    timestamp = "2025-11-27 05:00",
                    currentHp = 38,
                    maxHp = 50,
                    currency = 420,
                    syncPercent = 100
                },
                new SaveSlotData
                {
                    slotIndex = 3,
                    isEmpty = true,
                    isLatest = false,
                    locationZh = "空槽位",
                    locationEn = "Empty Slot",
                    timestamp = "--",
                    currentHp = 0,
                    maxHp = 50,
                    currency = 0,
                    syncPercent = 0
                }
            };
        }

        public static List<KeyBindingEntry> CreateDefaultBindings()
        {
            return new List<KeyBindingEntry>
            {
                new KeyBindingEntry { actionId = "left", labelZh = "向左", labelEn = "Move Left", keyLabel = "A", gamepadStickOrButton = "L", hasDPad = true, dpadDirection = 0 },
                new KeyBindingEntry { actionId = "right", labelZh = "向右", labelEn = "Move Right", keyLabel = "D", gamepadStickOrButton = "L", hasDPad = true, dpadDirection = 1 },
                new KeyBindingEntry { actionId = "up", labelZh = "向上", labelEn = "Look Up", keyLabel = "W", gamepadStickOrButton = "L", hasDPad = true, dpadDirection = 2 },
                new KeyBindingEntry { actionId = "down", labelZh = "向下 / 蹲下", labelEn = "Down / Crouch", keyLabel = "S", gamepadStickOrButton = "L", hasDPad = true, dpadDirection = 3 },
                new KeyBindingEntry { actionId = "walk", labelZh = "慢走（按住）", labelEn = "Walk (Hold)", keyLabel = "SHIFT", gamepadStickOrButton = "LS", hasDPad = false },
                new KeyBindingEntry { actionId = "jump", labelZh = "跳跃", labelEn = "Jump", keyLabel = "SPACE", gamepadStickOrButton = "A", hasDPad = false },
                new KeyBindingEntry { actionId = "attack", labelZh = "攻击", labelEn = "Attack", keyLabel = "J", gamepadStickOrButton = "X", hasDPad = false },
                new KeyBindingEntry { actionId = "dash", labelZh = "冲刺", labelEn = "Dash", keyLabel = "K", gamepadStickOrButton = "B", hasDPad = false },
                new KeyBindingEntry { actionId = "interact", labelZh = "交互", labelEn = "Interact", keyLabel = "E", gamepadStickOrButton = "Y", hasDPad = false },
                new KeyBindingEntry { actionId = "feather", labelZh = "烟羽形态（按住）", labelEn = "Feather Form (Hold)", keyLabel = "C", gamepadStickOrButton = "RB", hasDPad = false },
                new KeyBindingEntry { actionId = "laser", labelZh = "激光（临时技能）", labelEn = "Laser (Temp Skill)", keyLabel = "L", gamepadStickOrButton = "LB", hasDPad = false }
            };
        }
    }
}
