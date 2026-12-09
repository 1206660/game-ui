using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.InputSystem;
using UnityEngine.UI;
using ZeroProject.Audio;
using ZeroProject.Data;
using ZeroProject.UI;

namespace ZeroProject.Screens
{
    public class MainMenuScreen : MonoBehaviour
    {
        [System.Serializable]
        public class MenuButtonItem
        {
            public int index;
            public RectTransform rect;
            public SlantedPanel panel;
            public VectorIconGraphic leftIcon;
            public Text primaryText;
            public Text secondaryText;
            public bool isContinue;
        }

        [Header("Core References")]
        public CanvasGroup contentGroup;
        public Text versionText;
        public Text titleZeroText;
        public Text titleProjectText;
        public List<MenuButtonItem> items = new List<MenuButtonItem>();

        [Header("Description Banner")]
        public RectTransform bannerGroupRect;
        public SlantedPanel bannerPanel;
        public VectorIconGraphic bannerDiamondIcon;
        public Text bannerText;

        public event Action<int> OnCursorYTargetChanged;

        private ZeroProjectMenuApp _app;
        private MenuStateStore _store;
        private MenuAudioManager _audio;

        private int _selectedIndex = 4; // CONTINUE default
        private float _bannerY;
        private float _targetBannerY;
        private float _glitchTimer;

        public int SelectedIndex => _selectedIndex;

        public void Initialize(ZeroProjectMenuApp app, MenuStateStore store, MenuAudioManager audio)
        {
            _app = app;
            _store = store;
            _audio = audio;

            for (int i = 0; i < items.Count; i++)
            {
                int captured = i;
                var btn = items[i].panel.GetComponent<Button>();
                if (btn == null) btn = items[i].panel.gameObject.AddComponent<Button>();
                btn.transition = Selectable.Transition.None;
                btn.onClick.RemoveAllListeners();
                btn.onClick.AddListener(() => ActivateItem(captured));

                var trigger = items[i].panel.GetComponent<EventTrigger>();
                if (trigger == null) trigger = items[i].panel.gameObject.AddComponent<EventTrigger>();
                trigger.triggers.Clear();
                var entry = new EventTrigger.Entry { eventID = EventTriggerType.PointerEnter };
                entry.callback.AddListener(_ => SelectIndex(captured, playSound: true));
                trigger.triggers.Add(entry);
            }

            _store.OnDataChanged += RefreshTexts;
        }

        public void OnShow(bool snapImmediately = false)
        {
            RefreshTexts();
            if (_selectedIndex < 0 || _selectedIndex >= items.Count)
                _selectedIndex = 4;
            ApplyVisuals(snapImmediately);
        }

        public void SelectIndexImmediate(int index)
        {
            _selectedIndex = Mathf.Clamp(index, 0, items.Count - 1);
            RefreshTexts();
            ApplyVisuals(snapImmediately: true);
        }

        public void SelectIndex(int index, bool playSound)
        {
            index = Mathf.Clamp(index, 0, items.Count - 1);
            if (_selectedIndex == index)
                return;

            _selectedIndex = index;
            _glitchTimer = 0.16f;
            if (playSound) _audio?.PlayHover();
            ApplyVisuals(snapImmediately: false);
            _app?.NotifyCursorImpulse();
        }

        public void HandleInput()
        {
            if (Keyboard.current == null) return;

            int delta = 0;
            if (Keyboard.current.downArrowKey.wasPressedThisFrame || Keyboard.current.sKey.wasPressedThisFrame)
                delta = 1;
            else if (Keyboard.current.upArrowKey.wasPressedThisFrame || Keyboard.current.wKey.wasPressedThisFrame)
                delta = -1;

            if (Gamepad.current != null)
            {
                if (Gamepad.current.dpad.down.wasPressedThisFrame) delta = 1;
                else if (Gamepad.current.dpad.up.wasPressedThisFrame) delta = -1;
            }

            if (delta != 0)
            {
                int next = (_selectedIndex + delta + items.Count) % items.Count;
                SelectIndex(next, playSound: true);
            }

            bool confirm = Keyboard.current.enterKey.wasPressedThisFrame ||
                           Keyboard.current.numpadEnterKey.wasPressedThisFrame ||
                           Keyboard.current.spaceKey.wasPressedThisFrame ||
                           (Gamepad.current != null && Gamepad.current.buttonSouth.wasPressedThisFrame);

            if (confirm)
            {
                ActivateItem(_selectedIndex);
            }
        }

