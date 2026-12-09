using UnityEngine;

namespace ZeroProject.Visuals
{
    /// <summary>
    /// Controls a 3D crystal studio assembly (outer glass facets, wireframe cage, glowing inner core,
    /// and optional orbital ring + diamond satellites) across Normal, Empty, PurgeArmed, and Intro states.
    /// </summary>
    public class CrystalRigController : MonoBehaviour
    {
        public enum CrystalVisualState
        {
            Normal,
            Empty,
            PurgeArmed,
            Intro
        }

        [Header("Renderers")]
        public Renderer outerGlassRenderer;
        public Renderer wireframeRenderer;
        public Renderer innerCoreRenderer;
        public Renderer orbitalRingRenderer;
        public Renderer[] satelliteRenderers;

        [Header("Transforms")]
        public Transform crystalSpinTransform;
        public Transform orbitalPivotTransform;

        [Header("Motion")]
        public float baseRotationSpeed = 32f;
        public float bobAmplitude = 0.045f;
        public float bobSpeed = 1.6f;

        private CrystalVisualState _targetState = CrystalVisualState.Normal;
        private float _spinBoost = 0f;
        private float _angleY = 24f;
        private float _orbitAngle = 0f;

        private MaterialPropertyBlock _glassMpb;
        private MaterialPropertyBlock _wireMpb;
        private MaterialPropertyBlock _coreMpb;
        private MaterialPropertyBlock _ringMpb;

        private Color _curGlassBase, _curGlassRim, _curWireCol, _curCoreCol, _curCoreHot, _curRingCol;
        private float _curGlassOpacity, _curCoreAlpha;
        private bool _initialized;

        private static readonly int PropBaseColor = Shader.PropertyToID("_BaseColor");
        private static readonly int PropRimColor = Shader.PropertyToID("_RimColor");
        private static readonly int PropOpacity = Shader.PropertyToID("_Opacity");
        private static readonly int PropColor = Shader.PropertyToID("_Color");
        private static readonly int PropAlpha = Shader.PropertyToID("_Alpha");
        private static readonly int PropCoreColor = Shader.PropertyToID("_CoreColor");
        private static readonly int PropHotColor = Shader.PropertyToID("_HotColor");

        private void Awake()
        {
            EnsureInit();
        }

        private void EnsureInit()
        {
            if (_initialized) return;
            _glassMpb = new MaterialPropertyBlock();
            _wireMpb = new MaterialPropertyBlock();
            _coreMpb = new MaterialPropertyBlock();
            _ringMpb = new MaterialPropertyBlock();
            ApplyStateImmediate(_targetState, _angleY);
            _initialized = true;
        }

        public void SetState(CrystalVisualState state, bool triggerSpinImpulse = false)
        {
            EnsureInit();
            if (_targetState != state || triggerSpinImpulse)
            {
                _spinBoost = Mathf.Max(_spinBoost, 190f);
            }
            _targetState = state;
        }

        public void TriggerSpinImpulse()
        {
            _spinBoost = Mathf.Max(_spinBoost, 210f);
        }

        public void ApplyStateImmediate(CrystalVisualState state, float fixedAngleY)
        {
            if (_glassMpb == null)
            {
                _glassMpb = new MaterialPropertyBlock();
                _wireMpb = new MaterialPropertyBlock();
                _coreMpb = new MaterialPropertyBlock();
                _ringMpb = new MaterialPropertyBlock();
            }

            _targetState = state;
            _angleY = fixedAngleY;
            _spinBoost = 0f;

            GetPalette(
                state,
                out _curGlassBase,
                out _curGlassRim,
                out _curGlassOpacity,
                out _curWireCol,
                out _curCoreCol,
                out _curCoreHot,
                out _curCoreAlpha,
                out _curRingCol
            );

            ApplyTransforms(0f);
            PushPropertyBlocks();
        }

        private void Update()
        {
            EnsureInit();
            float dt = Time.unscaledDeltaTime;

            float speed = baseRotationSpeed + (_targetState == CrystalVisualState.PurgeArmed ? 35f : 0f) + _spinBoost;
            _angleY = (_angleY + speed * dt) % 360f;
            _spinBoost = Mathf.MoveTowards(_spinBoost, 0f, dt * 360f);
            _orbitAngle = (_orbitAngle + 42f * dt) % 360f;

            GetPalette(
                _targetState,
                out Color tGlassBase,
                out Color tGlassRim,
                out float tGlassOp,
                out Color tWire,
                out Color tCore,
                out Color tHot,
                out float tCoreAlpha,
                out Color tRing
            );

            float k = Mathf.Min(1f, dt * 9f);
            _curGlassBase = Color.Lerp(_curGlassBase, tGlassBase, k);
            _curGlassRim = Color.Lerp(_curGlassRim, tGlassRim, k);
            _curGlassOpacity = Mathf.Lerp(_curGlassOpacity, tGlassOp, k);
            _curWireCol = Color.Lerp(_curWireCol, tWire, k);
            _curCoreCol = Color.Lerp(_curCoreCol, tCore, k);
            _curCoreHot = Color.Lerp(_curCoreHot, tHot, k);
            _curCoreAlpha = Mathf.Lerp(_curCoreAlpha, tCoreAlpha, k);
            _curRingCol = Color.Lerp(_curRingCol, tRing, k);

            ApplyTransforms(Mathf.Sin(Time.unscaledTime * bobSpeed) * bobAmplitude);
            PushPropertyBlocks();
        }

