using System.Collections.Generic;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.InputSystem;
using UnityEngine.InputSystem.Controls;
using UnityEngine.UI;
using ZeroProject.Audio;
using ZeroProject.Data;
using ZeroProject.UI;

namespace ZeroProject.Screens
{
    public class OptionsScreen : MonoBehaviour
    {
        [System.Serializable]
        public class VolumeRowUI
        {
            public RectTransform rect;
            public SlantedPanel panel;
            public Text labelText;
            public Image[] segments; // 10 blocks
            public Text valueText;
        }

        [System.Serializable]
        public class SelectorRowUI
        {
            public RectTransform rect;
            public SlantedPanel panel;
            public Text labelText;
            public GameObject langBadgeBox;
            public Text langBadgeText;
            public VectorIconGraphic centerIcon;
            public Button leftArrowBtn;
            public Button rightArrowBtn;
            public Text valueText;
        }

        [System.Serializable]
        public class KeyBindingRowUI
        {
            public RectTransform rect;
            public Text actionLabelText;
            public Image keyboardBoxBg;
            public CornerBracketsGraphic keyboardBrackets;
            public GameObject keycapBadge;
            public Text keycapText;
            public Image gamepadBoxBg;
            public VectorIconGraphic stickIcon;
            public VectorIconGraphic dpadIcon;
            public GameObject buttonCircleBadge;
            public Text buttonCircleText;
        }

        [Header("Header & Tabs")]
        public Text headerPrimaryText;
        public Text headerSecondaryText;
        public Button tabGeneralBtn;
        public Text tabGeneralText;
        public Image tabGeneralUnderline;
        public Button tabKeybindingsBtn;
        public Text tabKeybindingsText;
        public Image tabKeybindingsUnderline;

        [Header("Tab 1: General")]
        public GameObject generalTabRoot;
        public List<VolumeRowUI> volumeRows = new List<VolumeRowUI>();
        public List<SelectorRowUI> selectorRows = new List<SelectorRowUI>();
        public RectTransform generalReturnRect;
        public SlantedPanel generalReturnPanel;
        public Text generalReturnPrimaryText;
        public Text generalReturnSecondaryText;

        [Header("Tab 2: Keybindings")]
        public GameObject keybindingsTabRoot;
        public Text colActionHeaderText;
        public Text colKeyboardHeaderText;
        public Text colGamepadHeaderText;
        public ScrollRect keybindingsScrollRect;
        public List<KeyBindingRowUI> bindingRows = new List<KeyBindingRowUI>();
        public SlantedPanel kbReturnPanel;
        public Text kbReturnPrimaryText;
        public Text kbReturnSecondaryText;
        public SlantedPanel kbResetPanel;
        public Text kbResetPrimaryText;
        public Text kbResetSecondaryText;

        private ZeroProjectMenuApp _app;
        private MenuStateStore _store;
        private MenuAudioManager _audio;

        private int _activeTab = 0; // 0 = General, 1 = Keybindings
        private int _generalRow = 0; // 0..3 volumes, 4..6 selectors, 7 return
        private int _kbRow = 0; // 0..10 bindings, 11 = bottom actions
        private int _kbBottomCol = 0; // 0 = RETURN, 1 = RESET
        private bool _isRebinding = false;

        public int ActiveTab => _activeTab;
        public bool ShowLeftRailCrystal => _activeTab == 0;

