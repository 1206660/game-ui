using System.Collections.Generic;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.InputSystem;
using UnityEngine.UI;
using ZeroProject.Audio;
using ZeroProject.Data;
using ZeroProject.UI;
using ZeroProject.Visuals;

namespace ZeroProject.Screens
{
    public class LoadMemoryScreen : MonoBehaviour
    {
        [System.Serializable]
        public class SlotButtonItem
        {
            public RectTransform rect;
            public SlantedPanel panel;
            public VectorIconGraphic arrowIcon;
            public Text slotCodeText;
            public Text locationText;
        }

        [Header("Header")]
        public Text headerPrimaryText;
        public Text headerSecondaryText;

        [Header("Left Rail List")]
        public List<SlotButtonItem> slotButtons = new List<SlotButtonItem>();
        public RectTransform returnRect;
        public SlantedPanel returnPanel;
        public Text returnPrimaryText;
        public Text returnSecondaryText;

        [Header("Detail Card")]
        public Text detailTitleText;
        public Text detailBadgeText;
        public SlantedPanel viewportBorderPanel;
        public Text statusLabelText;
        public WaveformGraphic waveform;
        public CrystalRigController previewCrystalRig;

        [Header("Metadata Rows")]
        public GameObject occupiedRowsGroup;
        public Text timeLabelText;
        public Text timeValueText;
        public Text hpLabelText;
        public Text hpValueText;
        public Text currencyLabelText;
        public Text currencyValueText;
        public GameObject emptyMessagePanel;
        public Text emptyMessageText;

        [Header("Action Buttons")]
        public RectTransform actionsRowRect;
        public CornerBracketsGraphic actionCornerBrackets;
        public SlantedPanel loadActionPanel;
        public VectorIconGraphic loadActionIcon;
        public Text loadActionPrimaryText;
        public Text loadActionSecondaryText;
        public SlantedPanel deleteActionPanel;
        public VectorIconGraphic deleteActionIcon;
        public Text deleteActionPrimaryText;
        public Text deleteActionSecondaryText;

        private ZeroProjectMenuApp _app;
        private MenuStateStore _store;
        private MenuAudioManager _audio;

        private int _slotCursor = 0; // 0..2 = slots, 3 = RETURN
        private bool _inActionFocus = false;
        private int _actionIndex = 0; // 0 = LOAD, 1 = DELETE

        public int SlotCursor => _slotCursor;
        public bool InActionFocus => _inActionFocus;
        public int ActionIndex => _actionIndex;

        public void Initialize(ZeroProjectMenuApp app, MenuStateStore store, MenuAudioManager audio)
        {
            _app = app;
            _store = store;
            _audio = audio;

            for (int i = 0; i < slotButtons.Count; i++)
            {
                int idx = i;
                AddButtonHandlers(slotButtons[i].panel.gameObject, () => OnClickSlot(idx), () => OnHoverSlot(idx));
            }

            if (returnPanel != null)
                AddButtonHandlers(returnPanel.gameObject, () => ReturnToMain(), () => OnHoverSlot(3));

            if (loadActionPanel != null)
                AddButtonHandlers(loadActionPanel.gameObject, () => ExecuteAction(0), () => OnHoverAction(0));

            if (deleteActionPanel != null)
                AddButtonHandlers(deleteActionPanel.gameObject, () => ExecuteAction(1), () => OnHoverAction(1));

            _store.OnDataChanged += RefreshAll;
        }

        private static void AddButtonHandlers(GameObject go, UnityEngine.Events.UnityAction onClick, UnityEngine.Events.UnityAction onHover)
        {
            var btn = go.GetComponent<Button>() ?? go.AddComponent<Button>();
            btn.transition = Selectable.Transition.None;
            btn.onClick.RemoveAllListeners();
            btn.onClick.AddListener(onClick);

            var trig = go.GetComponent<EventTrigger>() ?? go.AddComponent<EventTrigger>();
            trig.triggers.Clear();
            var entry = new EventTrigger.Entry { eventID = EventTriggerType.PointerEnter };
            entry.callback.AddListener(_ => onHover?.Invoke());
            trig.triggers.Add(entry);
        }

        public void OnShow()
        {
            _slotCursor = 0;
            _inActionFocus = false;
            _actionIndex = 0;
            RefreshAll();
        }

        public void SetStateImmediate(int slotIndex, bool actionFocus, int actionIndex)
        {
            _slotCursor = Mathf.Clamp(slotIndex, 0, 3);
            _inActionFocus = actionFocus && _slotCursor < 3 && !_store.Data.slots[_slotCursor].isEmpty;
            _actionIndex = Mathf.Clamp(actionIndex, 0, 1);
            RefreshAll(immediateVisuals: true);
        }

