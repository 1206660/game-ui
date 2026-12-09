using UnityEngine;
using UnityEngine.UI;

namespace ZeroProject.UI
{
    /// <summary>
    /// Live dual-wave resonance oscilloscope used in the LOAD MEMORY telemetry viewport.
    /// </summary>
    [ExecuteAlways]
    [RequireComponent(typeof(CanvasRenderer))]
    public class WaveformGraphic : MaskableGraphic
    {
        public enum WaveMode
        {
            Sync,
            NoSignal,
            PurgeArmed
        }

        public WaveMode mode = WaveMode.Sync;
        public int sampleCount = 96;
        public float phase = 0f;
        public bool animate = true;

        public Color syncCyanColor = new Color(0.49f, 0.88f, 0.93f, 0.90f);
        public Color syncCrimsonColor = new Color(0.84f, 0.22f, 0.27f, 0.95f);
        public Color noSignalColor = new Color(0.65f, 0.70f, 0.75f, 0.45f);
        public Color purgePrimaryColor = new Color(0.90f, 0.22f, 0.22f, 0.96f);
        public Color purgeSecondaryColor = new Color(0.95f, 0.48f, 0.25f, 0.88f);

        private void Update()
        {
            if (animate && Application.isPlaying)
            {
                float speed = mode == WaveMode.PurgeArmed ? 4.2f : 1.8f;
                phase += Time.unscaledDeltaTime * speed;
                SetVerticesDirty();
            }
        }

        public void SetModeAndPhase(WaveMode newMode, float newPhase)
        {
            mode = newMode;
            phase = newPhase;
            SetVerticesDirty();
        }

        protected override void OnPopulateMesh(VertexHelper vh)
        {
            vh.Clear();
            Rect r = GetPixelAdjustedRect();
            if (r.width <= 4f || r.height <= 4f)
                return;

            int count = Mathf.Max(24, sampleCount);
            float midY = r.center.y;

            if (mode == WaveMode.NoSignal)
            {
                DrawFlatLine(vh, r.xMin, r.xMax, midY, 1.5f, noSignalColor * color);
                return;
            }

            float ampMax = r.height * (mode == WaveMode.PurgeArmed ? 0.44f : 0.40f);
            float freqA = mode == WaveMode.PurgeArmed ? 18.5f : 15.0f;
            float freqB = mode == WaveMode.PurgeArmed ? 14.2f : 12.0f;
            float thicknessA = mode == WaveMode.PurgeArmed ? 3.4f : 3.0f;
            float thicknessB = mode == WaveMode.PurgeArmed ? 2.8f : 2.5f;

            Color colA = (mode == WaveMode.PurgeArmed ? purgePrimaryColor : syncCrimsonColor) * color;
            Color colB = (mode == WaveMode.PurgeArmed ? purgeSecondaryColor : syncCyanColor) * color;

            DrawRibbonWave(vh, r, midY, count, ampMax, freqA, phase, thicknessA, colA, false);
            DrawRibbonWave(vh, r, midY, count, ampMax * 0.78f, freqB, -phase * 0.85f + 1.4f, thicknessB, colB, true);
        }

        private static void DrawFlatLine(VertexHelper vh, float x0, float x1, float y, float thickness, Color c)
        {
            float half = thickness * 0.5f;
            int idx = vh.currentVertCount;
            vh.AddVert(new Vector2(x0, y - half), c, Vector2.zero);
            vh.AddVert(new Vector2(x0, y + half), c, Vector2.zero);
            vh.AddVert(new Vector2(x1, y + half), c, Vector2.zero);
            vh.AddVert(new Vector2(x1, y - half), c, Vector2.zero);
            vh.AddTriangle(idx, idx + 1, idx + 2);
            vh.AddTriangle(idx, idx + 2, idx + 3);
        }

        private void DrawRibbonWave(
            VertexHelper vh,
            Rect r,
            float midY,
            int count,
            float maxAmp,
            float freq,
            float ph,
            float thickness,
            Color c,
            bool secondary)
        {
            Vector2 prev = Vector2.zero;
            for (int i = 0; i <= count; i++)
            {
                float u = i / (float)count;
                float x = Mathf.Lerp(r.xMin, r.xMax, u);
                // Smooth bell-curve taper at both edges matching reference frame_05
                float env = Mathf.Pow(Mathf.Sin(u * Mathf.PI), 1.4f);
                float carrier = Mathf.Sin(u * freq + ph);
                float mod = secondary
                    ? 0.65f + 0.35f * Mathf.Cos(u * 6.0f - ph * 0.5f)
                    : 0.70f + 0.30f * Mathf.Sin(u * 4.5f + ph * 0.4f);

                if (mode == WaveMode.PurgeArmed)
                {
                    carrier += 0.25f * Mathf.Sin(u * 29.0f + ph * 2.1f);
                }

                float y = midY + carrier * mod * env * maxAmp;
                Vector2 cur = new Vector2(x, y);

                if (i > 0)
                {
                    Vector2 dir = (cur - prev).normalized;
                    Vector2 n = new Vector2(-dir.y, dir.x) * (thickness * 0.5f);
                    int idx = vh.currentVertCount;
                    vh.AddVert(prev - n, c, Vector2.zero);
                    vh.AddVert(prev + n, c, Vector2.zero);
                    vh.AddVert(cur + n, c, Vector2.zero);
                    vh.AddVert(cur - n, c, Vector2.zero);
                    vh.AddTriangle(idx, idx + 1, idx + 2);
                    vh.AddTriangle(idx, idx + 2, idx + 3);
                }
                prev = cur;
            }
        }
    }
}