        public void Initialize(ZeroProjectMenuApp app, MenuStateStore store, MenuAudioManager audio)
        {
            _app = app;
            _store = store;
            _audio = audio;

            if (tabGeneralBtn != null)
            {
                tabGeneralBtn.onClick.RemoveAllListeners();
                tabGeneralBtn.onClick.AddListener(() => SwitchTab(0));
            }
            if (tabKeybindingsBtn != null)
            {
                tabKeybindingsBtn.onClick.RemoveAllListeners();
                tabKeybindingsBtn.onClick.AddListener(() => SwitchTab(1));
            }

            // Volume row segment click & hover
            for (int r = 0; r < volumeRows.Count; r++)
            {
                int rowIdx = r;
                AddHover(volumeRows[r].panel.gameObject, () => SelectGeneralRow(rowIdx));
                for (int s = 0; s < volumeRows[r].segments.Length; s++)
                {
                    int segVal = s + 1;
                    var btn = volumeRows[r].segments[s].GetComponent<Button>() ?? volumeRows[r].segments[s].gameObject.AddComponent<Button>();
                    btn.transition = Selectable.Transition.None;
                    btn.onClick.RemoveAllListeners();
                    btn.onClick.AddListener(() => SetVolumeFromClick(rowIdx, segVal));
                }
            }

            // Selector row click & hover
            for (int r = 0; r < selectorRows.Count; r++)
            {
                int rowIdx = 4 + r;
                var row = selectorRows[r];
                AddHover(row.panel.gameObject, () => SelectGeneralRow(rowIdx));
                if (row.leftArrowBtn != null)
                {
                    row.leftArrowBtn.onClick.RemoveAllListeners();
                    row.leftArrowBtn.onClick.AddListener(() => { SelectGeneralRow(rowIdx, false); AdjustGeneralRow(-1); });
                }
                if (row.rightArrowBtn != null)
                {
                    row.rightArrowBtn.onClick.RemoveAllListeners();
                    row.rightArrowBtn.onClick.AddListener(() => { SelectGeneralRow(rowIdx, false); AdjustGeneralRow(1); });
                }
            }

            if (generalReturnPanel != null)
            {
                AddHover(generalReturnPanel.gameObject, () => SelectGeneralRow(7));
                var btn = generalReturnPanel.GetComponent<Button>() ?? generalReturnPanel.gameObject.AddComponent<Button>();
                btn.transition = Selectable.Transition.None;
                btn.onClick.RemoveAllListeners();
                btn.onClick.AddListener(ReturnToMain);
            }

            // Keybinding rows
            for (int i = 0; i < bindingRows.Count; i++)
            {
                int rowIdx = i;
                var kbBg = bindingRows[i].keyboardBoxBg;
                if (kbBg != null)
                {
                    AddHover(kbBg.gameObject, () => SelectKbRow(rowIdx));
                    var btn = kbBg.GetComponent<Button>() ?? kbBg.gameObject.AddComponent<Button>();
                    btn.transition = Selectable.Transition.None;
                    btn.onClick.RemoveAllListeners();
                    btn.onClick.AddListener(() => StartRebind(rowIdx));
                }
            }

            if (kbReturnPanel != null)
            {
                AddHover(kbReturnPanel.gameObject, () => { _kbRow = 11; _kbBottomCol = 0; RefreshAll(); });
                var btn = kbReturnPanel.GetComponent<Button>() ?? kbReturnPanel.gameObject.AddComponent<Button>();
                btn.transition = Selectable.Transition.None;
                btn.onClick.RemoveAllListeners();
                btn.onClick.AddListener(ReturnToMain);
            }

            if (kbResetPanel != null)
            {
                AddHover(kbResetPanel.gameObject, () => { _kbRow = 11; _kbBottomCol = 1; RefreshAll(); });
                var btn = kbResetPanel.GetComponent<Button>() ?? kbResetPanel.gameObject.AddComponent<Button>();
                btn.transition = Selectable.Transition.None;
                btn.onClick.RemoveAllListeners();
                btn.onClick.AddListener(ResetBindings);
            }

            _store.OnDataChanged += RefreshAll;
        }

        private static void AddHover(GameObject go, UnityEngine.Events.UnityAction action)
        {
            var trig = go.GetComponent<EventTrigger>() ?? go.AddComponent<EventTrigger>();
            trig.triggers.Clear();
            var entry = new EventTrigger.Entry { eventID = EventTriggerType.PointerEnter };
            entry.callback.AddListener(_ => action?.Invoke());
            trig.triggers.Add(entry);
        }

