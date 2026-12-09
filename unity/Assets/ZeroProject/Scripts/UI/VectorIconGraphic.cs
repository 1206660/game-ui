using UnityEngine;
using UnityEngine.UI;

namespace ZeroProject.UI
{
    /// <summary>
    /// Crisp vector UI icons and geometric decorative elements (diamonds, arrows, keycaps, gamepad glyphs, rails).
    /// </summary>
    [ExecuteAlways]
    [RequireComponent(typeof(CanvasRenderer))]
    public class VectorIconGraphic : MaskableGraphic
    {
        public enum IconType
        {
            DiamondFilled,
            DiamondHollow,
            PointerArrow,
            TriangleRight,
            ArrowLeft,
            ArrowRight,
            ArrowUp,
            ArrowDown,
            EnterGlyph,
            MusicNote,
            ScreenDot,
            SquareHollow,
            DashedLine,
            VerticalRailWithTicks,
            GamepadStick,
            GamepadDPad
        }

        public IconType iconType = IconType.DiamondFilled;
        public float strokeWidth = 2f;
        public Color secondaryColor = new Color(0.84f, 0.22f, 0.27f, 1f);
        public int tickCount = 5;
        public int dpadHighlightDir = 0; // 0=Left, 1=Right, 2=Up, 3=Down

