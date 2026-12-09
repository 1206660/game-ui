Shader "ZeroProject/UI/IntroOverlay"
{
    Properties
    {
        [PerRendererData] _MainTex ("Sprite Texture", 2D) = "white" {}
        _Color ("Tint", Color) = (1,1,1,1)
        _RayIntensity ("Ray Intensity", Range(0, 2)) = 1.0
        _SlashProgress ("Slash Progress", Range(0, 1)) = 0.0
        _OverlayAlpha ("Overlay Alpha", Range(0, 1)) = 1.0
        _AnimTime ("Anim Time", Float) = 0.0
    }

    SubShader
    {
        Tags
        {
            "Queue"="Transparent"
            "IgnoreProjector"="True"
            "RenderType"="Transparent"
            "PreviewType"="Plane"
        }

        Cull Off
        Lighting Off
        ZWrite Off
        ZTest [unity_GUIZTestMode]
        Blend SrcAlpha OneMinusSrcAlpha

        Pass
        {
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "UnityCG.cginc"

            struct appdata_t
            {
                float4 vertex   : POSITION;
                float4 color    : COLOR;
                float2 texcoord : TEXCOORD0;
            };

            struct v2f
            {
                float4 vertex   : SV_POSITION;
                fixed4 color    : COLOR;
                float2 uv       : TEXCOORD0;
            };

            fixed4 _Color;
            float _RayIntensity;
            float _SlashProgress;
            float _OverlayAlpha;
            float _AnimTime;

            v2f vert(appdata_t IN)
            {
                v2f OUT;
                OUT.vertex = UnityObjectToClipPos(IN.vertex);
                OUT.uv = IN.texcoord;
                OUT.color = IN.color * _Color;
                return OUT;
            }

            float hash11(float p)
            {
                p = frac(p * 0.1031);
                p *= p + 33.33;
                p *= p + p;
                return frac(p);
            }

            float angularNoise(float a01, float period)
            {
                float a = frac(a01) * period;
                float i = floor(a);
                float f = frac(a);
                f = f * f * (3.0 - 2.0 * f);
                float iNext = fmod(i + 1.0, period);
                return lerp(hash11(i), hash11(iNext), f);
            }

            fixed4 frag(v2f IN) : SV_Target
            {
                float t = _Time.y + _AnimTime;
                float2 uv = IN.uv;
                float2 p = float2((uv.x - 0.5) * 1.7778, uv.y - 0.5);
                float r = length(p);
                float angle01 = atan2(p.y, p.x) / 6.2831853 + 0.5;

                // Seamless periodic radial volumetric light rays matching frame_01.png
                float ray1 = angularNoise(angle01 + t * 0.015, 22.0);
                float ray2 = angularNoise(angle01 - t * 0.010, 44.0);
                float rays = (ray1 * 0.65 + ray2 * 0.35);
                float radialMask = smoothstep(0.62, 0.02, r) * (1.0 - smoothstep(0.0, 0.04, r) * 0.3);
                float innerGlow = exp(-r * 9.5);

                float3 col = float3(0.0, 0.0, 0.0);
                float3 rayColor = float3(0.32, 0.24, 0.26);
                float3 coreHalo = float3(0.38, 0.62, 0.72);
                col += rayColor * rays * radialMask * _RayIntensity * 1.15;
                col += coreHalo * innerGlow * _RayIntensity * 0.75;

                float alpha = _OverlayAlpha;

                // Diagonal crystalline slash reveal matching frame_02.png
                if (_SlashProgress > 0.001)
                {
                    float diag = (uv.y - 0.5) - (uv.x - 0.5) * 0.42;
                    float cutHalfWidth = _SlashProgress * 0.95;
                    float distToEdge = abs(diag) - cutHalfWidth;

                    // Inside opened diagonal rift becomes transparent to reveal menu background
                    float riftMask = smoothstep(0.015, -0.015, diag + cutHalfWidth) * smoothstep(-0.015, 0.015, diag - cutHalfWidth);
                    // Wait: open band around diag == 0 when |diag| < cutHalfWidth
                    float openBand = 1.0 - smoothstep(cutHalfWidth - 0.025, cutHalfWidth + 0.015, abs(diag));
                    alpha *= (1.0 - openBand);

                    // Glowing cyan-white-crimson refraction seam along slash edges
                    float seam = exp(-abs(abs(diag) - cutHalfWidth) * 55.0) * (1.0 - smoothstep(0.75, 1.0, _SlashProgress));
                    float3 seamCol = lerp(float3(0.48, 0.90, 0.96), float3(0.88, 0.24, 0.30), step(0.0, -diag));
                    col += seamCol * seam * 2.2;
                    alpha = max(alpha, seam * 0.9 * _OverlayAlpha);
                }

                return fixed4(col, saturate(alpha)) * IN.color;
            }
            ENDCG
        }
    }
}