        public void OnShow()
        {
            _activeTab = 0;
            _generalRow = 0;
            _kbRow = 0;
            _isRebinding = false;
            RefreshAll();
        }

        public void SetTabImmediate(int tabIndex, int selectedRow = 0)
        {
            _activeTab = Mathf.Clamp(tabIndex, 0, 1);
            if (_activeTab == 0) _generalRow = Mathf.Clamp(selectedRow, 0, 7);
            else _kbRow = Mathf.Clamp(selectedRow, 0, 11);
            _isRebinding = false;
            RefreshAll();
        }

        public float GetSelectedRowY()
        {
            if (_activeTab != 0) return 0f;
            if (_generalRow >= 0 && _generalRow < 4 && volumeRows[_generalRow].rect != null)
                return volumeRows[_generalRow].rect.anchoredPosition.y;
            if (_generalRow >= 4 && _generalRow < 7 && selectorRows[_generalRow - 4].rect != null)
                return selectorRows[_generalRow - 4].rect.anchoredPosition.y;
            if (generalReturnRect != null)
                return generalReturnRect.anchoredPosition.y;
            return 220f;
        }

        public void HandleInput()
        {
            if (Keyboard.current == null) return;

            if (_isRebinding)
            {
                if (Keyboard.current.escapeKey.wasPressedThisFrame)
                {
                    _isRebinding = false;
                    _audio?.PlayCancel();
                    RefreshAll();
                    return;
                }

                foreach (KeyControl kc in Keyboard.current.allKeys)
                {
                    if (kc == null) continue;
                    if (kc.wasPressedThisFrame && kc.keyCode != Key.Escape)
                    {
                        string newLabel = FormatKeyName(kc);
                        if (_kbRow >= 0 && _kbRow < _store.Data.bindings.Count)
                        {
                            _store.Data.bindings[_kbRow].keyLabel = newLabel;
                            _store.Save();
                        }
                        _isRebinding = false;
                        _audio?.PlayConfirm();
                        RefreshAll();
                        return;
                    }
                }
                return;
            }

            if (Keyboard.current.escapeKey.wasPressedThisFrame ||
                (Gamepad.current != null && Gamepad.current.buttonEast.wasPressedThisFrame))
            {
                ReturnToMain();
                return;
            }

            if (Keyboard.current.qKey.wasPressedThisFrame || Keyboard.current.tabKey.wasPressedThisFrame)
            {
                SwitchTab(_activeTab == 0 ? 1 : 0);
                return;
            }

            if (_activeTab == 0) HandleGeneralInput();
            else HandleKeybindingsInput();
        }

        private void HandleGeneralInput()
        {
            int dy = 0;
            if (Keyboard.current.downArrowKey.wasPressedThisFrame || Keyboard.current.sKey.wasPressedThisFrame) dy = 1;
            else if (Keyboard.current.upArrowKey.wasPressedThisFrame || Keyboard.current.wKey.wasPressedThisFrame) dy = -1;

            if (dy != 0)
            {
                SelectGeneralRow((_generalRow + dy + 8) % 8);
            }

            int dx = 0;
            if (Keyboard.current.rightArrowKey.wasPressedThisFrame || Keyboard.current.dKey.wasPressedThisFrame) dx = 1;
            else if (Keyboard.current.leftArrowKey.wasPressedThisFrame || Keyboard.current.aKey.wasPressedThisFrame) dx = -1;

            if (dx != 0 && _generalRow < 7)
            {
                AdjustGeneralRow(dx);
            }

            if (_generalRow == 7 && (Keyboard.current.enterKey.wasPressedThisFrame || Keyboard.current.spaceKey.wasPressedThisFrame))
            {
                ReturnToMain();
            }
        }

