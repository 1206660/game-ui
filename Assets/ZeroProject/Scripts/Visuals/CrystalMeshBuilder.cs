using System.Collections.Generic;
using UnityEngine;

namespace ZeroProject.Visuals
{
    /// <summary>
    /// Procedural mesh builders for the faceted octahedron crystal, 3D wireframe cage,
    /// tilted orbital ring, and tiny diamond satellites.
    /// </summary>
    public static class CrystalMeshBuilder
    {
        public static Mesh CreateOctahedronMesh(float radius, float halfHeight)
        {
            Vector3 top = new Vector3(0f, halfHeight, 0f);
            Vector3 bottom = new Vector3(0f, -halfHeight, 0f);
            Vector3 p0 = new Vector3(radius, 0f, 0f);
            Vector3 p1 = new Vector3(0f, 0f, radius);
            Vector3 p2 = new Vector3(-radius, 0f, 0f);
            Vector3 p3 = new Vector3(0f, 0f, -radius);

            Vector3[] tris =
            {
                top, p1, p0,
                top, p2, p1,
                top, p3, p2,
                top, p0, p3,
                bottom, p0, p1,
                bottom, p1, p2,
                bottom, p2, p3,
                bottom, p3, p0
            };

            var verts = new Vector3[tris.Length];
            var norms = new Vector3[tris.Length];
            var indices = new int[tris.Length];

            for (int i = 0; i < tris.Length; i += 3)
            {
                Vector3 a = tris[i];
                Vector3 b = tris[i + 1];
                Vector3 c = tris[i + 2];
                Vector3 n = Vector3.Cross(b - a, c - a).normalized;

                verts[i] = a;
                verts[i + 1] = b;
                verts[i + 2] = c;
                norms[i] = n;
                norms[i + 1] = n;
                norms[i + 2] = n;
                indices[i] = i;
                indices[i + 1] = i + 1;
                indices[i + 2] = i + 2;
            }

            Mesh m = new Mesh { name = "OctahedronFaceted" };
            m.vertices = verts;
            m.normals = norms;
            m.triangles = indices;
            m.RecalculateBounds();
            return m;
        }

        public static Mesh CreateOctahedronWireframeMesh(float radius, float halfHeight, float thickness)
        {
            Vector3 top = new Vector3(0f, halfHeight, 0f);
            Vector3 bottom = new Vector3(0f, -halfHeight, 0f);
            Vector3 p0 = new Vector3(radius, 0f, 0f);
            Vector3 p1 = new Vector3(0f, 0f, radius);
            Vector3 p2 = new Vector3(-radius, 0f, 0f);
            Vector3 p3 = new Vector3(0f, 0f, -radius);

            (Vector3, Vector3)[] edges =
            {
                (top, p0), (top, p1), (top, p2), (top, p3),
                (bottom, p0), (bottom, p1), (bottom, p2), (bottom, p3),
                (p0, p1), (p1, p2), (p2, p3), (p3, p0)
            };

            var verts = new List<Vector3>();
            var norms = new List<Vector3>();
            var indices = new List<int>();

            foreach (var (a, b) in edges)
            {
                AddEdgeRod(verts, norms, indices, a, b, thickness);
            }

            Mesh m = new Mesh { name = "OctahedronWireframe" };
            m.SetVertices(verts);
            m.SetNormals(norms);
            m.SetTriangles(indices, 0);
            m.RecalculateBounds();
            return m;
        }

        public static Mesh CreateOrbitalRingMesh(float radius, float tubeRadius, int segments)
        {
            var verts = new List<Vector3>();
            var norms = new List<Vector3>();
            var indices = new List<int>();

            int sides = 6;
            for (int i = 0; i <= segments; i++)
            {
                float theta = (i / (float)segments) * Mathf.PI * 2f;
                Vector3 radial = new Vector3(Mathf.Cos(theta), 0f, Mathf.Sin(theta));
                Vector3 center = radial * radius;

                for (int j = 0; j < sides; j++)
                {
                    float phi = (j / (float)sides) * Mathf.PI * 2f;
                    Vector3 offset = radial * (Mathf.Cos(phi) * tubeRadius) + Vector3.up * (Mathf.Sin(phi) * tubeRadius);
                    verts.Add(center + offset);
                    norms.Add(offset.normalized);
                }
            }

            for (int i = 0; i < segments; i++)
            {
                int row0 = i * sides;
                int row1 = (i + 1) * sides;
                for (int j = 0; j < sides; j++)
                {
                    int next = (j + 1) % sides;
                    indices.Add(row0 + j);
                    indices.Add(row1 + j);
                    indices.Add(row1 + next);

                    indices.Add(row0 + j);
                    indices.Add(row1 + next);
                    indices.Add(row0 + next);
                }
            }

            Mesh m = new Mesh { name = "OrbitalRing" };
            m.SetVertices(verts);
            m.SetNormals(norms);
            m.SetTriangles(indices, 0);
            m.RecalculateBounds();
            return m;
        }

        private static void AddEdgeRod(
            List<Vector3> verts,
            List<Vector3> norms,
            List<int> indices,
            Vector3 a,
            Vector3 b,
            float r)
        {
            Vector3 dir = (b - a).normalized;
            Vector3 up = Mathf.Abs(Vector3.Dot(dir, Vector3.up)) > 0.9f ? Vector3.right : Vector3.up;
            Vector3 u = Vector3.Cross(dir, up).normalized * r;
            Vector3 v = Vector3.Cross(dir, u).normalized * r;

            Vector3[] ringA = { a + u, a + v, a - u, a - v };
            Vector3[] ringB = { b + u, b + v, b - u, b - v };

            for (int i = 0; i < 4; i++)
            {
                int next = (i + 1) % 4;
                Vector3 v0 = ringA[i];
                Vector3 v1 = ringB[i];
                Vector3 v2 = ringB[next];
                Vector3 v3 = ringA[next];
                Vector3 n = Vector3.Cross(v1 - v0, v2 - v0).normalized;

                int baseIdx = verts.Count;
                verts.Add(v0); verts.Add(v1); verts.Add(v2); verts.Add(v3);
                norms.Add(n); norms.Add(n); norms.Add(n); norms.Add(n);
                indices.Add(baseIdx); indices.Add(baseIdx + 1); indices.Add(baseIdx + 2);
                indices.Add(baseIdx); indices.Add(baseIdx + 2); indices.Add(baseIdx + 3);
            }
        }
    }
}
