using UnityEngine;
using UnityEngine.UI;

namespace ZeroProject.UI
{
    /// <summary>
    /// 17-bar bottom-left audio spectrum visualizer beside "First Light Particles".
    /// Reads live AudioSource spectrum data with smooth procedural harmonic fallback.
    /// </summary>
    public class SpectrumVisualizer : MonoBehaviour
    {
        public Image[] bars;
        public AudioSource bgmSource;
        public Color lowColor = new Color(0.28f, 0.35f, 0.42f, 0.85f);
        public Color midColor = new Color(0.45f, 0.65f, 0.74f, 0.92f);
        public Color peakCrimson = new Color(0.82f, 0.24f, 0.29f, 0.95f);

        private readonly float[] _spectrum = new float[64];
        private readonly float[] _smoothed = new float[17];
        private static readonly float[] BaseCurve =
        {
            0.18f, 0.22f, 0.28f, 0.42f, 0.68f, 0.54f, 0.82f, 0.95f,
            0.78f, 0.62f, 0.46f, 0.32f, 0.25f, 0.20f, 0.18f, 0.16f, 0.16f
        };

        private void OnEnable()
        {
            ApplySnapshot(0.35f);
        }

        private void Update()
        {
            if (bars == null || bars.Length == 0)
                return;

            bool hasLiveAudio = bgmSource != null && bgmSource.isPlaying;
            if (hasLiveAudio)
            {
                bgmSource.GetSpectrumData(_spectrum, 0, FFTWindow.BlackmanHarris);
            }

            float t = Time.unscaledTime;
            for (int i = 0; i < bars.Length && i < _smoothed.Length; i++)
            {
                float target = BaseCurve[i] * (0.55f + 0.45f * Mathf.Abs(Mathf.Sin(t * (2.2f + i * 0.27f) + i * 0.7f)));
                if (hasLiveAudio)
                {
                    float s = _spectrum[Mathf.Clamp(i * 2 + 1, 0, _spectrum.Length - 1)] * 28f;
                    target = Mathf.Clamp01(Mathf.Max(target * 0.45f, s * 0.85f + BaseCurve[i] * 0.25f));
                }

                _smoothed[i] = Mathf.Lerp(_smoothed[i], target, Time.unscaledDeltaTime * 14f);
                ApplyBarVisual(i, _smoothed[i]);
            }
        }

        public void ApplySnapshot(float phaseOffset)
        {
            if (bars == null)
                return;

            for (int i = 0; i < bars.Length && i < BaseCurve.Length; i++)
            {
                float v = Mathf.Clamp01(BaseCurve[i] * (0.72f + 0.28f * Mathf.Sin(phaseOffset + i * 0.85f)));
                _smoothed[i] = v;
                ApplyBarVisual(i, v);
            }
        }

        private void ApplyBarVisual(int index, float normHeight)
        {
            Image bar = bars[index];
            if (bar == null)
                return;

            RectTransform rt = bar.rectTransform;
            float h = Mathf.Lerp(3f, 18f, Mathf.Clamp01(normHeight));
            rt.sizeDelta = new Vector2(rt.sizeDelta.x, h);

            if (index >= 5 && index <= 9 && normHeight > 0.72f)
                bar.color = Color.Lerp(midColor, peakCrimson, (normHeight - 0.72f) / 0.28f);
            else if (normHeight > 0.45f)
                bar.color = Color.Lerp(lowColor, midColor, (normHeight - 0.45f) / 0.55f);
            else
                bar.color = lowColor;
        }
    }
}