        private void HandleKeybindingsInput()
        {
            int dy = 0;
            if (Keyboard.current.downArrowKey.wasPressedThisFrame || Keyboard.current.sKey.wasPressedThisFrame) dy = 1;
            else if (Keyboard.current.upArrowKey.wasPressedThisFrame || Keyboard.current.wKey.wasPressedThisFrame) dy = -1;

            if (dy != 0)
            {
                SelectKbRow((_kbRow + dy + 12) % 12);
                EnsureKbRowVisible();
            }

            if (_kbRow == 11)
            {
                if (Keyboard.current.leftArrowKey.wasPressedThisFrame || Keyboard.current.aKey.wasPressedThisFrame)
                {
                    _kbBottomCol = 0;
                    _audio?.PlayHover();
                    RefreshAll();
                }
                else if (Keyboard.current.rightArrowKey.wasPressedThisFrame || Keyboard.current.dKey.wasPressedThisFrame)
                {
                    _kbBottomCol = 1;
                    _audio?.PlayHover();
                    RefreshAll();
                }
            }

            if (Keyboard.current.enterKey.wasPressedThisFrame || Keyboard.current.spaceKey.wasPressedThisFrame)
            {
                if (_kbRow < 11) StartRebind(_kbRow);
                else if (_kbBottomCol == 0) ReturnToMain();
                else ResetBindings();
            }
        }

        private void SwitchTab(int tabIdx)
        {
            if (_activeTab == tabIdx) return;
            _activeTab = tabIdx;
            _isRebinding = false;
            _audio?.PlayTab();
            _app?.NotifyCursorImpulse();
            RefreshAll();
        }

        private void SelectGeneralRow(int row, bool playSound = true)
        {
            if (_generalRow == row) return;
            _generalRow = row;
            if (playSound) _audio?.PlayHover();
            _app?.NotifyCursorImpulse();
            RefreshAll();
        }

        private void SelectKbRow(int row)
        {
            if (_kbRow == row) return;
            _kbRow = row;
            _audio?.PlayHover();
            RefreshAll();
        }

        private void SetVolumeFromClick(int rowIdx, int val)
        {
            _generalRow = rowIdx;
            var s = _store.Data.settings;
            int cur = GetVol(s, rowIdx);
            int next = (cur == val && val == 1) ? 0 : val;
            SetVol(s, rowIdx, next);
            _audio?.PlaySlider();
            _store.NotifySettingsChanged();
            RefreshAll();
        }

        private void AdjustGeneralRow(int delta)
        {
            var s = _store.Data.settings;
            if (_generalRow < 4)
            {
                int cur = GetVol(s, _generalRow);
                int next = Mathf.Clamp(cur + delta, 0, 10);
                if (next != cur)
                {
                    SetVol(s, _generalRow, next);
                    _audio?.PlaySlider();
                    _store.NotifySettingsChanged();
                }
            }
            else if (_generalRow == 4)
            {
                s.language = (s.language + (delta > 0 ? 1 : 1)) % 2;
                _audio?.PlayTab();
                _store.NotifySettingsChanged();
                _store.NotifyDataChanged();
            }
            else if (_generalRow == 5)
            {
                s.cameraFeedback = (s.cameraFeedback + delta + 4) % 4;
                _audio?.PlaySlider();
                _store.NotifySettingsChanged();
            }
            else if (_generalRow == 6)
            {
                s.characterOutline = !s.characterOutline;
                _audio?.PlaySlider();
                _store.NotifySettingsChanged();
            }

            RefreshAll();
        }

        private void StartRebind(int rowIdx)
        {
            _kbRow = rowIdx;
            _isRebinding = true;
            _audio?.PlayConfirm();
            RefreshAll();
        }

        private void ResetBindings()
        {
            _audio?.PlayConfirm();
            _store.ResetKeybindingsToDefaults();
            RefreshAll();
        }

