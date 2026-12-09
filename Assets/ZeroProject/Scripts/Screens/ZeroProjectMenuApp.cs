using UnityEngine;
using UnityEngine.InputSystem;
using UnityEngine.UI;
using ZeroProject.Audio;
using ZeroProject.Data;
using ZeroProject.UI;
using ZeroProject.Visuals;

namespace ZeroProject.Screens
{
    /// <summary>
    /// Root coordinator managing MenuStateStore, Audio, Intro Sequence, screen switching,
    /// subtle mouse parallax on MistBackground, and the floating Left-Rail 3D Crystal Cursor.
    /// </summary>
    public class ZeroProjectMenuApp : MonoBehaviour
    {
        [Header("Background")]
        public RawImage mistBackgroundImage;
        public Material mistBackgroundMaterial;

        [Header("Audio")]
        public MenuAudioManager audioManager;

        [Header("Screens")]
        public IntroSequenceController introController;
        public MainMenuScreen mainMenuScreen;
        public LoadMemoryScreen loadMemoryScreen;
        public OptionsScreen optionsScreen;
        public BottomHudBar bottomHudBar;

        [Header("Left Rail Crystal Cursor")]
        public RectTransform cursorGroupRect;
        public RectTransform cursorArrowRect;
        public CrystalRigController cursorCrystalRig;

        [Header("Status Modal")]
        public GameObject modalOverlayRoot;
        public Text modalTitleText;
        public Text modalBodyText;
        public Button modalCloseButton;
        public Text modalCloseLabel;

        [Header("Settings")]
        public bool playIntroOnStart = true;

        private MenuStateStore _store;
        private MenuScreenId _activeScreen = MenuScreenId.MainMenu;
        private float _cursorY = -242f;
        private float _purgeTint = 0f;
        private float _targetPurgeTint = 0f;

        private static readonly int PropParallax = Shader.PropertyToID("_Parallax");
        private static readonly int PropPurgeTint = Shader.PropertyToID("_PurgeTint");

        private void Awake()
        {
            _store = new MenuStateStore(loadFromDisk: false);
            _store.OnSettingsChanged += OnSettingsChanged;

            if (audioManager != null) audioManager.Initialize(_store.Data.settings);
            if (mainMenuScreen != null) mainMenuScreen.Initialize(this, _store, audioManager);
            if (loadMemoryScreen != null) loadMemoryScreen.Initialize(this, _store, audioManager);
            if (optionsScreen != null) optionsScreen.Initialize(this, _store, audioManager);

            if (modalCloseButton != null)
            {
                modalCloseButton.onClick.RemoveAllListeners();
                modalCloseButton.onClick.AddListener(HideStatusModal);
            }
            if (modalOverlayRoot != null) modalOverlayRoot.SetActive(false);
        }

        private void Start()
        {
            OpenScreen(MenuScreenId.MainMenu, snapCursor: true);
            if (playIntroOnStart && introController != null)
            {
                introController.BeginIntro();
            }
            else if (introController != null)
            {
                introController.SkipImmediate();
            }
        }

        private void Update()
        {
            // Subtle mouse parallax on MistBackground
            if (mistBackgroundMaterial != null && Mouse.current != null)
            {
                Vector2 m = Mouse.current.position.ReadValue();
                Vector2 norm = new Vector2(
                    (m.x / Mathf.Max(1f, Screen.width) - 0.5f) * 2f,
                    (m.y / Mathf.Max(1f, Screen.height) - 0.5f) * 2f
                );
                mistBackgroundMaterial.SetVector(PropParallax, new Vector4(norm.x, norm.y, 0f, 0f));
            }

            if (mistBackgroundMaterial != null)
            {
                _purgeTint = Mathf.Lerp(_purgeTint, _targetPurgeTint, Time.unscaledDeltaTime * 8f);
                mistBackgroundMaterial.SetFloat(PropPurgeTint, _purgeTint);
            }

            // Update floating left-rail cursor Y position smoothly
            if (cursorGroupRect != null)
            {
                bool showCrystal = _activeScreen != MenuScreenId.Options || (optionsScreen != null && optionsScreen.ShowLeftRailCrystal);
                if (introController == null || introController.IsFinished)
                {
                    cursorGroupRect.gameObject.SetActive(showCrystal);
                    if (showCrystal)
                    {
                        float targetY = GetActiveRowY();
                        _cursorY = Mathf.Lerp(_cursorY, targetY, Time.unscaledDeltaTime * 18f);
                        float x = _activeScreen == MenuScreenId.MainMenu ? -815f : -805f;
                        cursorGroupRect.anchoredPosition = new Vector2(x, _cursorY);
                        if (cursorArrowRect != null)
                        {
                            bool showArrow = _activeScreen != MenuScreenId.MainMenu || mainMenuScreen.SelectedIndex == 4 || true;
                            cursorArrowRect.gameObject.SetActive(showArrow);
                        }
                    }
                }
            }

            if (introController != null && !introController.IsFinished)
                return;

            if (modalOverlayRoot != null && modalOverlayRoot.activeSelf)
            {
                if (Keyboard.current != null && (Keyboard.current.escapeKey.wasPressedThisFrame || Keyboard.current.enterKey.wasPressedThisFrame))
                {
                    HideStatusModal();
                }
                return;
            }

            switch (_activeScreen)
            {
                case MenuScreenId.MainMenu:
                    mainMenuScreen?.HandleInput();
                    break;
                case MenuScreenId.LoadMemory:
                    loadMemoryScreen?.HandleInput();
                    break;
                case MenuScreenId.Options:
                    optionsScreen?.HandleInput();
                    break;
            }
        }

