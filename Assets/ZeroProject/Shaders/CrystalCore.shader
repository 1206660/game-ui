Shader "ZeroProject/CrystalCore"
{
    Properties
    {
        _CoreColor ("Core Color", Color) = (0.88, 0.22, 0.28, 1.0)
        _HotColor ("Hot Center Color", Color) = (1.0, 0.75, 0.75, 1.0)
        _PulseSpeed ("Pulse Speed", Range(0, 8)) = 2.0
        _Alpha ("Alpha", Range(0, 1)) = 0.95
    }

    SubShader
    {
        Tags
        {
            "RenderType" = "Transparent"
            "RenderPipeline" = "UniversalPipeline"
            "Queue" = "Transparent-10"
        }

        Cull Back
        ZWrite On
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
                half4 _CoreColor;
                half4 _HotColor;
                half _PulseSpeed;
                half _Alpha;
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

            half4 frag(Varyings IN) : SV_Target
            {
                half3 N = normalize(IN.normalWS);
                half3 V = normalize(IN.viewDirWS);
                half ndotv = saturate(abs(dot(N, V)));
                half pulse = 0.88h + 0.12h * sin(_Time.y * _PulseSpeed);
                half3 lightDir = normalize(half3(-0.3h, 0.6h, -0.7h));
                half shade = dot(N, lightDir) * 0.35h + 0.65h;

                half3 col = lerp(_CoreColor.rgb * shade, _HotColor.rgb, pow(ndotv, 1.6h) * 0.72h) * pulse;
                return half4(col, _Alpha);
            }
            ENDHLSL
        }
    }
}