        private void ReturnToMain()
        {
            _audio?.PlayCancel();
            _app?.OpenScreen(MenuScreenId.MainMenu);
        }

        private void EnsureKbRowVisible()
        {
            if (keybindingsScrollRect == null || _kbRow >= 11) return;
            float norm = 1f - (_kbRow / 10f);
            keybindingsScrollRect.verticalNormalizedPosition = Mathf.Clamp01(norm);
        }

        public void RefreshAll()
        {
            if (_store == null) return;
            bool zh = _store.IsZh;
            var s = _store.Data.settings;

            if (headerPrimaryText != null) headerPrimaryText.text = "OPTIONS";
            if (headerSecondaryText != null) headerSecondaryText.text = zh ? "设置" : "Settings";

            if (tabGeneralText != null)
            {
                tabGeneralText.text = zh ? "通用" : "General";
                tabGeneralText.color = _activeTab == 0 ? new Color(0.14f, 0.16f, 0.20f, 1f) : new Color(0.45f, 0.49f, 0.54f, 1f);
            }
            if (tabKeybindingsText != null)
            {
                tabKeybindingsText.text = zh ? "按键绑定" : "Keybindings";
                tabKeybindingsText.color = _activeTab == 1 ? new Color(0.14f, 0.16f, 0.20f, 1f) : new Color(0.45f, 0.49f, 0.54f, 1f);
            }
            if (tabGeneralUnderline != null) tabGeneralUnderline.enabled = _activeTab == 0;
            if (tabKeybindingsUnderline != null) tabKeybindingsUnderline.enabled = _activeTab == 1;

            if (generalTabRoot != null) generalTabRoot.SetActive(_activeTab == 0);
            if (keybindingsTabRoot != null) keybindingsTabRoot.SetActive(_activeTab == 1);

            if (_activeTab == 0)
            {
                RefreshGeneralTab(zh, s);
                _app?.SetHudMode(HudMode.OptionsGeneral);
            }
            else
            {
                RefreshKeybindingsTab(zh);
                _app?.SetHudMode(HudMode.OptionsKeybindings);
            }
        }