        public float GetSelectedRowY()
        {
            if (_slotCursor >= 0 && _slotCursor < slotButtons.Count && slotButtons[_slotCursor].rect != null)
                return slotButtons[_slotCursor].rect.anchoredPosition.y;
            if (returnRect != null)
                return returnRect.anchoredPosition.y;
            return 220f;
        }

        public void HandleInput()
        {
            if (Keyboard.current == null) return;

            bool back = Keyboard.current.escapeKey.wasPressedThisFrame ||
                        (Gamepad.current != null && Gamepad.current.buttonEast.wasPressedThisFrame);

            if (_inActionFocus)
            {
                if (back || Keyboard.current.leftArrowKey.wasPressedThisFrame && _actionIndex == 0)
                {
                    if (back)
                    {
                        _inActionFocus = false;
                        _audio?.PlayCancel();
                        RefreshAll();
                        return;
                    }
                }

                if (Keyboard.current.leftArrowKey.wasPressedThisFrame || Keyboard.current.aKey.wasPressedThisFrame)
                {
                    SetActionIndex(0);
                }
                else if (Keyboard.current.rightArrowKey.wasPressedThisFrame || Keyboard.current.dKey.wasPressedThisFrame)
                {
                    SetActionIndex(1);
                }
                else if (Keyboard.current.enterKey.wasPressedThisFrame || Keyboard.current.spaceKey.wasPressedThisFrame ||
                         (Gamepad.current != null && Gamepad.current.buttonSouth.wasPressedThisFrame))
                {
                    ExecuteAction(_actionIndex);
                }
                return;
            }

            if (back)
            {
                ReturnToMain();
                return;
            }

            int delta = 0;
            if (Keyboard.current.downArrowKey.wasPressedThisFrame || Keyboard.current.sKey.wasPressedThisFrame) delta = 1;
            else if (Keyboard.current.upArrowKey.wasPressedThisFrame || Keyboard.current.wKey.wasPressedThisFrame) delta = -1;

            if (delta != 0)
            {
                _slotCursor = (_slotCursor + delta + 4) % 4;
                _audio?.PlayHover();
                _app?.NotifyCursorImpulse();
                RefreshAll();
            }

            if ((Keyboard.current.rightArrowKey.wasPressedThisFrame || Keyboard.current.enterKey.wasPressedThisFrame ||
                 Keyboard.current.spaceKey.wasPressedThisFrame) && _slotCursor < 3)
            {
                var slot = _store.Data.slots[_slotCursor];
                if (!slot.isEmpty)
                {
                    _inActionFocus = true;
                    _actionIndex = 0;
                    _audio?.PlayConfirm();
                    RefreshAll();
                }
            }
            else if (_slotCursor == 3 && (Keyboard.current.enterKey.wasPressedThisFrame || Keyboard.current.spaceKey.wasPressedThisFrame))
            {
                ReturnToMain();
            }
        }

        private void OnHoverSlot(int idx)
        {
            if (_inActionFocus) return;
            if (_slotCursor == idx) return;
            _slotCursor = idx;
            _audio?.PlayHover();
            _app?.NotifyCursorImpulse();
            RefreshAll();
        }

        private void OnClickSlot(int idx)
        {
            _slotCursor = idx;
            if (idx < 3 && !_store.Data.slots[idx].isEmpty)
            {
                _inActionFocus = true;
                _actionIndex = 0;
                _audio?.PlayConfirm();
            }
            else
            {
                _inActionFocus = false;
                _audio?.PlayHover();
            }
            RefreshAll();
        }

        private void OnHoverAction(int actionIdx)
        {
            int slotIdx = Mathf.Clamp(_slotCursor, 0, 2);
            if (_store.Data.slots[slotIdx].isEmpty) return;
            if (!_inActionFocus) _inActionFocus = true;
            SetActionIndex(actionIdx);
        }

        private void SetActionIndex(int idx)
        {
            if (_actionIndex == idx && _inActionFocus) return;
            _actionIndex = idx;
            if (idx == 1) _audio?.PlayPurge();
            else _audio?.PlayHover();
            RefreshAll();
        }

