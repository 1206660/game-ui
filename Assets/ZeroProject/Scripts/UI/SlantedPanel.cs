using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;

namespace ZeroProject.UI
{
    /// <summary>
    /// Renders a crisp slanted parallelogram card with optional drop shadow, gradient fill,
    /// outer border stroke, clipped argyle diamond lattice overlay, and glitch sweep highlight.
    /// </summary>
    [ExecuteAlways]
    [RequireComponent(typeof(CanvasRenderer))]
    public class SlantedPanel : MaskableGraphic
    {
        [Header("Geometry")]
        public float slantPixels = 16f;

        [Header("Fill")]
        public Color fillColor = new Color(0.91f, 0.93f, 0.95f, 0.88f);
        public bool useGradient = false;
        public Color gradientRightColor = new Color(0.75f, 0.20f, 0.25f, 0.95f);

        [Header("Shadow")]
        public bool shadowEnabled = false;
        public Color shadowColor = new Color(0.10f, 0.12f, 0.15f, 0.85f);
        public Vector2 shadowOffset = new Vector2(5f, -5f);

        [Header("Border")]
        public bool borderEnabled = true;
        public Color borderColor = new Color(0.65f, 0.69f, 0.74f, 0.65f);
        public float borderWidth = 1.5f;

        [Header("Diamond Lattice")]
        public bool latticeEnabled = false;
        public Color latticeColor = new Color(1f, 1f, 1f, 0.14f);
        public float latticeSpacing = 22f;
        public float latticeThickness = 1.1f;

        [Header("Glitch Sweep")]
        [Range(0f, 1f)]
        public float glitchAmount = 0f;

        protected override void OnPopulateMesh(VertexHelper vh)
        {
            vh.Clear();
            Rect r = GetPixelAdjustedRect();
            if (r.width <= 1f || r.height <= 1f)
                return;

            float slant = Mathf.Clamp(slantPixels, -r.width * 0.45f, r.width * 0.45f);
            float halfSlant = slant * 0.5f;

            Vector2 bl = new Vector2(r.xMin - halfSlant, r.yMin);
            Vector2 br = new Vector2(r.xMax - halfSlant, r.yMin);
            Vector2 tr = new Vector2(r.xMax + halfSlant, r.yMax);
            Vector2 tl = new Vector2(r.xMin + halfSlant, r.yMax);

            // 1. Offset Drop Shadow
            if (shadowEnabled && shadowColor.a > 0.001f)
            {
                AddQuad(
                    vh,
                    bl + shadowOffset,
                    tl + shadowOffset,
                    tr + shadowOffset,
                    br + shadowOffset,
                    shadowColor * color,
                    shadowColor * color
                );
            }

            // 2. Main Fill
            Color leftCol = fillColor * color;
            Color rightCol = (useGradient ? gradientRightColor : fillColor) * color;
            if (leftCol.a > 0.001f || rightCol.a > 0.001f)
            {
                AddQuad(vh, bl, tl, tr, br, leftCol, rightCol);
            }

            // 3. Clipped Diamond Lattice Overlay
            if (latticeEnabled && latticeColor.a > 0.001f && latticeSpacing > 4f)
            {
                DrawClippedLattice(vh, bl, tl, tr, br, r, latticeColor * color);
            }

            // 4. Transient Horizontal Glitch Sweep Bars
            if (glitchAmount > 0.01f)
            {
                float bandH = Mathf.Max(2f, r.height * 0.11f);
                float yMid1 = Mathf.Lerp(r.yMin, r.yMax, 0.35f);
                float yMid2 = Mathf.Lerp(r.yMin, r.yMax, 0.72f);
                Color gCol = new Color(1f, 1f, 1f, 0.35f * glitchAmount) * color;
                AddSlantedSlice(vh, r, halfSlant, yMid1 - bandH * 0.5f, yMid1 + bandH * 0.5f, gCol);
                AddSlantedSlice(vh, r, halfSlant, yMid2 - bandH * 0.3f, yMid2 + bandH * 0.3f, gCol);
            }

            // 5. Crisp Outer Border
            if (borderEnabled && borderWidth > 0.1f && borderColor.a > 0.001f)
            {
                Color bCol = borderColor * color;
                AddEdgeLine(vh, bl, tl, borderWidth, bCol);
                AddEdgeLine(vh, tl, tr, borderWidth, bCol);
                AddEdgeLine(vh, tr, br, borderWidth, bCol);
                AddEdgeLine(vh, br, bl, borderWidth, bCol);
            }
        }

        private static void AddSlantedSlice(VertexHelper vh, Rect r, float halfSlant, float y0, float y1, Color col)
        {
            float t0 = Mathf.InverseLerp(r.yMin, r.yMax, y0);
            float t1 = Mathf.InverseLerp(r.yMin, r.yMax, y1);
            float xOff0 = Mathf.Lerp(-halfSlant, halfSlant, t0);
            float xOff1 = Mathf.Lerp(-halfSlant, halfSlant, t1);
            AddQuad(
                vh,
                new Vector2(r.xMin + xOff0, y0),
                new Vector2(r.xMin + xOff1, y1),
                new Vector2(r.xMax + xOff1, y1),
                new Vector2(r.xMax + xOff0, y0),
                col,
                col
            );
        }