        private void Update()
        {
            if (!gameObject.activeInHierarchy) return;

            if (bannerGroupRect != null)
            {
                _bannerY = Mathf.Lerp(_bannerY, _targetBannerY, Time.unscaledDeltaTime * 16f);
                bannerGroupRect.anchoredPosition = new Vector2(bannerGroupRect.anchoredPosition.x, _bannerY);
            }

            if (_glitchTimer > 0f)
            {
                _glitchTimer = Mathf.Max(0f, _glitchTimer - Time.unscaledDeltaTime);
                float g = _glitchTimer / 0.16f;
                if (bannerPanel != null)
                {
                    bannerPanel.glitchAmount = g * 0.6f;
                    bannerPanel.SetVerticesDirty();
                }
                if (_selectedIndex >= 0 && _selectedIndex < items.Count)
                {
                    items[_selectedIndex].panel.glitchAmount = g;
                    items[_selectedIndex].panel.SetVerticesDirty();
                }
            }
        }

        public float GetSelectedItemY()
        {
            if (_selectedIndex >= 0 && _selectedIndex < items.Count && items[_selectedIndex].rect != null)
                return items[_selectedIndex].rect.anchoredPosition.y;
            return -242f;
        }

        public void RefreshTexts()
        {
            if (_store == null) return;
            bool zh = _store.IsZh;

            if (versionText != null) versionText.text = "v0.1.1-dev1";
            if (titleZeroText != null) titleZeroText.text = "ZERO";
            if (titleProjectText != null) titleProjectText.text = "PROJECT";

            if (items.Count >= 5)
            {
                SetItemText(items[0], "NEW GAME", zh ? "开始新游戏" : "Start a new journey");
                SetItemText(items[1], "LOAD", zh ? "读取存档" : "Load memory archive");
                SetItemText(items[2], "SETTINGS", zh ? "设置" : "System & controls");
                SetItemText(items[3], "EXIT", zh ? "退出" : "Quit to desktop");
                SetItemText(items[4], "CONTINUE", zh ? "继续游戏" : "Continue latest save");
            }

            UpdateBannerContent();
        }

        private static void SetItemText(MenuButtonItem item, string primary, string secondary)
        {
            if (item.primaryText != null) item.primaryText.text = primary;
            if (item.secondaryText != null) item.secondaryText.text = secondary;
        }

        private void ApplyVisuals(bool snapImmediately)
        {
            for (int i = 0; i < items.Count; i++)
            {
                MenuButtonItem item = items[i];
                bool selected = i == _selectedIndex;

                if (item.isContinue)
                {
                    if (selected)
                    {
                        item.panel.useGradient = true;
                        item.panel.fillColor = new Color(0.69f, 0.14f, 0.21f, 0.96f);
                        item.panel.gradientRightColor = new Color(0.84f, 0.24f, 0.29f, 0.96f);
                        item.panel.borderEnabled = true;
                        item.panel.borderColor = new Color(1f, 1f, 1f, 0.82f);
                        item.panel.borderWidth = 1.8f;
                        item.panel.shadowEnabled = true;
                        item.panel.shadowColor = new Color(0.14f, 0.16f, 0.19f, 0.92f);
                        item.panel.shadowOffset = new Vector2(8f, -6f);
                        item.panel.latticeEnabled = true;
                        item.panel.latticeColor = new Color(1f, 1f, 1f, 0.16f);
                        item.panel.latticeSpacing = 24f;

                        if (item.primaryText != null) item.primaryText.color = Color.white;
                        if (item.secondaryText != null) item.secondaryText.color = new Color(0.98f, 0.92f, 0.92f, 0.95f);
                        if (item.leftIcon != null)
                        {
                            item.leftIcon.iconType = VectorIconGraphic.IconType.DiamondFilled;
                            item.leftIcon.color = Color.white;
                        }
                    }
                    else
                    {
                        SetUnselectedCard(item);
                        if (item.leftIcon != null)
                        {
                            item.leftIcon.iconType = VectorIconGraphic.IconType.DiamondHollow;
                            item.leftIcon.color = new Color(0.84f, 0.24f, 0.29f, 0.9f);
                        }
                    }
                }
                else
                {
                    if (selected)
                    {
                        item.panel.useGradient = true;
                        item.panel.fillColor = new Color(0.13f, 0.15f, 0.18f, 0.95f);
                        item.panel.gradientRightColor = new Color(0.20f, 0.23f, 0.28f, 0.94f);
                        item.panel.borderEnabled = true;
                        item.panel.borderColor = new Color(0.80f, 0.22f, 0.27f, 0.95f);
                        item.panel.borderWidth = 1.8f;
                        item.panel.shadowEnabled = true;
                        item.panel.shadowColor = new Color(0.76f, 0.18f, 0.24f, 0.85f);
                        item.panel.shadowOffset = new Vector2(6f, -5f);
                        item.panel.latticeEnabled = true;
                        item.panel.latticeColor = new Color(1f, 1f, 1f, 0.11f);
                        item.panel.latticeSpacing = 22f;

                        if (item.primaryText != null) item.primaryText.color = Color.white;
                        if (item.secondaryText != null) item.secondaryText.color = new Color(0.86f, 0.89f, 0.92f, 0.95f);
                        if (item.leftIcon != null)
                        {
                            item.leftIcon.gameObject.SetActive(true);
                            item.leftIcon.iconType = VectorIconGraphic.IconType.TriangleRight;
                            item.leftIcon.color = new Color(0.86f, 0.24f, 0.29f, 1f);
                        }
                    }
                    else
                    {
                        SetUnselectedCard(item);
                        if (item.leftIcon != null) item.leftIcon.gameObject.SetActive(false);
                    }
                }

                item.panel.glitchAmount = 0f;
                item.panel.SetVerticesDirty();
                if (item.leftIcon != null) item.leftIcon.SetVerticesDirty();
            }

            UpdateBannerContent();
            _targetBannerY = GetSelectedItemY();
            if (snapImmediately && bannerGroupRect != null)
            {
                _bannerY = _targetBannerY;
                bannerGroupRect.anchoredPosition = new Vector2(bannerGroupRect.anchoredPosition.x, _bannerY);
            }

            OnCursorYTargetChanged?.Invoke(_selectedIndex);
        }