        private void RefreshGeneralTab(bool zh, SettingsData s)
        {
            string[] volLabels = zh
                ? new[] { "主音量", "音乐 (BGM)", "音效 (SFX)", "界面 (UI)" }
                : new[] { "Master Volume", "Music (BGM)", "Effects (SFX)", "Interface (UI)" };

            for (int i = 0; i < volumeRows.Count; i++)
            {
                var row = volumeRows[i];
                bool selected = _generalRow == i;
                int val = GetVol(s, i);
                int pct = SettingsData.ToDisplayPercent(val);

                StyleOptionPanel(row.panel, selected);
                if (row.labelText != null)
                {
                    row.labelText.text = volLabels[i];
                    row.labelText.color = selected ? Color.white : new Color(0.18f, 0.20f, 0.24f, 1f);
                }
                if (row.valueText != null)
                {
                    row.valueText.text = $"{val}/10  {pct}%";
                    row.valueText.color = selected ? Color.white : new Color(0.18f, 0.20f, 0.24f, 1f);
                }

                for (int b = 0; b < row.segments.Length; b++)
                {
                    bool filled = b < val;
                    row.segments[b].color = filled
                        ? new Color(0.80f, 0.14f, 0.18f, 1f)
                        : (selected ? new Color(0.32f, 0.35f, 0.40f, 0.85f) : new Color(0.76f, 0.79f, 0.83f, 0.85f));
                }
            }

            string[] selLabels = zh
                ? new[] { "语言", "镜头反馈", "人物描边" }
                : new[] { "Language", "Camera Feedback", "Character Outline" };
            string[] selVals =
            {
                _store.GetLanguageDisplay(),
                _store.GetCameraFeedbackDisplay(),
                _store.GetOutlineDisplay()
            };

            for (int i = 0; i < selectorRows.Count; i++)
            {
                var row = selectorRows[i];
                bool selected = _generalRow == (4 + i);
                StyleOptionPanel(row.panel, selected);

                Color fg = selected ? Color.white : new Color(0.18f, 0.20f, 0.24f, 1f);
                if (row.labelText != null)
                {
                    row.labelText.text = selLabels[i];
                    row.labelText.color = fg;
                }
                if (row.valueText != null)
                {
                    row.valueText.text = selVals[i];
                    row.valueText.color = fg;
                }
                if (row.langBadgeText != null)
                {
                    row.langBadgeText.text = _store.IsZh ? "ZH" : "EN";
                    row.langBadgeText.color = fg;
                }
                if (row.centerIcon != null)
                {
                    if (i == 1)
                        row.centerIcon.color = selected ? Color.white : new Color(0.22f, 0.25f, 0.30f, 1f);
                    else if (i == 2)
                        row.centerIcon.color = s.characterOutline ? new Color(0.80f, 0.18f, 0.24f, 1f) : new Color(0.45f, 0.49f, 0.54f, 0.8f);
                    row.centerIcon.SetVerticesDirty();
                }
            }

            if (generalReturnPanel != null)
            {
                bool retSel = _generalRow == 7;
                StyleOptionPanel(generalReturnPanel, retSel);
                if (generalReturnPrimaryText != null)
                {
                    generalReturnPrimaryText.text = "← RETURN";
                    generalReturnPrimaryText.color = retSel ? Color.white : new Color(0.14f, 0.16f, 0.20f, 1f);
                }
                if (generalReturnSecondaryText != null)
                {
                    generalReturnSecondaryText.text = zh ? "返回主菜单" : "Main Menu";
                    generalReturnSecondaryText.color = retSel ? new Color(0.88f, 0.91f, 0.94f, 1f) : new Color(0.32f, 0.36f, 0.42f, 1f);
                }
            }
        }

        private void RefreshKeybindingsTab(bool zh)
        {
            if (colActionHeaderText != null) colActionHeaderText.text = zh ? "动作" : "Action";
            if (colKeyboardHeaderText != null) colKeyboardHeaderText.text = zh ? "键盘（点击修改）" : "Keyboard (Click to Rebind)";
            if (colGamepadHeaderText != null) colGamepadHeaderText.text = zh ? "手柄（点击修改）" : "Gamepad";

            var list = _store.Data.bindings;
            for (int i = 0; i < bindingRows.Count && i < list.Count; i++)
            {
                var row = bindingRows[i];
                var entry = list[i];
                bool focused = (_kbRow == i);

                if (row.actionLabelText != null)
                    row.actionLabelText.text = zh ? entry.labelZh : entry.labelEn;

                if (row.keyboardBoxBg != null)
                    row.keyboardBoxBg.color = focused ? new Color(0.08f, 0.10f, 0.13f, 0.96f) : new Color(0.38f, 0.41f, 0.46f, 0.90f);

                if (row.keyboardBrackets != null)
                    row.keyboardBrackets.gameObject.SetActive(focused);

                if (row.keycapText != null)
                    row.keycapText.text = (focused && _isRebinding) ? (zh ? "按键" : "...") : entry.keyLabel;

                if (row.gamepadBoxBg != null)
                    row.gamepadBoxBg.color = new Color(0.42f, 0.45f, 0.50f, 0.88f);

                if (entry.hasDPad)
                {
                    if (row.stickIcon != null)
                    {
                        row.stickIcon.gameObject.SetActive(true);
                        row.stickIcon.dpadHighlightDir = entry.dpadDirection;
                        row.stickIcon.SetVerticesDirty();
                    }
                    if (row.dpadIcon != null)
                    {
                        row.dpadIcon.gameObject.SetActive(true);
                        row.dpadIcon.dpadHighlightDir = entry.dpadDirection;
                        row.dpadIcon.SetVerticesDirty();
                    }
                    if (row.buttonCircleBadge != null) row.buttonCircleBadge.SetActive(false);
                }
                else
                {
                    if (row.stickIcon != null) row.stickIcon.gameObject.SetActive(false);
                    if (row.dpadIcon != null) row.dpadIcon.gameObject.SetActive(false);
                    if (row.buttonCircleBadge != null) row.buttonCircleBadge.SetActive(true);
                    if (row.buttonCircleText != null) row.buttonCircleText.text = entry.gamepadStickOrButton;
                }
            }

            if (kbReturnPanel != null)
            {
                bool retSel = _kbRow == 11 && _kbBottomCol == 0;
                StyleOptionPanel(kbReturnPanel, retSel);
                kbReturnPrimaryText.text = "← RETURN";
                kbReturnPrimaryText.color = retSel ? Color.white : new Color(0.14f, 0.16f, 0.20f, 1f);
                kbReturnSecondaryText.text = zh ? "返回主菜单" : "Main Menu";
                kbReturnSecondaryText.color = retSel ? new Color(0.88f, 0.91f, 0.94f, 1f) : new Color(0.32f, 0.36f, 0.42f, 1f);
            }

            if (kbResetPanel != null)
            {
                bool resSel = _kbRow == 11 && _kbBottomCol == 1;
                StyleOptionPanel(kbResetPanel, resSel);
                kbResetPrimaryText.text = "◇ RESET";
                kbResetPrimaryText.color = resSel ? Color.white : new Color(0.14f, 0.16f, 0.20f, 1f);
                kbResetSecondaryText.text = zh ? "恢复默认按键" : "Reset Defaults";
                kbResetSecondaryText.color = resSel ? new Color(0.88f, 0.91f, 0.94f, 1f) : new Color(0.32f, 0.36f, 0.42f, 1f);
            }
        }