        private void DrawClippedLattice(VertexHelper vh, Vector2 bl, Vector2 tl, Vector2 tr, Vector2 br, Rect r, Color col)
        {
            float minX = Mathf.Min(bl.x, tl.x) - 4f;
            float maxX = Mathf.Max(br.x, tr.x) + 4f;
            float minY = r.yMin - 4f;
            float maxY = r.yMax + 4f;
            float spanY = maxY - minY;
            float step = Mathf.Max(8f, latticeSpacing);

            // Half-planes of convex quad: bl -> tl -> tr -> br (clockwise)
            // Inside means cross(edgeDir, p - edgeStart) <= 0 (for clockwise in XY)
            // Wait: Let's verify sign: bl(0,0) -> tl(0,1), edgeDir=(0,1). Point p=(1,0.5): edgeDir x (p-bl) = 0*0.5 - 1*1 = -1 <= 0. Yes!
            Vector2[] poly = { bl, tl, tr, br };

            // Slope +1 diagonals: y - x = c
            float cMin1 = minY - maxX;
            float cMax1 = maxY - minX;
            for (float c = Mathf.Floor(cMin1 / step) * step; c <= cMax1; c += step)
            {
                Vector2 p0 = new Vector2(minX - 10f, minX - 10f + c);
                Vector2 p1 = new Vector2(maxX + 10f, maxX + 10f + c);
                if (ClipSegmentToConvexQuad(ref p0, ref p1, poly))
                {
                    AddEdgeLine(vh, p0, p1, latticeThickness, col);
                }
            }

            // Slope -1 diagonals: y + x = c
            float cMin2 = minY + minX;
            float cMax2 = maxY + maxX;
            for (float c = Mathf.Floor(cMin2 / step) * step; c <= cMax2; c += step)
            {
                Vector2 p0 = new Vector2(minX - 10f, c - (minX - 10f));
                Vector2 p1 = new Vector2(maxX + 10f, c - (maxX + 10f));
                if (ClipSegmentToConvexQuad(ref p0, ref p1, poly))
                {
                    AddEdgeLine(vh, p0, p1, latticeThickness, col);
                }
            }
        }

        private static bool ClipSegmentToConvexQuad(ref Vector2 a, ref Vector2 b, Vector2[] poly)
        {
            float tEnter = 0f;
            float tLeave = 1f;
            Vector2 d = b - a;

            for (int i = 0; i < 4; i++)
            {
                Vector2 e0 = poly[i];
                Vector2 e1 = poly[(i + 1) % 4];
                Vector2 edge = e1 - e0;
                // Inward normal for clockwise polygon: (edge.y, -edge.x)
                Vector2 inward = new Vector2(edge.y, -edge.x);
                float num = Vector2.Dot(inward, e0 - a);
                float den = Vector2.Dot(inward, d);

                if (Mathf.Abs(den) < 1e-6f)
                {
                    if (num > 0f)
                        return false;
                }
                else
                {
                    float t = num / den;
                    if (den > 0f)
                    {
                        if (t > tEnter) tEnter = t;
                    }
                    else
                    {
                        if (t < tLeave) tLeave = t;
                    }
                    if (tEnter > tLeave)
                        return false;
                }
            }

            Vector2 origA = a;
            a = origA + d * tEnter;
            b = origA + d * tLeave;
            return (b - a).sqrMagnitude > 0.25f;
        }

        private static void AddQuad(VertexHelper vh, Vector2 bl, Vector2 tl, Vector2 tr, Vector2 br, Color leftCol, Color rightCol)
        {
            int idx = vh.currentVertCount;
            vh.AddVert(bl, leftCol, new Vector2(0f, 0f));
            vh.AddVert(tl, leftCol, new Vector2(0f, 1f));
            vh.AddVert(tr, rightCol, new Vector2(1f, 1f));
            vh.AddVert(br, rightCol, new Vector2(1f, 0f));
            vh.AddTriangle(idx, idx + 1, idx + 2);
            vh.AddTriangle(idx, idx + 2, idx + 3);
        }

        private static void AddEdgeLine(VertexHelper vh, Vector2 a, Vector2 b, float width, Color col)
        {
            Vector2 dir = (b - a).normalized;
            Vector2 n = new Vector2(-dir.y, dir.x) * (width * 0.5f);
            int idx = vh.currentVertCount;
            vh.AddVert(a - n, col, Vector2.zero);
            vh.AddVert(a + n, col, Vector2.zero);
            vh.AddVert(b + n, col, Vector2.zero);
            vh.AddVert(b - n, col, Vector2.zero);
            vh.AddTriangle(idx, idx + 1, idx + 2);
            vh.AddTriangle(idx, idx + 2, idx + 3);
        }
    }
}