        private void ApplyTransforms(float bobY)
        {
            if (crystalSpinTransform != null)
            {
                crystalSpinTransform.localPosition = new Vector3(0f, bobY, 0f);
                crystalSpinTransform.localRotation = Quaternion.Euler(14f, _angleY, -10f);
            }

            if (orbitalPivotTransform != null)
            {
                orbitalPivotTransform.localPosition = new Vector3(0f, bobY, 0f);
                orbitalPivotTransform.localRotation = Quaternion.Euler(18f, _orbitAngle, -16f);
            }
        }

        private void PushPropertyBlocks()
        {
            if (outerGlassRenderer != null)
            {
                outerGlassRenderer.GetPropertyBlock(_glassMpb);
                _glassMpb.SetColor(PropBaseColor, _curGlassBase);
                _glassMpb.SetColor(PropRimColor, _curGlassRim);
                _glassMpb.SetFloat(PropOpacity, _curGlassOpacity);
                outerGlassRenderer.SetPropertyBlock(_glassMpb);
            }

            if (wireframeRenderer != null)
            {
                wireframeRenderer.GetPropertyBlock(_wireMpb);
                _wireMpb.SetColor(PropColor, _curWireCol);
                _wireMpb.SetFloat(PropAlpha, 0.96f);
                wireframeRenderer.SetPropertyBlock(_wireMpb);
            }

            if (innerCoreRenderer != null)
            {
                innerCoreRenderer.enabled = _curCoreAlpha > 0.03f;
                if (innerCoreRenderer.enabled)
                {
                    innerCoreRenderer.GetPropertyBlock(_coreMpb);
                    _coreMpb.SetColor(PropCoreColor, _curCoreCol);
                    _coreMpb.SetColor(PropHotColor, _curCoreHot);
                    _coreMpb.SetFloat(PropAlpha, _curCoreAlpha);
                    innerCoreRenderer.SetPropertyBlock(_coreMpb);
                }
            }

            if (orbitalRingRenderer != null)
            {
                orbitalRingRenderer.GetPropertyBlock(_ringMpb);
                _ringMpb.SetColor(PropColor, _curRingCol);
                _ringMpb.SetFloat(PropAlpha, _targetState == CrystalVisualState.Empty ? 0.25f : 0.92f);
                orbitalRingRenderer.SetPropertyBlock(_ringMpb);
            }

            if (satelliteRenderers != null)
            {
                foreach (Renderer sr in satelliteRenderers)
                {
                    if (sr == null) continue;
                    sr.enabled = _targetState != CrystalVisualState.Empty;
                    sr.GetPropertyBlock(_ringMpb);
                    _ringMpb.SetColor(PropColor, _curRingCol);
                    _ringMpb.SetFloat(PropAlpha, 0.95f);
                    sr.SetPropertyBlock(_ringMpb);
                }
            }
        }

        private static void GetPalette(
            CrystalVisualState state,
            out Color glassBase,
            out Color glassRim,
            out float glassOpacity,
            out Color wireCol,
            out Color coreCol,
            out Color coreHot,
            out float coreAlpha,
            out Color ringCol)
        {
            switch (state)
            {
                case CrystalVisualState.Empty:
                    glassBase = new Color(0.60f, 0.65f, 0.70f, 0.25f);
                    glassRim = new Color(0.75f, 0.80f, 0.85f, 0.8f);
                    glassOpacity = 0.24f;
                    wireCol = new Color(0.72f, 0.76f, 0.80f, 1f);
                    coreCol = new Color(0.4f, 0.45f, 0.5f, 0f);
                    coreHot = new Color(0.5f, 0.5f, 0.5f, 0f);
                    coreAlpha = 0f;
                    ringCol = new Color(0.65f, 0.70f, 0.75f, 1f);
                    break;

                case CrystalVisualState.PurgeArmed:
                    glassBase = new Color(0.92f, 0.38f, 0.24f, 0.55f);
                    glassRim = new Color(1.00f, 0.76f, 0.44f, 1f);
                    glassOpacity = 0.58f;
                    wireCol = new Color(1.00f, 0.82f, 0.55f, 1f);
                    coreCol = new Color(0.95f, 0.22f, 0.14f, 1f);
                    coreHot = new Color(1.00f, 0.85f, 0.48f, 1f);
                    coreAlpha = 0.98f;
                    ringCol = new Color(0.95f, 0.36f, 0.28f, 1f);
                    break;

                case CrystalVisualState.Intro:
                    glassBase = new Color(0.64f, 0.86f, 0.95f, 0.48f);
                    glassRim = new Color(0.88f, 0.98f, 1.00f, 1f);
                    glassOpacity = 0.48f;
                    wireCol = new Color(0.95f, 0.99f, 1.00f, 1f);
                    coreCol = new Color(0.45f, 0.78f, 0.88f, 1f);
                    coreHot = new Color(0.90f, 0.98f, 1.00f, 1f);
                    coreAlpha = 0.55f;
                    ringCol = new Color(0.52f, 0.88f, 0.94f, 1f);
                    break;

                default: // Normal
                    glassBase = new Color(0.66f, 0.80f, 0.88f, 0.48f);
                    glassRim = new Color(0.92f, 0.98f, 1.00f, 1f);
                    glassOpacity = 0.46f;
                    wireCol = new Color(0.96f, 0.99f, 1.00f, 1f);
                    coreCol = new Color(0.86f, 0.20f, 0.28f, 1f);
                    coreHot = new Color(1.00f, 0.72f, 0.76f, 1f);
                    coreAlpha = 0.95f;
                    ringCol = new Color(0.50f, 0.86f, 0.92f, 1f);
                    break;
            }
        }
    }
}