        public void OpenScreen(MenuScreenId screen, bool snapCursor = false)
        {
            _activeScreen = screen;

            if (mainMenuScreen != null) mainMenuScreen.gameObject.SetActive(screen == MenuScreenId.MainMenu);
            if (loadMemoryScreen != null) loadMemoryScreen.gameObject.SetActive(screen == MenuScreenId.LoadMemory);
            if (optionsScreen != null) optionsScreen.gameObject.SetActive(screen == MenuScreenId.Options);

            switch (screen)
            {
                case MenuScreenId.MainMenu:
                    SetLeftCrystalState(CrystalRigController.CrystalVisualState.Normal);
                    UpdateBackgroundPurgeTint(0f);
                    mainMenuScreen?.OnShow(snapCursor);
                    SetHudMode(HudMode.MainMenu);
                    break;

                case MenuScreenId.LoadMemory:
                    loadMemoryScreen?.OnShow();
                    break;

                case MenuScreenId.Options:
                    SetLeftCrystalState(CrystalRigController.CrystalVisualState.Normal);
                    UpdateBackgroundPurgeTint(0f);
                    optionsScreen?.OnShow();
                    break;
            }

            if (snapCursor && cursorGroupRect != null)
            {
                _cursorY = GetActiveRowY();
                float x = _activeScreen == MenuScreenId.MainMenu ? -815f : -805f;
                cursorGroupRect.anchoredPosition = new Vector2(x, _cursorY);
            }
        }

        public void SetHudMode(HudMode mode)
        {
            if (bottomHudBar != null && _store != null)
                bottomHudBar.SetMode(mode, _store.IsZh);
        }

        public void SetLeftCrystalState(CrystalRigController.CrystalVisualState state, bool immediate = false)
        {
            if (cursorCrystalRig == null) return;
            if (immediate) cursorCrystalRig.ApplyStateImmediate(state, 28f);
            else cursorCrystalRig.SetState(state);
        }

        public void NotifyCursorImpulse()
        {
            cursorCrystalRig?.TriggerSpinImpulse();
        }

        public void UpdateBackgroundPurgeTint(float target)
        {
            _targetPurgeTint = target;
        }

        public void ShowStatusModal(string title, string body)
        {
            if (modalOverlayRoot == null) return;
            modalOverlayRoot.SetActive(true);
            if (modalTitleText != null) modalTitleText.text = title;
            if (modalBodyText != null) modalBodyText.text = body;
            if (modalCloseLabel != null && _store != null)
                modalCloseLabel.text = _store.IsZh ? "确定  [ESC]" : "OK  [ESC]";
        }

        public void HideStatusModal()
        {
            if (modalOverlayRoot == null) return;
            audioManager?.PlayCancel();
            modalOverlayRoot.SetActive(false);
        }

        public void ExitGame()
        {
#if UNITY_EDITOR
            UnityEditor.EditorApplication.isPlaying = false;
#else
            Application.Quit();
#endif
        }

