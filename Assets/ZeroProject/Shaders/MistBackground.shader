Shader "ZeroProject/UI/MistBackground"
{
    Properties
    {
        [PerRendererData] _MainTex ("Sprite Texture", 2D) = "white" {}
        _Color ("Tint", Color) = (1,1,1,1)
        _Parallax ("Parallax", Vector) = (0,0,0,0)
        _PurgeTint ("Purge Tint", Range(0, 1)) = 0
        _AnimTime ("Anim Time", Float) = 0

        _StencilComp ("Stencil Comparison", Float) = 8
        _Stencil ("Stencil ID", Float) = 0
        _StencilOp ("Stencil Operation", Float) = 0
        _StencilWriteMask ("Stencil Write Mask", Float) = 255
        _StencilReadMask ("Stencil Read Mask", Float) = 255
        _ColorMask ("Color Mask", Float) = 15
    }

    SubShader
    {
        Tags
        {
            "Queue"="Background"
            "IgnoreProjector"="True"
            "RenderType"="Transparent"
            "PreviewType"="Plane"
            "CanUseSpriteAtlas"="True"
        }

        Stencil
        {
            Ref [_Stencil]
            Comp [_StencilComp]
            Pass [_StencilOp]
            ReadMask [_StencilReadMask]
            WriteMask [_StencilWriteMask]
        }

        Cull Off
        Lighting Off
        ZWrite Off
        ZTest [unity_GUIZTestMode]
        Blend SrcAlpha OneMinusSrcAlpha
        ColorMask [_ColorMask]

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
            float4 _Parallax;
            float _PurgeTint;
            float _AnimTime;

            v2f vert(appdata_t IN)
            {
                v2f OUT;
                OUT.vertex = UnityObjectToClipPos(IN.vertex);
                OUT.uv = IN.texcoord;
                OUT.color = IN.color * _Color;
                return OUT;
            }

            float hash21(float2 p)
            {
                p = frac(p * float2(123.34, 456.21));
                p += dot(p, p + 45.32);
                return frac(p.x * p.y);
            }

            float noise(float2 p)
            {
                float2 i = floor(p);
                float2 f = frac(p);
                f = f * f * (3.0 - 2.0 * f);
                float a = hash21(i);
                float b = hash21(i + float2(1.0, 0.0));
                float c = hash21(i + float2(0.0, 1.0));
                float d = hash21(i + float2(1.0, 1.0));
                return lerp(lerp(a, b, f.x), lerp(c, d, f.x), f.y);
            }

            float fbm(float2 p)
            {
                float v = 0.0;
                float a = 0.5;
                float2x2 rot = float2x2(0.80, 0.60, -0.60, 0.80);
                for (int i = 0; i < 5; i++)
                {
                    v += a * noise(p);
                    p = mul(rot, p) * 2.04 + float2(1.7, 9.2);
                    a *= 0.5;
                }
                return v;
            }

            fixed4 frag(v2f IN) : SV_Target
            {
                float t = _Time.y + _AnimTime;
                float2 uv = IN.uv;
                float2 aspectUv = float2((uv.x - 0.5) * 1.7778, uv.y - 0.5);
                float2 p = aspectUv * 2.1 + _Parallax.xy * 0.15;

                float2 q = float2(
                    fbm(p + float2(0.0, 0.0) + t * float2(0.018, 0.008)),
                    fbm(p + float2(5.2, 1.3) + t * float2(-0.014, 0.012))
                );
                float f = fbm(p + 2.4 * q + t * float2(0.012, -0.006));

                // Cool silver-blue mist palette matching reference frames
                float3 colDeep = float3(0.57, 0.63, 0.69);
                float3 colMid  = float3(0.71, 0.76, 0.81);
                float3 colHigh = float3(0.84, 0.88, 0.91);

                float3 col = lerp(colDeep, colMid, smoothstep(0.22, 0.62, f));
                col = lerp(col, colHigh, smoothstep(0.55, 0.92, f));

                // Right-side sunlit atmospheric glow + subtle diagonal shaft
                float rightGlow = smoothstep(0.10, 0.95, uv.x) * (1.0 - abs(uv.y - 0.58) * 0.80);
                float diagShaft = exp(-pow((uv.y - 0.55) - (uv.x - 0.62) * 0.45, 2.0) * 10.0);
                col += float3(0.06, 0.07, 0.08) * rightGlow;
                col += float3(0.04, 0.05, 0.06) * diagShaft * smoothstep(0.25, 0.85, uv.x);

                // Subtle floating light motes ("First Light Particles")
                float2 gridUv = aspectUv * 18.0 + float2(t * 0.09, -t * 0.12);
                float2 cell = floor(gridUv);
                float2 local = frac(gridUv) - 0.5;
                float rnd = hash21(cell);
                if (rnd > 0.82)
                {
                    float2 offset = float2(hash21(cell + 3.1) - 0.5, hash21(cell + 7.7) - 0.5) * 0.6;
                    float d = length(local - offset);
                    float mote = smoothstep(0.09, 0.0, d) * (0.45 + 0.55 * sin(t * 1.8 + rnd * 25.0));
                    col += float3(0.18, 0.20, 0.22) * mote;
                }

                // Soft edge vignette
                float distCenter = length(float2((uv.x - 0.5) * 1.15, uv.y - 0.5));
                float vig = smoothstep(0.35, 0.98, distCenter);
                col = lerp(col, col * float3(0.86, 0.89, 0.92), vig * 0.65);

                // Subtle warm crimson atmosphere shift during PURGE ARMED
                col = lerp(col, col * float3(1.03, 0.95, 0.95) + float3(0.04, 0.0, 0.0), _PurgeTint);

                return fixed4(col, 1.0) * IN.color;
            }
            ENDCG
        }
    }
}