        private static void SetUnselectedCard(MenuButtonItem item)
        {
            item.panel.useGradient = true;
            item.panel.fillColor = new Color(0.91f, 0.93f, 0.95f, 0.88f);
            item.panel.gradientRightColor = new Color(0.84f, 0.87f, 0.90f, 0.84f);
            item.panel.borderEnabled = true;
            item.panel.borderColor = new Color(0.68f, 0.72f, 0.77f, 0.65f);
            item.panel.borderWidth = 1.2f;
            item.panel.shadowEnabled = false;
            item.panel.latticeEnabled = false;

            if (item.primaryText != null) item.primaryText.color = new Color(0.14f, 0.16f, 0.20f, 1f);
            if (item.secondaryText != null) item.secondaryText.color = new Color(0.32f, 0.36f, 0.42f, 1f);
        }

        private void UpdateBannerContent()
        {
            if (bannerText == null || _store == null) return;
            bool zh = _store.IsZh;
            int count = _store.GetOccupiedSlotCount();
            SaveSlotData latest = _store.GetLatestSlot();

            switch (_selectedIndex)
            {
                case 0:
                    bannerText.text = zh ? "选择空槽位或覆盖已有存档开启新旅程" : "Select an empty slot or overwrite a save to start";
                    break;
                case 1:
                    if (latest != null)
                        bannerText.text = zh
                            ? $"共 {count} 份记忆档案（最近：槽位 {latest.slotIndex} · {latest.locationZh}）"
                            : $"{count} memory archives (Latest: Slot {latest.slotIndex} · {latest.locationEn})";
                    else
                        bannerText.text = zh ? "当前没有已保存的记忆档案" : "No saved memory archives found";
                    break;
                case 2:
                    bannerText.text = zh ? "音频音量、语言、镜头反馈与键位绑定" : "Audio volume, language, camera feedback & keybindings";
                    break;
                case 3:
                    bannerText.text = zh ? "退出游戏" : "Exit game";
                    break;
                default:
                    if (latest != null)
                        bannerText.text = zh
                            ? $"槽位 {latest.slotIndex} · {latest.locationZh} · {latest.timestamp}"
                            : $"Slot {latest.slotIndex} · {latest.locationEn} · {latest.timestamp}";
                    else
                        bannerText.text = zh ? "暂无可继续的记忆档案" : "No memory archive available to continue";
                    break;
            }
        }

        private void ActivateItem(int index)
        {
            _selectedIndex = index;
            ApplyVisuals(false);
            _audio?.PlayConfirm();

            switch (index)
            {
                case 0: // NEW GAME
                    _app?.ShowStatusModal(
                        _store.IsZh ? "开启新旅程" : "NEW GAME",
                        _store.IsZh ? "正在初始化记忆同步序列 · 请选择初始记忆槽位..." : "Initializing new memory sequence..."
                    );
                    break;
                case 1: // LOAD
                    _app?.OpenScreen(MenuScreenId.LoadMemory);
                    break;
                case 2: // SETTINGS
                    _app?.OpenScreen(MenuScreenId.Options);
                    break;
                case 3: // EXIT
                    _app?.ExitGame();
                    break;
                case 4: // CONTINUE
                    var latest = _store.GetLatestSlot();
                    string detail = latest != null
                        ? (_store.IsZh
                            ? $"正在载入槽位 {latest.slotIndex}：{latest.GetLocation(true)} ({latest.timestamp})"
                            : $"Loading Slot {latest.slotIndex}: {latest.GetLocation(false)} ({latest.timestamp})")
                        : (_store.IsZh ? "当前无可用存档" : "No save slot available");
                    _app?.ShowStatusModal("CONTINUE", detail);
                    break;
            }
        }
    }
}