        private static void StyleOptionPanel(SlantedPanel panel, bool selected)
        {
            if (panel == null) return;
            panel.useGradient = true;
            if (selected)
            {
                panel.fillColor = new Color(0.13f, 0.15f, 0.18f, 0.95f);
                panel.gradientRightColor = new Color(0.20f, 0.23f, 0.28f, 0.94f);
                panel.borderColor = new Color(0.82f, 0.22f, 0.27f, 1f);
                panel.borderWidth = 1.8f;
                panel.shadowEnabled = true;
                panel.shadowColor = new Color(0.78f, 0.18f, 0.24f, 0.85f);
                panel.shadowOffset = new Vector2(6f, -5f);
            }
            else
            {
                panel.fillColor = new Color(0.91f, 0.93f, 0.95f, 0.88f);
                panel.gradientRightColor = new Color(0.85f, 0.88f, 0.91f, 0.84f);
                panel.borderColor = new Color(0.68f, 0.72f, 0.77f, 0.65f);
                panel.borderWidth = 1.2f;
                panel.shadowEnabled = false;
            }
            panel.SetVerticesDirty();
        }

        private static int GetVol(SettingsData s, int idx)
        {
            switch (idx)
            {
                case 0: return s.masterVol;
                case 1: return s.bgmVol;
                case 2: return s.sfxVol;
                default: return s.uiVol;
            }
        }

        private static void SetVol(SettingsData s, int idx, int val)
        {
            switch (idx)
            {
                case 0: s.masterVol = val; break;
                case 1: s.bgmVol = val; break;
                case 2: s.sfxVol = val; break;
                default: s.uiVol = val; break;
            }
        }

        private static string FormatKeyName(KeyControl kc)
        {
            switch (kc.keyCode)
            {
                case Key.Space: return "SPACE";
                case Key.LeftShift:
                case Key.RightShift: return "SHIFT";
                case Key.LeftCtrl:
                case Key.RightCtrl: return "CTRL";
                case Key.Tab: return "TAB";
                default: return kc.keyCode.ToString().ToUpperInvariant();
            }
        }
    }
}