        private void ExecuteAction(int idx)
        {
            int slotIdx = Mathf.Clamp(_slotCursor, 0, 2);
            var slot = _store.Data.slots[slotIdx];
            if (slot.isEmpty) return;

            bool zh = _store.IsZh;
            if (idx == 0)
            {
                _audio?.PlayConfirm();
                _app?.ShowStatusModal(
                    "LOAD MEMORY",
                    zh ? $"正在读取记忆：槽位 {slot.slotIndex} · {slot.locationZh}" : $"Loading Memory: Slot {slot.slotIndex} · {slot.locationEn}"
                );
            }
            else
            {
                _audio?.PlayPurge();
                _store.DeleteSlot(slotIdx);
                _inActionFocus = false;
                _actionIndex = 0;
                RefreshAll();
            }
        }

        private void ReturnToMain()
        {
            _audio?.PlayCancel();
            _app?.OpenScreen(MenuScreenId.MainMenu);
        }

        public void RefreshAll() => RefreshAll(false);

        private void RefreshAll(bool immediateVisuals)
        {
            if (_store == null) return;
            bool zh = _store.IsZh;

            if (headerPrimaryText != null) headerPrimaryText.text = "LOAD MEMORY";
            if (headerSecondaryText != null) headerSecondaryText.text = zh ? "读取存档" : "Load Archive";

            if (returnPrimaryText != null) returnPrimaryText.text = "← RETURN";
            if (returnSecondaryText != null) returnSecondaryText.text = zh ? "返回主菜单" : "Main Menu";

            // Slot buttons
            for (int i = 0; i < slotButtons.Count && i < _store.Data.slots.Count; i++)
            {
                var slot = _store.Data.slots[i];
                var btn = slotButtons[i];
                bool selected = (_slotCursor == i);

                if (btn.slotCodeText != null) btn.slotCodeText.text = slot.GetSlotTag();
                if (btn.locationText != null) btn.locationText.text = slot.GetLocation(zh);

                if (selected && !_inActionFocus)
                {
                    btn.panel.useGradient = true;
                    btn.panel.fillColor = new Color(0.13f, 0.15f, 0.18f, 0.95f);
                    btn.panel.gradientRightColor = new Color(0.20f, 0.23f, 0.28f, 0.94f);
                    btn.panel.borderEnabled = true;
                    btn.panel.borderColor = new Color(0.80f, 0.22f, 0.27f, 0.95f);
                    btn.panel.borderWidth = 1.8f;
                    btn.panel.shadowEnabled = true;
                    btn.panel.shadowColor = new Color(0.76f, 0.18f, 0.24f, 0.85f);
                    btn.panel.shadowOffset = new Vector2(6f, -5f);
                    btn.panel.latticeEnabled = true;
                    btn.panel.latticeColor = new Color(1f, 1f, 1f, 0.11f);
                    btn.slotCodeText.color = Color.white;
                    btn.locationText.color = new Color(0.88f, 0.91f, 0.94f, 1f);
                    if (btn.arrowIcon != null) btn.arrowIcon.gameObject.SetActive(true);
                }
                else
                {
                    btn.panel.useGradient = true;
                    btn.panel.fillColor = new Color(0.91f, 0.93f, 0.95f, 0.88f);
                    btn.panel.gradientRightColor = new Color(0.85f, 0.88f, 0.91f, 0.84f);
                    btn.panel.borderEnabled = true;
                    btn.panel.borderColor = new Color(0.68f, 0.72f, 0.77f, 0.65f);
                    btn.panel.borderWidth = 1.2f;
                    btn.panel.shadowEnabled = false;
                    btn.panel.latticeEnabled = false;
                    btn.slotCodeText.color = selected ? new Color(0.14f, 0.16f, 0.20f, 1f) : new Color(0.18f, 0.21f, 0.26f, 0.95f);
                    btn.locationText.color = new Color(0.32f, 0.36f, 0.42f, 0.95f);
                    if (btn.arrowIcon != null) btn.arrowIcon.gameObject.SetActive(false);
                }
                btn.panel.SetVerticesDirty();
            }

            // Return button style
            if (returnPanel != null)
            {
                bool retSelected = _slotCursor == 3;
                returnPanel.useGradient = true;
                returnPanel.fillColor = retSelected ? new Color(0.13f, 0.15f, 0.18f, 0.95f) : new Color(0.91f, 0.93f, 0.95f, 0.88f);
                returnPanel.gradientRightColor = retSelected ? new Color(0.20f, 0.23f, 0.28f, 0.94f) : new Color(0.85f, 0.88f, 0.91f, 0.84f);
                returnPanel.borderColor = retSelected ? new Color(0.80f, 0.22f, 0.27f, 0.95f) : new Color(0.68f, 0.72f, 0.77f, 0.65f);
                returnPanel.borderWidth = retSelected ? 1.8f : 1.2f;
                returnPanel.shadowEnabled = retSelected;
                returnPanel.latticeEnabled = retSelected;
                returnPrimaryText.color = retSelected ? Color.white : new Color(0.14f, 0.16f, 0.20f, 1f);
                returnSecondaryText.color = retSelected ? new Color(0.86f, 0.89f, 0.92f, 1f) : new Color(0.32f, 0.36f, 0.42f, 1f);
                returnPanel.SetVerticesDirty();
            }

            // Detail card shows active slot (if RETURN is highlighted, keep displaying slot 0)
            int displaySlotIdx = _slotCursor < 3 ? _slotCursor : 0;
            SaveSlotData activeSlot = _store.Data.slots[displaySlotIdx];
            bool purgeArmed = _inActionFocus && _actionIndex == 1 && !activeSlot.isEmpty;

            if (detailTitleText != null)
            {
                detailTitleText.text = activeSlot.isEmpty
                    ? (zh ? "空记忆槽位" : "Empty Memory Slot")
                    : activeSlot.GetLocation(zh);
            }

            if (detailBadgeText != null)
            {
                if (!activeSlot.isEmpty && activeSlot.isLatest)
                {
                    detailBadgeText.text = zh ? "最近游玩" : "LATEST";
                    detailBadgeText.color = new Color(0.45f, 0.84f, 0.92f, 1f);
                }
                else
                {
                    detailBadgeText.text = activeSlot.GetSlotTag();
                    detailBadgeText.color = new Color(0.65f, 0.70f, 0.75f, 0.85f);
                }
            }

            // Viewport & crystal state
            if (viewportBorderPanel != null)
            {
                viewportBorderPanel.borderColor = _inActionFocus
                    ? new Color(0.80f, 0.18f, 0.22f, 1f)
                    : new Color(0.42f, 0.46f, 0.50f, 0.85f);
                viewportBorderPanel.borderWidth = _inActionFocus ? 2.2f : 1.4f;
                viewportBorderPanel.SetVerticesDirty();
            }

            CrystalRigController.CrystalVisualState cState = activeSlot.isEmpty
                ? CrystalRigController.CrystalVisualState.Empty
                : (purgeArmed ? CrystalRigController.CrystalVisualState.PurgeArmed : CrystalRigController.CrystalVisualState.Normal);

            if (previewCrystalRig != null)
            {
                if (immediateVisuals) previewCrystalRig.ApplyStateImmediate(cState, purgeArmed ? 40f : 26f);
                else previewCrystalRig.SetState(cState, true);
            }

            if (statusLabelText != null)
            {
                if (activeSlot.isEmpty)
                {
                    statusLabelText.text = "NO SIGNAL";
                    statusLabelText.color = new Color(0.68f, 0.72f, 0.76f, 0.75f);
                }
                else if (purgeArmed)
                {
                    statusLabelText.text = "PURGE ARMED";
                    statusLabelText.color = new Color(0.95f, 0.42f, 0.25f, 1f);
                }
                else
                {
                    statusLabelText.text = $"SYNC {activeSlot.syncPercent}%";
                    statusLabelText.color = new Color(0.46f, 0.86f, 0.92f, 1f);
                }
            }

            if (waveform != null)
            {
                var wMode = activeSlot.isEmpty
                    ? WaveformGraphic.WaveMode.NoSignal
                    : (purgeArmed ? WaveformGraphic.WaveMode.PurgeArmed : WaveformGraphic.WaveMode.Sync);
                if (immediateVisuals) waveform.SetModeAndPhase(wMode, purgeArmed ? 1.4f : 0.6f);
                else waveform.mode = wMode;
                waveform.SetVerticesDirty();
            }

            // Metadata rows vs empty message
            if (occupiedRowsGroup != null) occupiedRowsGroup.SetActive(!activeSlot.isEmpty);
            if (emptyMessagePanel != null) emptyMessagePanel.SetActive(activeSlot.isEmpty);

            if (!activeSlot.isEmpty)
            {
                if (timeLabelText != null) timeLabelText.text = zh ? "保存时间" : "Saved Time";
                if (timeValueText != null) timeValueText.text = activeSlot.timestamp;
                if (hpLabelText != null) hpLabelText.text = zh ? "当前生命" : "Current HP";
                if (hpValueText != null) hpValueText.text = $"{activeSlot.currentHp} / {activeSlot.maxHp}";
                if (currencyLabelText != null) currencyLabelText.text = zh ? "当前货币数量" : "Currency";
                if (currencyValueText != null) currencyValueText.text = activeSlot.currency.ToString();
            }
            else if (emptyMessageText != null)
            {
                emptyMessageText.text = zh ? "此槽位无记忆记录，请切换其他槽位。" : "No memory record in this slot. Please select another slot.";
            }

            // Action row
            if (actionCornerBrackets != null)
                actionCornerBrackets.gameObject.SetActive(_inActionFocus);

            StyleActionButton(
                loadActionPanel, loadActionIcon, loadActionPrimaryText, loadActionSecondaryText,
                "LOAD", activeSlot.isEmpty ? (zh ? "无存档" : "Empty") : (zh ? "读取记忆" : "Load Memory"),
                enabled: !activeSlot.isEmpty,
                focused: _inActionFocus && _actionIndex == 0,
                isDelete: false
            );

            StyleActionButton(
                deleteActionPanel, deleteActionIcon, deleteActionPrimaryText, deleteActionSecondaryText,
                "DELETE", zh ? "删除" : "Delete",
                enabled: !activeSlot.isEmpty,
                focused: _inActionFocus && _actionIndex == 1,
                isDelete: true
            );

            _app?.SetHudMode(_inActionFocus ? HudMode.LoadActions : HudMode.LoadSlots);
            _app?.SetLeftCrystalState(cState);
            _app?.UpdateBackgroundPurgeTint(purgeArmed ? 1f : 0f);
        }