        /// <summary>
        /// Editor helper to deterministically position all screens for visual verification captures.
        /// </summary>
        public void ConfigureForCapture(
            bool showIntro,
            MenuScreenId screen,
            int mainIndex = 4,
            int loadSlot = 0,
            bool loadActionFocus = false,
            int loadActionIdx = 0,
            int optionsTab = 0,
            int optionsRow = 0)
        {
            if (_store == null)
                _store = new MenuStateStore(loadFromDisk: false);

            mainMenuScreen.Initialize(this, _store, audioManager);
            loadMemoryScreen.Initialize(this, _store, audioManager);
            optionsScreen.Initialize(this, _store, audioManager);

            if (modalOverlayRoot != null) modalOverlayRoot.SetActive(false);

            if (showIntro)
            {
                OpenScreen(MenuScreenId.MainMenu, snapCursor: true);
                introController.SetIntroProgressForCapture(0f);
                if (cursorGroupRect != null) cursorGroupRect.gameObject.SetActive(true);
                if (cursorArrowRect != null) cursorArrowRect.gameObject.SetActive(false);
                if (cursorCrystalRig != null) cursorCrystalRig.ApplyStateImmediate(CrystalRigController.CrystalVisualState.Intro, 24f);
                if (bottomHudBar != null) bottomHudBar.gameObject.SetActive(false);
                return;
            }

            if (bottomHudBar != null) bottomHudBar.gameObject.SetActive(true);
            introController.SetIntroProgressForCapture(1f);

            _activeScreen = screen;
            mainMenuScreen.gameObject.SetActive(screen == MenuScreenId.MainMenu);
            loadMemoryScreen.gameObject.SetActive(screen == MenuScreenId.LoadMemory);
            optionsScreen.gameObject.SetActive(screen == MenuScreenId.Options);

            if (screen == MenuScreenId.MainMenu)
            {
                mainMenuScreen.SelectIndexImmediate(mainIndex);
                SetHudMode(HudMode.MainMenu);
                SetLeftCrystalState(CrystalRigController.CrystalVisualState.Normal, immediate: true);
                _purgeTint = _targetPurgeTint = 0f;
            }
            else if (screen == MenuScreenId.LoadMemory)
            {
                loadMemoryScreen.SetStateImmediate(loadSlot, loadActionFocus, loadActionIdx);
                var cState = _store.Data.slots[loadSlot].isEmpty
                    ? CrystalRigController.CrystalVisualState.Empty
                    : ((loadActionFocus && loadActionIdx == 1)
                        ? CrystalRigController.CrystalVisualState.PurgeArmed
                        : CrystalRigController.CrystalVisualState.Normal);
                SetLeftCrystalState(cState, immediate: true);
                _purgeTint = _targetPurgeTint = (cState == CrystalRigController.CrystalVisualState.PurgeArmed ? 1f : 0f);
            }
            else if (screen == MenuScreenId.Options)
            {
                optionsScreen.SetTabImmediate(optionsTab, optionsRow);
                SetLeftCrystalState(CrystalRigController.CrystalVisualState.Normal, immediate: true);
                _purgeTint = _targetPurgeTint = 0f;
            }

            if (mistBackgroundMaterial != null)
            {
                mistBackgroundMaterial.SetFloat(PropPurgeTint, _purgeTint);
            }

            bool showCursor = screen != MenuScreenId.Options || optionsTab == 0;
            if (cursorGroupRect != null)
            {
                cursorGroupRect.gameObject.SetActive(showCursor);
                if (showCursor)
                {
                    _cursorY = GetActiveRowY();
                    float x = screen == MenuScreenId.MainMenu ? -815f : -805f;
                    cursorGroupRect.anchoredPosition = new Vector2(x, _cursorY);
                    if (cursorArrowRect != null) cursorArrowRect.gameObject.SetActive(true);
                }
            }

            if (bottomHudBar != null && bottomHudBar.spectrumVisualizer != null)
            {
                bottomHudBar.spectrumVisualizer.ApplySnapshot(0.55f);
            }
        }

        private float GetActiveRowY()
        {
            switch (_activeScreen)
            {
                case MenuScreenId.MainMenu:
                    return mainMenuScreen != null ? mainMenuScreen.GetSelectedItemY() : -242f;
                case MenuScreenId.LoadMemory:
                    return loadMemoryScreen != null ? loadMemoryScreen.GetSelectedRowY() : 220f;
                case MenuScreenId.Options:
                    return optionsScreen != null ? optionsScreen.GetSelectedRowY() : 220f;
                default:
                    return 0f;
            }
        }

        private void OnSettingsChanged()
        {
            audioManager?.ApplyVolumes();
            SetHudMode(GetCurrentHudMode());
        }

        private HudMode GetCurrentHudMode()
        {
            switch (_activeScreen)
            {
                case MenuScreenId.LoadMemory:
                    return (loadMemoryScreen != null && loadMemoryScreen.InActionFocus) ? HudMode.LoadActions : HudMode.LoadSlots;
                case MenuScreenId.Options:
                    return (optionsScreen != null && optionsScreen.ActiveTab == 1) ? HudMode.OptionsKeybindings : HudMode.OptionsGeneral;
                default:
                    return HudMode.MainMenu;
            }
        }
    }
}