        protected override void OnPopulateMesh(VertexHelper vh)
        {
            vh.Clear();
            Rect r = GetPixelAdjustedRect();
            if (r.width <= 1f || r.height <= 1f)
                return;

            Color c = color;
            Color sec = secondaryColor * new Color(1f, 1f, 1f, color.a);
            Vector2 center = r.center;
            float rx = r.width * 0.5f;
            float ry = r.height * 0.5f;

            switch (iconType)
            {
                case IconType.DiamondFilled:
                    AddDiamond(vh, center, rx, ry, c);
                    break;

                case IconType.DiamondHollow:
                    AddHollowDiamond(vh, center, rx, ry, strokeWidth, c);
                    break;

                case IconType.SquareHollow:
                    AddHollowRect(vh, r, strokeWidth, c);
                    break;

                case IconType.TriangleRight:
                {
                    float s = Mathf.Min(rx, ry) * 0.85f;
                    AddTriangle(
                        vh,
                        new Vector2(center.x - s * 0.55f, center.y - s * 0.7f),
                        new Vector2(center.x - s * 0.55f, center.y + s * 0.7f),
                        new Vector2(center.x + s * 0.75f, center.y),
                        c
                    );
                    break;
                }

                case IconType.PointerArrow:
                {
                    float d = Mathf.Min(ry * 0.55f, 4.5f);
                    Vector2 tail = new Vector2(r.xMin + d + 1f, center.y);
                    Vector2 tip = new Vector2(r.xMax - 1f, center.y);
                    AddDiamond(vh, tail, d, d, c);
                    AddLine(vh, tail, new Vector2(tip.x - 7f, center.y), Mathf.Max(1.6f, strokeWidth), c);
                    AddTriangle(
                        vh,
                        new Vector2(tip.x - 9f, center.y - 5f),
                        new Vector2(tip.x - 9f, center.y + 5f),
                        tip,
                        c
                    );
                    break;
                }

                case IconType.ArrowLeft:
                    DrawArrow(vh, center, Mathf.Min(rx, ry), -1f, 0f, strokeWidth, c);
                    break;

                case IconType.ArrowRight:
                    DrawArrow(vh, center, Mathf.Min(rx, ry), 1f, 0f, strokeWidth, c);
                    break;

                case IconType.ArrowUp:
                    DrawArrow(vh, center, Mathf.Min(rx, ry), 0f, 1f, strokeWidth, c);
                    break;

                case IconType.ArrowDown:
                    DrawArrow(vh, center, Mathf.Min(rx, ry), 0f, -1f, strokeWidth, c);
                    break;

                case IconType.EnterGlyph:
                {
                    float s = Mathf.Min(rx, ry) * 0.75f;
                    Vector2 p0 = new Vector2(center.x + s * 0.7f, center.y + s * 0.55f);
                    Vector2 p1 = new Vector2(center.x + s * 0.7f, center.y - s * 0.25f);
                    Vector2 p2 = new Vector2(center.x - s * 0.45f, center.y - s * 0.25f);
                    AddLine(vh, p0, p1, strokeWidth, c);
                    AddLine(vh, p1, p2, strokeWidth, c);
                    AddTriangle(
                        vh,
                        new Vector2(p2.x + 1f, p2.y - s * 0.45f),
                        new Vector2(p2.x + 1f, p2.y + s * 0.45f),
                        new Vector2(p2.x - s * 0.55f, p2.y),
                        c
                    );
                    break;
                }

                case IconType.MusicNote:
                {
                    float s = Mathf.Min(rx, ry) * 0.85f;
                    Vector2 head = new Vector2(center.x - s * 0.35f, center.y - s * 0.45f);
                    AddDiamond(vh, head, s * 0.36f, s * 0.28f, c);
                    Vector2 stemB = new Vector2(head.x + s * 0.28f, head.y);
                    Vector2 stemT = new Vector2(stemB.x, center.y + s * 0.72f);
                    AddLine(vh, stemB, stemT, strokeWidth, c);
                    AddLine(vh, stemT, new Vector2(stemT.x + s * 0.52f, stemT.y - s * 0.28f), strokeWidth * 1.15f, c);
                    break;
                }

                case IconType.ScreenDot:
                {
                    Rect box = new Rect(center.x - rx * 0.78f, center.y - ry * 0.62f, rx * 1.56f, ry * 1.24f);
                    AddHollowRect(vh, box, Mathf.Max(1.4f, strokeWidth), c);
                    AddDiamond(vh, center, Mathf.Min(rx, ry) * 0.25f, Mathf.Min(rx, ry) * 0.25f, sec);
                    break;
                }

                case IconType.DashedLine:
                {
                    float x = r.xMin;
                    float dash = 8f;
                    float gap = 6f;
                    while (x < r.xMax)
                    {
                        float xEnd = Mathf.Min(r.xMax, x + dash);
                        AddLine(vh, new Vector2(x, center.y), new Vector2(xEnd, center.y), strokeWidth, c);
                        x += dash + gap;
                    }
                    break;
                }

                case IconType.VerticalRailWithTicks:
                {
                    AddLine(vh, new Vector2(center.x, r.yMin), new Vector2(center.x, r.yMax), 1.3f, c);
                    int ticks = Mathf.Max(2, tickCount);
                    float tickHalf = Mathf.Min(rx * 0.8f, 6f);
                    for (int i = 0; i < ticks; i++)
                    {
                        float t = ticks == 1 ? 0.5f : i / (float)(ticks - 1);
                        float y = Mathf.Lerp(r.yMax - 4f, r.yMin + 4f, t);
                        AddLine(vh, new Vector2(center.x - tickHalf, y), new Vector2(center.x + tickHalf, y), 1.3f, c);
                    }
                    break;
                }

                case IconType.GamepadStick:
                {
                    float rad = Mathf.Min(rx, ry) * 0.76f;
                    AddCircleRing(vh, center, rad, strokeWidth, 16, c);
                    AddCircleFilled(vh, center, rad * 0.42f, 12, c);
                    Vector2 tip = center;
                    if (dpadHighlightDir == 0) tip = center + new Vector2(-rad * 0.95f, 0f);
                    else if (dpadHighlightDir == 1) tip = center + new Vector2(rad * 0.95f, 0f);
                    else if (dpadHighlightDir == 2) tip = center + new Vector2(0f, rad * 0.95f);
                    else tip = center + new Vector2(0f, -rad * 0.95f);
                    AddDiamond(vh, tip, rad * 0.24f, rad * 0.24f, c);
                    break;
                }

                case IconType.GamepadDPad:
                {
                    float s = Mathf.Min(rx, ry) * 0.85f;
                    float arm = s * 0.34f;
                    // Center block
                    AddRect(vh, new Rect(center.x - arm, center.y - arm, arm * 2f, arm * 2f), c);
                    // Left, Right, Up, Down arms
                    AddRect(vh, new Rect(center.x - s, center.y - arm, s - arm, arm * 2f), dpadHighlightDir == 0 ? sec : c);
                    AddRect(vh, new Rect(center.x + arm, center.y - arm, s - arm, arm * 2f), dpadHighlightDir == 1 ? sec : c);
                    AddRect(vh, new Rect(center.x - arm, center.y + arm, arm * 2f, s - arm), dpadHighlightDir == 2 ? sec : c);
                    AddRect(vh, new Rect(center.x - arm, center.y - s, arm * 2f, s - arm), dpadHighlightDir == 3 ? sec : c);
                    break;
                }
            }
        }

        private static void DrawArrow(VertexHelper vh, Vector2 center, float s, float dx, float dy, float width, Color c)
        {
            Vector2 dir = new Vector2(dx, dy).normalized;
            Vector2 perp = new Vector2(-dir.y, dir.x);
            Vector2 start = center - dir * (s * 0.65f);
            Vector2 tip = center + dir * (s * 0.72f);
            Vector2 headBase = tip - dir * (s * 0.55f);
            AddLine(vh, start, tip - dir * (s * 0.2f), width, c);
            AddLine(vh, tip, headBase + perp * (s * 0.48f), width, c);
            AddLine(vh, tip, headBase - perp * (s * 0.48f), width, c);
        }