        private static void StyleActionButton(
            SlantedPanel panel,
            VectorIconGraphic icon,
            Text primary,
            Text secondary,
            string pText,
            string sText,
            bool enabled,
            bool focused,
            bool isDelete)
        {
            if (panel == null) return;
            primary.text = pText;
            secondary.text = sText;

            if (!enabled)
            {
                panel.useGradient = false;
                panel.fillColor = new Color(0.86f, 0.89f, 0.92f, 0.48f);
                panel.borderColor = new Color(0.72f, 0.76f, 0.80f, 0.40f);
                panel.shadowEnabled = false;
                panel.latticeEnabled = false;
                primary.color = new Color(0.45f, 0.49f, 0.54f, 0.55f);
                secondary.color = new Color(0.48f, 0.52f, 0.57f, 0.55f);
                if (icon != null)
                {
                    icon.iconType = VectorIconGraphic.IconType.DiamondHollow;
                    icon.color = new Color(0.45f, 0.49f, 0.54f, 0.55f);
                }
            }
            else if (focused)
            {
                panel.useGradient = true;
                panel.fillColor = new Color(0.13f, 0.15f, 0.18f, 0.96f);
                panel.gradientRightColor = new Color(0.22f, 0.24f, 0.28f, 0.95f);
                panel.borderColor = new Color(0.82f, 0.22f, 0.27f, 1f);
                panel.borderWidth = 1.8f;
                panel.shadowEnabled = true;
                panel.shadowColor = new Color(0.78f, 0.18f, 0.24f, 0.88f);
                panel.shadowOffset = new Vector2(6f, -5f);
                panel.latticeEnabled = true;
                panel.latticeColor = new Color(1f, 1f, 1f, 0.13f);
                primary.color = Color.white;
                secondary.color = new Color(0.90f, 0.92f, 0.95f, 1f);
                if (icon != null)
                {
                    icon.iconType = VectorIconGraphic.IconType.DiamondFilled;
                    icon.color = isDelete ? new Color(0.92f, 0.26f, 0.28f, 1f) : new Color(0.86f, 0.24f, 0.29f, 1f);
                }
            }
            else
            {
                panel.useGradient = true;
                panel.fillColor = new Color(0.92f, 0.94f, 0.96f, 0.90f);
                panel.gradientRightColor = new Color(0.86f, 0.89f, 0.92f, 0.86f);
                panel.borderColor = new Color(0.68f, 0.72f, 0.77f, 0.68f);
                panel.borderWidth = 1.2f;
                panel.shadowEnabled = false;
                panel.latticeEnabled = false;
                primary.color = new Color(0.14f, 0.16f, 0.20f, 1f);
                secondary.color = new Color(0.32f, 0.36f, 0.42f, 1f);
                if (icon != null)
                {
                    icon.iconType = VectorIconGraphic.IconType.DiamondHollow;
                    icon.color = new Color(0.22f, 0.25f, 0.30f, 0.9f);
                }
            }

            panel.SetVerticesDirty();
            if (icon != null) icon.SetVerticesDirty();
        }
    }
}
