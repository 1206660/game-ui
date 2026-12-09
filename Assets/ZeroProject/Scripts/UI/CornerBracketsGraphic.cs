using UnityEngine;
using UnityEngine.UI;

namespace ZeroProject.UI
{
    /// <summary>
    /// Renders 4 crisp L-shaped corner brackets around a target RectTransform.
    /// </summary>
    [ExecuteAlways]
    [RequireComponent(typeof(CanvasRenderer))]
    public class CornerBracketsGraphic : MaskableGraphic
    {
        public float armLength = 16f;
        public float thickness = 2.5f;

        protected override void OnPopulateMesh(VertexHelper vh)
        {
            vh.Clear();
            Rect r = GetPixelAdjustedRect();
            if (r.width <= 2f || r.height <= 2f)
                return;

            float armX = Mathf.Min(armLength, r.width * 0.4f);
            float armY = Mathf.Min(armLength, r.height * 0.4f);
            float t = Mathf.Max(1f, thickness);
            Color c = color;

            // Top-Left
            AddRect(vh, r.xMin, r.yMax - t, r.xMin + armX, r.yMax, c);
            AddRect(vh, r.xMin, r.yMax - armY, r.xMin + t, r.yMax, c);

            // Top-Right
            AddRect(vh, r.xMax - armX, r.yMax - t, r.xMax, r.yMax, c);
            AddRect(vh, r.xMax - t, r.yMax - armY, r.xMax, r.yMax, c);

            // Bottom-Left
            AddRect(vh, r.xMin, r.yMin, r.xMin + armX, r.yMin + t, c);
            AddRect(vh, r.xMin, r.yMin, r.xMin + t, r.yMin + armY, c);

            // Bottom-Right
            AddRect(vh, r.xMax - armX, r.yMin, r.xMax, r.yMin + t, c);
            AddRect(vh, r.xMax - t, r.yMin, r.xMax, r.yMin + armY, c);
        }

        private static void AddRect(VertexHelper vh, float x0, float y0, float x1, float y1, Color c)
        {
            int idx = vh.currentVertCount;
            vh.AddVert(new Vector2(x0, y0), c, Vector2.zero);
            vh.AddVert(new Vector2(x0, y1), c, Vector2.zero);
            vh.AddVert(new Vector2(x1, y1), c, Vector2.zero);
            vh.AddVert(new Vector2(x1, y0), c, Vector2.zero);
            vh.AddTriangle(idx, idx + 1, idx + 2);
            vh.AddTriangle(idx, idx + 2, idx + 3);
        }
    }
}