        private static void AddDiamond(VertexHelper vh, Vector2 center, float rx, float ry, Color c)
        {
            int idx = vh.currentVertCount;
            vh.AddVert(new Vector2(center.x, center.y + ry), c, Vector2.zero);
            vh.AddVert(new Vector2(center.x + rx, center.y), c, Vector2.zero);
            vh.AddVert(new Vector2(center.x, center.y - ry), c, Vector2.zero);
            vh.AddVert(new Vector2(center.x - rx, center.y), c, Vector2.zero);
            vh.AddTriangle(idx, idx + 1, idx + 2);
            vh.AddTriangle(idx, idx + 2, idx + 3);
        }

        private static void AddHollowDiamond(VertexHelper vh, Vector2 center, float rx, float ry, float w, Color c)
        {
            Vector2 t = new Vector2(center.x, center.y + ry);
            Vector2 r = new Vector2(center.x + rx, center.y);
            Vector2 b = new Vector2(center.x, center.y - ry);
            Vector2 l = new Vector2(center.x - rx, center.y);
            AddLine(vh, t, r, w, c);
            AddLine(vh, r, b, w, c);
            AddLine(vh, b, l, w, c);
            AddLine(vh, l, t, w, c);
        }

        private static void AddHollowRect(VertexHelper vh, Rect rect, float w, Color c)
        {
            AddRect(vh, new Rect(rect.xMin, rect.yMax - w, rect.width, w), c);
            AddRect(vh, new Rect(rect.xMin, rect.yMin, rect.width, w), c);
            AddRect(vh, new Rect(rect.xMin, rect.yMin, w, rect.height), c);
            AddRect(vh, new Rect(rect.xMax - w, rect.yMin, w, rect.height), c);
        }

        private static void AddRect(VertexHelper vh, Rect rect, Color c)
        {
            int idx = vh.currentVertCount;
            vh.AddVert(new Vector2(rect.xMin, rect.yMin), c, Vector2.zero);
            vh.AddVert(new Vector2(rect.xMin, rect.yMax), c, Vector2.zero);
            vh.AddVert(new Vector2(rect.xMax, rect.yMax), c, Vector2.zero);
            vh.AddVert(new Vector2(rect.xMax, rect.yMin), c, Vector2.zero);
            vh.AddTriangle(idx, idx + 1, idx + 2);
            vh.AddTriangle(idx, idx + 2, idx + 3);
        }

        private static void AddTriangle(VertexHelper vh, Vector2 a, Vector2 b, Vector2 c, Color col)
        {
            int idx = vh.currentVertCount;
            vh.AddVert(a, col, Vector2.zero);
            vh.AddVert(b, col, Vector2.zero);
            vh.AddVert(c, col, Vector2.zero);
            vh.AddTriangle(idx, idx + 1, idx + 2);
        }

        private static void AddLine(VertexHelper vh, Vector2 a, Vector2 b, float width, Color c)
        {
            Vector2 dir = (b - a).normalized;
            Vector2 n = new Vector2(-dir.y, dir.x) * (width * 0.5f);
            int idx = vh.currentVertCount;
            vh.AddVert(a - n, c, Vector2.zero);
            vh.AddVert(a + n, c, Vector2.zero);
            vh.AddVert(b + n, c, Vector2.zero);
            vh.AddVert(b - n, c, Vector2.zero);
            vh.AddTriangle(idx, idx + 1, idx + 2);
            vh.AddTriangle(idx, idx + 2, idx + 3);
        }

        private static void AddCircleRing(VertexHelper vh, Vector2 center, float radius, float w, int segs, Color c)
        {
            for (int i = 0; i < segs; i++)
            {
                float a0 = i * Mathf.PI * 2f / segs;
                float a1 = (i + 1) * Mathf.PI * 2f / segs;
                Vector2 p0 = center + new Vector2(Mathf.Cos(a0), Mathf.Sin(a0)) * radius;
                Vector2 p1 = center + new Vector2(Mathf.Cos(a1), Mathf.Sin(a1)) * radius;
                AddLine(vh, p0, p1, w, c);
            }
        }

        private static void AddCircleFilled(VertexHelper vh, Vector2 center, float radius, int segs, Color c)
        {
            int centerIdx = vh.currentVertCount;
            vh.AddVert(center, c, Vector2.zero);
            for (int i = 0; i <= segs; i++)
            {
                float a = i * Mathf.PI * 2f / segs;
                vh.AddVert(center + new Vector2(Mathf.Cos(a), Mathf.Sin(a)) * radius, c, Vector2.zero);
                if (i > 0)
                {
                    vh.AddTriangle(centerIdx, centerIdx + i, centerIdx + i + 1);
                }
            }
        }
    }
}
