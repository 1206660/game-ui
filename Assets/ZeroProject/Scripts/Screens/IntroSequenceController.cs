using UnityEngine;
using UnityEngine.InputSystem;
using UnityEngine.UI;
using ZeroProject.Audio;
using ZeroProject.Visuals;

namespace ZeroProject.Screens
{
    /// <summary>
    /// Plays the 00:00-00:02 opening sequence:
    /// Pitch-black + centered rotating crystal + radial light rays -> diagonal crystalline slash wipe ->
    /// reveals mist backdrop and glides crystal to the main menu rail.
    /// </summary>
    public class IntroSequenceController : MonoBehaviour
    {
        public RawImage introOverlayImage;
        public Material introOverlayMaterial;
        public RectTransform cursorGroupRect;
        public RectTransform crystalWidgetRect;
        public RectTransform cursorArrowRect;
        public CrystalRigController crystalRig;
        public CanvasGroup mainMenuContentGroup;
        public MenuAudioManager audioManager;

        public Vector2 railTargetPos = new Vector2(-815f, -252f);
        public Vector2 railTargetSize = new Vector2(96f, 96f);
        public Vector2 centerIntroSize = new Vector2(380f, 380f);

        public float totalDuration = 2.15f;

        private float _elapsed = 0f;
        private bool _playing = false;
        private bool _finished = false;
        private bool _slashSoundPlayed = false;

        private static readonly int PropRayIntensity = Shader.PropertyToID("_RayIntensity");
        private static readonly int PropSlashProgress = Shader.PropertyToID("_SlashProgress");
        private static readonly int PropOverlayAlpha = Shader.PropertyToID("_OverlayAlpha");
        private static readonly int PropAnimTime = Shader.PropertyToID("_AnimTime");

        public bool IsFinished => _finished;

        public void BeginIntro()
        {
            _elapsed = 0f;
            _playing = true;
            _finished = false;
            _slashSoundPlayed = false;
            gameObject.SetActive(true);
            if (introOverlayImage != null) introOverlayImage.gameObject.SetActive(true);
            ApplyProgress(0f);
            audioManager?.PlayIntro();
        }

        public void SkipImmediate()
        {
            _playing = false;
            _finished = true;
            ApplyProgress(1f);
            if (introOverlayImage != null) introOverlayImage.gameObject.SetActive(false);
        }

        /// <summary>
        /// Deterministic pose setter for automated Editor captures (progress 0 = start, 1 = finished).
        /// </summary>
        public void SetIntroProgressForCapture(float progress)
        {
            _playing = false;
            _finished = progress >= 0.999f;
            if (introOverlayImage != null)
            {
                introOverlayImage.gameObject.SetActive(progress < 0.999f);
            }
            ApplyProgress(Mathf.Clamp01(progress));
        }

        private void Update()
        {
            if (!_playing || _finished)
                return;

            // Allow instant skip with click or Enter/Space
            bool skipPressed =
                (Keyboard.current != null && (Keyboard.current.enterKey.wasPressedThisFrame || Keyboard.current.spaceKey.wasPressedThisFrame)) ||
                (Mouse.current != null && Mouse.current.leftButton.wasPressedThisFrame);

            if (skipPressed && _elapsed > 0.15f)
            {
                SkipImmediate();
                return;
            }

            _elapsed += Time.unscaledDeltaTime;
            float norm = Mathf.Clamp01(_elapsed / totalDuration);
            if (!_slashSoundPlayed && norm >= 0.36f)
            {
                _slashSoundPlayed = true;
            }

            ApplyProgress(norm);

            if (norm >= 1f)
            {
                _playing = false;
                _finished = true;
                if (introOverlayImage != null) introOverlayImage.gameObject.SetActive(false);
            }
        }

        private void ApplyProgress(float p)
        {
            // Phase 1 (0..0.38): Black + centered crystal + radial rays
            // Phase 2 (0.38..0.68): Diagonal slash opens + overlay fades
            // Phase 3 (0.52..1.0): Crystal shrinks and glides to left rail CONTINUE slot; MainMenu fades in
            float slash = Mathf.InverseLerp(0.38f, 0.70f, p);
            float overlayAlpha = 1f - Mathf.InverseLerp(0.56f, 0.78f, p);
            float rayIntensity = 1.05f * (1f - Mathf.InverseLerp(0.45f, 0.72f, p));

            if (introOverlayMaterial != null)
            {
                introOverlayMaterial.SetFloat(PropRayIntensity, rayIntensity);
                introOverlayMaterial.SetFloat(PropSlashProgress, slash);
                introOverlayMaterial.SetFloat(PropOverlayAlpha, overlayAlpha);
                introOverlayMaterial.SetFloat(PropAnimTime, p * totalDuration);
            }

            float moveT = SmoothStep01(Mathf.InverseLerp(0.48f, 0.92f, p));
            // Keep CrystalRawImage at local (-52, 0) inside cursorGroupRect; move cursorGroupRect from (52, 0) -> railTargetPos
            if (cursorGroupRect != null)
            {
                cursorGroupRect.anchoredPosition = Vector2.Lerp(new Vector2(52f, 0f), railTargetPos, moveT);
            }
            if (crystalWidgetRect != null)
            {
                crystalWidgetRect.anchoredPosition = new Vector2(-52f, 0f);
                crystalWidgetRect.sizeDelta = Vector2.Lerp(centerIntroSize, railTargetSize, moveT);
            }
            if (cursorArrowRect != null)
            {
                cursorArrowRect.gameObject.SetActive(p >= 0.92f);
            }

            if (crystalRig != null)
            {
                if (p < 0.45f)
                    crystalRig.SetState(CrystalRigController.CrystalVisualState.Intro);
                else
                    crystalRig.SetState(CrystalRigController.CrystalVisualState.Normal);
            }

            if (mainMenuContentGroup != null)
            {
                float menuFade = SmoothStep01(Mathf.InverseLerp(0.60f, 0.96f, p));
                mainMenuContentGroup.alpha = menuFade;
                mainMenuContentGroup.blocksRaycasts = menuFade > 0.9f;
            }
        }

        private static float SmoothStep01(float t)
        {
            t = Mathf.Clamp01(t);
            return t * t * (3f - 2f * t);
        }
    }
}
