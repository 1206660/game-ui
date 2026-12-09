Shader "ZeroProject/CrystalFacet"
{
    Properties
    {
        _BaseColor ("Base Color", Color) = (0.72, 0.85, 0.92, 0.42)
        _RimColor ("Rim Color", Color) = (0.85, 0.96, 1.0, 1.0)
        _ShadowColor ("Shadow Facet Color", Color) = (0.28, 0.34, 0.40, 0.45)
        _EmissionStrength ("Emission Strength", Range(0, 3)) = 0.65
        _Opacity ("Opacity", Range(0, 1)) = 0.48
    }

    SubShader
    {
        Tags
        {
            "RenderType" = "Transparent"
            "RenderPipeline" = "UniversalPipeline"
            "Queue" = "Transparent"
        }

        Cull Off
        ZWrite Off
        Blend SrcAlpha OneMinusSrcAlpha

        Pass
        {
            Name "ForwardUnlit"
            Tags { "LightMode" = "UniversalForward" }

            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"

            struct Attributes
            {
                float4 positionOS : POSITION;
                float3 normalOS   : NORMAL;
            };

            struct Varyings
            {
                float4 positionHCS : SV_POSITION;
                float3 normalWS    : TEXCOORD0;
                float3 viewDirWS   : TEXCOORD1;
            };

            CBUFFER_START(UnityPerMaterial)
                half4 _BaseColor;
                half4 _RimColor;
                half4 _ShadowColor;
                half _EmissionStrength;
                half _Opacity;
            CBUFFER_END

            Varyings vert(Attributes IN)
            {
                Varyings OUT;
                VertexPositionInputs posInputs = GetVertexPositionInputs(IN.positionOS.xyz);
                OUT.positionHCS = posInputs.positionCS;
                OUT.normalWS = TransformObjectToWorldNormal(IN.normalOS);
                OUT.viewDirWS = GetWorldSpaceViewDir(posInputs.positionWS);
                return OUT;
            }

            half4 frag(Varyings IN, half facing : VFACE) : SV_Target
            {
                half3 N = normalize(IN.normalWS) * (facing > 0 ? 1.0h : -1.0h);
                half3 V = normalize(IN.viewDirWS);
                half ndotv = saturate(abs(dot(N, V)));
                half fresnel = pow(1.0h - ndotv, 2.2h);

                half3 lightDir = normalize(half3(0.45h, 0.65h, -0.60h));
                half ndotl = dot(N, lightDir) * 0.5h + 0.5h;

                half3 H = normalize(lightDir + V);
                half spec = pow(saturate(dot(N, H)), 24.0h) * 0.75h;

                half3 facetCol = lerp(_ShadowColor.rgb, _BaseColor.rgb, ndotl);
                facetCol += _RimColor.rgb * fresnel * _EmissionStrength;
                facetCol += _RimColor.rgb * spec;

                half alpha = saturate(_Opacity * (0.45h + 0.55h * fresnel + 0.25h * spec));
                return half4(facetCol, alpha);
            }
            ENDHLSL
        }
    }
}
