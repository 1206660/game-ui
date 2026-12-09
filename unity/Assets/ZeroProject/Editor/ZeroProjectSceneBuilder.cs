using System.Collections.Generic;
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.InputSystem.UI;
using UnityEngine.Rendering.Universal;
using UnityEngine.UI;
using ZeroProject.Audio;
using ZeroProject.Data;
using ZeroProject.Screens;
using ZeroProject.UI;
using ZeroProject.Visuals;

namespace ZeroProject.Editor
{
    public static class ZeroProjectSceneBuilder
    {
        private const string RootDir = "Assets/ZeroProject";
        private const string ScenePath = RootDir + "/Scenes/MainMenu.unity";
        private const string CaptureOutDir = "/Users/pc/.gemini/antigravity/brain/678eadf1-35dd-4d41-83c9-6b0aa97f6535/scratch/unity_captures";

        private static Font _fontSerif;
        private static Font _fontSerifBold;
        private static Font _fontCjkMedium;

        private static readonly Color ColTextDark = new Color(0.14f, 0.16f, 0.20f, 1f);
        private static readonly Color ColTextMuted = new Color(0.32f, 0.36f, 0.42f, 1f);
        private static readonly Color ColCrimson = new Color(0.79f, 0.16f, 0.21f, 1f);
        private static readonly Color ColCharcoal = new Color(0.14f, 0.17f, 0.21f, 0.96f);
        private static readonly Color ColHairline = new Color(0.45f, 0.50f, 0.56f, 0.48f);

        [MenuItem("ZeroProject/Build Main Menu Scene")]
        public static void BuildSceneMenu()
        {
            BuildSceneInternal();
            Debug.Log("[ZeroProject] Built scene: " + ScenePath);
        }

        [MenuItem("ZeroProject/Build & Capture All Reference Screenshots")]
        public static void BuildAndCaptureAll()
        {
            var app = BuildSceneInternal();
            CaptureAllStates(app);
        }

        private static ZeroProjectMenuApp BuildSceneInternal()
        {
            EnsureDirectories();
            LoadFonts();

            // Create/refresh scene
            var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);

            // Materials & Meshes
            Material mistMat = CreateOrUpdateMaterial("MistBackground.mat", "ZeroProject/UI/MistBackground");
            Material introMat = CreateOrUpdateMaterial("IntroOverlay.mat", "ZeroProject/UI/IntroOverlay");
            Material facetMat = CreateOrUpdateMaterial("CrystalFacet.mat", "ZeroProject/CrystalFacet");
            Material coreMat = CreateOrUpdateMaterial("CrystalCore.mat", "ZeroProject/CrystalCore");
            Material wireMat = CreateOrUpdateMaterial("CrystalWireframe.mat", "ZeroProject/CrystalWireframe");
            Material ringMat = CreateOrUpdateMaterial("CrystalRing.mat", "ZeroProject/CrystalWireframe");

            Mesh octaMesh = SaveMeshAsset(CrystalMeshBuilder.CreateOctahedronMesh(0.55f, 0.96f), "OctahedronFaceted.asset");
            Mesh wireMesh = SaveMeshAsset(CrystalMeshBuilder.CreateOctahedronWireframeMesh(0.565f, 0.985f, 0.016f), "OctahedronWireframe.asset");
            Mesh coreMesh = SaveMeshAsset(CrystalMeshBuilder.CreateOctahedronMesh(0.30f, 0.58f), "OctahedronCore.asset");
            Mesh ringMesh = SaveMeshAsset(CrystalMeshBuilder.CreateOrbitalRingMesh(1.18f, 0.014f, 64), "OrbitalRing.asset");
            Mesh satMesh = SaveMeshAsset(CrystalMeshBuilder.CreateOctahedronMesh(0.065f, 0.11f), "SatelliteDiamond.asset");

            RenderTexture cursorRT = CreateOrUpdateRT("CursorCrystalRT.renderTexture", 512, 512);
            RenderTexture previewRT = CreateOrUpdateRT("PreviewCrystalRT.renderTexture", 640, 512);

            // Main Camera
            GameObject camGo = new GameObject("MainCamera");
            Camera mainCam = camGo.AddComponent<Camera>();
            mainCam.orthographic = true;
            mainCam.orthographicSize = 5f;
            mainCam.nearClipPlane = 0.1f;
            mainCam.farClipPlane = 40f;
            mainCam.clearFlags = CameraClearFlags.SolidColor;
            mainCam.backgroundColor = Color.black;
            camGo.transform.position = new Vector3(0f, 0f, -10f);
            camGo.tag = "MainCamera";
            var mainUrp = camGo.AddComponent<UniversalAdditionalCameraData>();
            mainUrp.renderPostProcessing = false;

            // Crystal Studio Rigs (isolated far below main camera frustum)
            CrystalRigController cursorRig = CreateCrystalStudio(
                "CursorCrystalStudio", new Vector3(0f, -100f, 0f), cursorRT,
                octaMesh, wireMesh, coreMesh, null, null,
                facetMat, wireMat, coreMat, ringMat, 2.4f, out Camera cursorCam
            );
            CrystalRigController previewRig = CreateCrystalStudio(
                "PreviewCrystalStudio", new Vector3(0f, -200f, 0f), previewRT,
                octaMesh, wireMesh, coreMesh, ringMesh, satMesh,
                facetMat, wireMat, coreMat, ringMat, 2.6f, out Camera previewCam
            );

            // EventSystem
            GameObject esGo = new GameObject("EventSystem");
            esGo.AddComponent<EventSystem>();
            esGo.AddComponent<InputSystemUIInputModule>();

            // Audio Manager
            GameObject audioGo = new GameObject("MenuAudioManager");
            var audioMgr = audioGo.AddComponent<MenuAudioManager>();
            audioMgr.bgmSource = CreateAudioSource(audioGo, "BGM_Source", true);
            audioMgr.sfxSource = CreateAudioSource(audioGo, "SFX_Source", false);
            audioMgr.uiSource = CreateAudioSource(audioGo, "UI_Source", false);
            audioMgr.bgmFirstLight = LoadAudio("FirstLightParticles.wav");
            audioMgr.sfxHover = LoadAudio("sfx_hover.wav");
            audioMgr.sfxConfirm = LoadAudio("sfx_confirm.wav");
            audioMgr.sfxCancel = LoadAudio("sfx_cancel.wav");
            audioMgr.sfxTab = LoadAudio("sfx_tab.wav");
            audioMgr.sfxSlider = LoadAudio("sfx_slider.wav");
            audioMgr.sfxPurge = LoadAudio("sfx_purge.wav");
            audioMgr.sfxIntro = LoadAudio("sfx_intro.wav");

            // Main Canvas
            GameObject canvasGo = new GameObject("MainCanvas");
            Canvas canvas = canvasGo.AddComponent<Canvas>();
            canvas.renderMode = RenderMode.ScreenSpaceCamera;
            canvas.worldCamera = mainCam;
            canvas.planeDistance = 10f;

            CanvasScaler scaler = canvasGo.AddComponent<CanvasScaler>();
            scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
            scaler.referenceResolution = new Vector2(1920f, 1080f);
            scaler.screenMatchMode = CanvasScaler.ScreenMatchMode.MatchWidthOrHeight;
            scaler.matchWidthOrHeight = 0.5f;
            canvasGo.AddComponent<GraphicRaycaster>();

            // App Root
            ZeroProjectMenuApp app = canvasGo.AddComponent<ZeroProjectMenuApp>();
            app.audioManager = audioMgr;
            app.cursorCrystalRig = cursorRig;

            // 1. Mist Background
            RawImage mistBg = CreateFullScreenRawImage("MistBackground", canvasGo.transform, mistMat);
            app.mistBackgroundImage = mistBg;
            app.mistBackgroundMaterial = mistMat;

            // 2. Screens
            app.mainMenuScreen = BuildMainMenuScreen(canvasGo.transform);
            app.loadMemoryScreen = BuildLoadMemoryScreen(canvasGo.transform, previewRT, previewRig);
            app.optionsScreen = BuildOptionsScreen(canvasGo.transform);

            // 3. Bottom HUD Bar
            app.bottomHudBar = BuildBottomHudBar(canvasGo.transform, audioMgr.bgmSource);

            // 4. Intro Overlay (above screens, below crystal cursor during intro!)
            RawImage introOverlay = CreateFullScreenRawImage("IntroOverlay", canvasGo.transform, introMat);
            IntroSequenceController introCtrl = introOverlay.gameObject.AddComponent<IntroSequenceController>();
            introCtrl.introOverlayImage = introOverlay;
            introCtrl.introOverlayMaterial = introMat;
            introCtrl.crystalRig = cursorRig;
            introCtrl.mainMenuContentGroup = app.mainMenuScreen.contentGroup;
            introCtrl.audioManager = audioMgr;
            app.introController = introCtrl;

            // 5. Left Rail Crystal Cursor (on top of IntroOverlay so it glows in center during intro!)
            BuildLeftRailCrystalCursor(canvasGo.transform, cursorRT, app, introCtrl);

            // 6. Status Modal
            BuildStatusModal(canvasGo.transform, app);

            // Wire camera refs for deterministic capture
            var camHolder = canvasGo.AddComponent<StudioCameraRefs>();
            camHolder.mainCam = mainCam;
            camHolder.cursorCam = cursorCam;
            camHolder.previewCam = previewCam;

            EditorSceneManager.SaveScene(scene, ScenePath);
            EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(ScenePath, true) };
            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();
            return app;
        }

        private static void CaptureAllStates(ZeroProjectMenuApp app)
        {
            Directory.CreateDirectory(CaptureOutDir);
            var refs = app.GetComponent<StudioCameraRefs>();

            CaptureState(app, refs, "01_intro.png", true, MenuScreenId.MainMenu);
            CaptureState(app, refs, "02_main_menu_continue.png", false, MenuScreenId.MainMenu, mainIndex: 4);
            CaptureState(app, refs, "03_main_menu_settings.png", false, MenuScreenId.MainMenu, mainIndex: 2);
            CaptureState(app, refs, "04_load_memory_slot1.png", false, MenuScreenId.LoadMemory, loadSlot: 0);
            CaptureState(app, refs, "05_load_memory_empty.png", false, MenuScreenId.LoadMemory, loadSlot: 2);
            CaptureState(app, refs, "06_load_memory_purge.png", false, MenuScreenId.LoadMemory, loadSlot: 0, loadActionFocus: true, loadActionIdx: 1);
            CaptureState(app, refs, "07_options_general.png", false, MenuScreenId.Options, optionsTab: 0, optionsRow: 0);
            CaptureState(app, refs, "08_options_keybindings.png", false, MenuScreenId.Options, optionsTab: 1, optionsRow: 0);

            // Restore clean default state in scene before re-saving
            app.ConfigureForCapture(false, MenuScreenId.MainMenu, mainIndex: 4);
            EditorSceneManager.SaveScene(EditorSceneManager.GetActiveScene(), ScenePath);
            Debug.Log("[ZeroProject] Captured 8 verification screenshots to " + CaptureOutDir);
        }

        private static void CaptureState(
            ZeroProjectMenuApp app,
            StudioCameraRefs refs,
            string filename,
            bool showIntro,
            MenuScreenId screen,
            int mainIndex = 4,
            int loadSlot = 0,
            bool loadActionFocus = false,
            int loadActionIdx = 0,
            int optionsTab = 0,
            int optionsRow = 0)
        {
            app.ConfigureForCapture(showIntro, screen, mainIndex, loadSlot, loadActionFocus, loadActionIdx, optionsTab, optionsRow);
            Canvas.ForceUpdateCanvases();

            if (refs.cursorCam != null) refs.cursorCam.Render();
            if (refs.previewCam != null) refs.previewCam.Render();

            RenderTexture rt = new RenderTexture(1920, 1080, 24, RenderTextureFormat.ARGB32)
            {
                antiAliasing = 4
            };
            rt.Create();
            RenderTexture prevTarget = refs.mainCam.targetTexture;
            RenderTexture prevActive = RenderTexture.active;

            refs.mainCam.targetTexture = rt;
            refs.mainCam.Render();

            RenderTexture.active = rt;
            Texture2D tex = new Texture2D(1920, 1080, TextureFormat.RGBA32, false);
            tex.ReadPixels(new Rect(0, 0, 1920, 1080), 0, 0);
            tex.Apply();

            byte[] png = tex.EncodeToPNG();
            File.WriteAllBytes(Path.Combine(CaptureOutDir, filename), png);

            refs.mainCam.targetTexture = prevTarget;
            RenderTexture.active = prevActive;
            Object.DestroyImmediate(tex);
            rt.Release();
            Object.DestroyImmediate(rt);
        }

        // ==================== SCREEN BUILDERS ====================

        private static MainMenuScreen BuildMainMenuScreen(Transform parent)
        {
            GameObject root = CreateUiObj("MainMenuScreen", parent, Vector2.zero, new Vector2(1920, 1080));
            CanvasGroup cg = root.AddComponent<CanvasGroup>();
            MainMenuScreen screen = root.AddComponent<MainMenuScreen>();
            screen.contentGroup = cg;

            // Top-left version bar flush left
            GameObject verBar = CreateUiObj("VersionBar", root.transform, new Vector2(-665, 456), new Vector2(590, 42));
            Image verBg = verBar.AddComponent<Image>();
            verBg.color = new Color(0.15f, 0.18f, 0.22f, 0.96f);
            screen.versionText = CreateText("VersionText", verBar.transform, new Vector2(52, 0), new Vector2(360, 36),
                "v0.1.1-dev1", _fontSerif, 22, TextAnchor.MiddleLeft, Color.white);
            RectTransform vRect = screen.versionText.rectTransform;
            vRect.anchorMin = vRect.anchorMax = new Vector2(0, 0.5f);
            vRect.pivot = new Vector2(0, 0.5f);
            vRect.anchoredPosition = new Vector2(46, 0);

            VectorIconGraphic sq = CreateIcon("VerSquare", verBar.transform, new Vector2(272, 0), new Vector2(14, 14),
                VectorIconGraphic.IconType.SquareHollow, ColCrimson);
            sq.strokeWidth = 2f;

            // Title ZERO / PROJECT
            screen.titleZeroText = CreateText("TitleZero", root.transform, new Vector2(-600, 344), new Vector2(580, 120),
                "ZERO", _fontSerifBold, 106, TextAnchor.MiddleLeft, new Color(0.11f, 0.14f, 0.17f, 1f));
            Shadow zeroShadow = screen.titleZeroText.gameObject.AddComponent<Shadow>();
            zeroShadow.effectColor = new Color(1f, 1f, 1f, 0.7f);
            zeroShadow.effectDistance = new Vector2(2f, -2f);

            screen.titleProjectText = CreateText("TitleProject", root.transform, new Vector2(-600, 254), new Vector2(580, 90),
                "PROJECT", _fontSerif, 74, TextAnchor.MiddleLeft, ColCrimson);
            Shadow projShadow = screen.titleProjectText.gameObject.AddComponent<Shadow>();
            projShadow.effectColor = new Color(1f, 1f, 1f, 0.6f);
            projShadow.effectDistance = new Vector2(1.5f, -1.5f);

            // Divider under PROJECT
            Image divRed = CreateImage("DividerCrimson", root.transform, new Vector2(-815, 206), new Vector2(290, 5), ColCrimson);
            Image divGrey = CreateImage("DividerGrey", root.transform, new Vector2(-360, 206), new Vector2(620, 2), ColHairline);
            CreateIcon("DividerDiamond", root.transform, new Vector2(-345, 206), new Vector2(12, 12), VectorIconGraphic.IconType.DiamondFilled, ColCrimson);

            // Left vertical hairline rail
            VectorIconGraphic rail = CreateIcon("MainRail", root.transform, new Vector2(-872, -32), new Vector2(16, 440),
                VectorIconGraphic.IconType.VerticalRailWithTicks, new Color(0.32f, 0.36f, 0.42f, 0.45f));
            rail.tickCount = 5;

            // 5 slanted menu buttons
            float[] yPositions = { 142f, 52f, -38f, -128f, -252f };
            for (int i = 0; i < 5; i++)
            {
                bool isCont = (i == 4);
                float w = isCont ? 760f : 730f;
                float h = isCont ? 102f : 68f;
                float cx = isCont ? -396f : -410f;

                GameObject btnGo = CreateUiObj($"MenuBtn_{i}", root.transform, new Vector2(cx, yPositions[i]), new Vector2(w, h));
                SlantedPanel panel = btnGo.AddComponent<SlantedPanel>();
                panel.slantPixels = isCont ? 22f : 16f;

                VectorIconGraphic icon = CreateIcon("Icon", btnGo.transform, new Vector2(-w * 0.5f + 44f, isCont ? 6f : 0f),
                    isCont ? new Vector2(16, 16) : new Vector2(12, 12),
                    isCont ? VectorIconGraphic.IconType.DiamondFilled : VectorIconGraphic.IconType.TriangleRight,
                    Color.white);

                Text primary;
                Text secondary;
                if (isCont)
                {
                    primary = CreateText("Primary", btnGo.transform, new Vector2(22f, 16f), new Vector2(w - 120f, 54f),
                        "CONTINUE", _fontSerif, 42, TextAnchor.MiddleLeft, Color.white);
                    secondary = CreateText("Secondary", btnGo.transform, new Vector2(24f, -24f), new Vector2(w - 120f, 34f),
                        "继续游戏", _fontCjkMedium, 24, TextAnchor.MiddleLeft, Color.white);
                }
                else
                {
                    primary = CreateText("Primary", btnGo.transform, new Vector2(-150f, 0f), new Vector2(260f, 48f),
                        "ITEM", _fontSerif, 28, TextAnchor.MiddleLeft, ColTextDark);
                    secondary = CreateText("Secondary", btnGo.transform, new Vector2(120f, 0f), new Vector2(280f, 44f),
                        "项目", _fontCjkMedium, 24, TextAnchor.MiddleLeft, ColTextMuted);
                }

                screen.items.Add(new MainMenuScreen.MenuButtonItem
                {
                    index = i,
                    rect = btnGo.GetComponent<RectTransform>(),
                    panel = panel,
                    leftIcon = icon,
                    primaryText = primary,
                    secondaryText = secondary,
                    isContinue = isCont
                });
            }

            // Right description banner + dashed ticks
            GameObject bannerGroup = CreateUiObj("DescriptionBannerGroup", root.transform, new Vector2(455f, -252f), new Vector2(860f, 70f));
            screen.bannerGroupRect = bannerGroup.GetComponent<RectTransform>();

            VectorIconGraphic dashed = CreateIcon("DashedTicks", bannerGroup.transform, new Vector2(-385f, 0f), new Vector2(54f, 10f),
                VectorIconGraphic.IconType.DashedLine, ColCrimson);
            dashed.strokeWidth = 2.4f;

            GameObject bPanelGo = CreateUiObj("BannerCard", bannerGroup.transform, new Vector2(42f, 0f), new Vector2(745f, 66f));
            SlantedPanel bPanel = bPanelGo.AddComponent<SlantedPanel>();
            bPanel.slantPixels = 16f;
            bPanel.useGradient = true;
            bPanel.fillColor = new Color(0.13f, 0.15f, 0.19f, 0.96f);
            bPanel.gradientRightColor = new Color(0.18f, 0.21f, 0.26f, 0.94f);
            bPanel.borderEnabled = true;
            bPanel.borderColor = new Color(0.80f, 0.20f, 0.25f, 0.95f);
            bPanel.borderWidth = 1.6f;
            bPanel.shadowEnabled = true;
            bPanel.shadowColor = new Color(0.76f, 0.18f, 0.24f, 0.85f);
            bPanel.shadowOffset = new Vector2(6f, -5f);
            screen.bannerPanel = bPanel;

            screen.bannerDiamondIcon = CreateIcon("BannerDiamond", bPanelGo.transform, new Vector2(-334f, 0f), new Vector2(12, 12),
                VectorIconGraphic.IconType.DiamondFilled, ColCrimson);
            screen.bannerText = CreateText("BannerText", bPanelGo.transform, new Vector2(18f, 0f), new Vector2(650f, 48f),
                "槽位 1 · 向日葵花田 · 2025-11-27 17:00", _fontCjkMedium, 24, TextAnchor.MiddleLeft, Color.white);

            return screen;
        }

        private static LoadMemoryScreen BuildLoadMemoryScreen(Transform parent, RenderTexture previewRT, CrystalRigController previewRig)
        {
            GameObject root = CreateUiObj("LoadMemoryScreen", parent, Vector2.zero, new Vector2(1920, 1080));
            LoadMemoryScreen screen = root.AddComponent<LoadMemoryScreen>();
            screen.previewCrystalRig = previewRig;

            // Header bar
            CreateTopHeaderBar(root.transform, "LOAD MEMORY", "读取存档", out screen.headerPrimaryText, out screen.headerSecondaryText);

            // Left rail
            VectorIconGraphic rail = CreateIcon("LoadRail", root.transform, new Vector2(-860f, 200f), new Vector2(16f, 220f),
                VectorIconGraphic.IconType.VerticalRailWithTicks, new Color(0.32f, 0.36f, 0.42f, 0.45f));
            rail.tickCount = 3;

            float[] slotYs = { 286f, 198f, 110f };
            for (int i = 0; i < 3; i++)
            {
                GameObject sGo = CreateUiObj($"SlotBtn_{i}", root.transform, new Vector2(-438f, slotYs[i]), new Vector2(620f, 66f));
                SlantedPanel panel = sGo.AddComponent<SlantedPanel>();
                panel.slantPixels = 16f;

                VectorIconGraphic arrow = CreateIcon("Arrow", sGo.transform, new Vector2(-276f, 0f), new Vector2(12, 12),
                    VectorIconGraphic.IconType.TriangleRight, ColCrimson);
                Text codeTxt = CreateText("Code", sGo.transform, new Vector2(-170f, 0f), new Vector2(170f, 46f),
                    $"SLOT {i + 1:D2}", _fontSerif, 27, TextAnchor.MiddleLeft, ColTextDark);
                Text locTxt = CreateText("Location", sGo.transform, new Vector2(65f, 0f), new Vector2(310f, 46f),
                    "向日葵花田", _fontCjkMedium, 25, TextAnchor.MiddleLeft, ColTextMuted);

                screen.slotButtons.Add(new LoadMemoryScreen.SlotButtonItem
                {
                    rect = sGo.GetComponent<RectTransform>(),
                    panel = panel,
                    arrowIcon = arrow,
                    slotCodeText = codeTxt,
                    locationText = locTxt
                });
            }

            // Return button
            GameObject retGo = CreateUiObj("ReturnBtn", root.transform, new Vector2(-438f, -288f), new Vector2(620f, 66f));
            screen.returnRect = retGo.GetComponent<RectTransform>();
            screen.returnPanel = retGo.AddComponent<SlantedPanel>();
            screen.returnPanel.slantPixels = 16f;
            screen.returnPrimaryText = CreateText("Primary", retGo.transform, new Vector2(-150f, 0f), new Vector2(220f, 46f),
                "← RETURN", _fontSerif, 27, TextAnchor.MiddleLeft, ColTextDark);
            screen.returnSecondaryText = CreateText("Secondary", retGo.transform, new Vector2(85f, 0f), new Vector2(260f, 44f),
                "返回主菜单", _fontCjkMedium, 24, TextAnchor.MiddleLeft, ColTextMuted);

            // Right Detail Card
            GameObject card = CreateUiObj("DetailCard", root.transform, new Vector2(422f, 20f), new Vector2(910f, 700f));

            // Detail Header
            GameObject dHead = CreateUiObj("DetailHeader", card.transform, new Vector2(0f, 286f), new Vector2(910f, 68f));
            dHead.AddComponent<Image>().color = new Color(0.16f, 0.19f, 0.24f, 0.96f);
            CreateImage("LeftStripe", dHead.transform, new Vector2(-450f, 0f), new Vector2(10f, 68f), ColCrimson);
            screen.detailTitleText = CreateText("DetailTitle", dHead.transform, new Vector2(-130f, 0f), new Vector2(560f, 52f),
                "向日葵花田", _fontCjkMedium, 32, TextAnchor.MiddleLeft, Color.white);
            screen.detailBadgeText = CreateText("DetailBadge", dHead.transform, new Vector2(320f, 0f), new Vector2(200f, 44f),
                "最近游玩", _fontCjkMedium, 21, TextAnchor.MiddleRight, new Color(0.45f, 0.84f, 0.92f, 1f));

            // Telemetry Viewport
            GameObject vp = CreateUiObj("TelemetryViewport", card.transform, new Vector2(0f, 128f), new Vector2(910f, 226f));
            Image vpBg = vp.AddComponent<Image>();
            vpBg.color = new Color(0.40f, 0.44f, 0.48f, 0.92f);

            screen.viewportBorderPanel = CreateUiObj("ViewportBorder", vp.transform, Vector2.zero, new Vector2(910f, 226f)).AddComponent<SlantedPanel>();
            screen.viewportBorderPanel.slantPixels = 0f;
            screen.viewportBorderPanel.fillColor = Color.clear;
            screen.viewportBorderPanel.borderEnabled = true;
            screen.viewportBorderPanel.borderColor = new Color(0.42f, 0.46f, 0.50f, 0.85f);
            screen.viewportBorderPanel.borderWidth = 1.6f;

            // Left crystal RawImage
            GameObject cImgGo = CreateUiObj("PreviewCrystalRawImage", vp.transform, new Vector2(-210f, 0f), new Vector2(290f, 220f));
            RawImage cRaw = cImgGo.AddComponent<RawImage>();
            cRaw.texture = previewRT;

            // Vertical divider inside viewport
            CreateImage("ViewportDivider", vp.transform, new Vector2(12f, 0f), new Vector2(1.5f, 175f), new Color(0.85f, 0.88f, 0.92f, 0.32f));

            // Right status & waveform
            screen.statusLabelText = CreateText("StatusLabel", vp.transform, new Vector2(165f, 72f), new Vector2(260f, 36f),
                "SYNC 100%", _fontSerif, 21, TextAnchor.MiddleLeft, new Color(0.46f, 0.86f, 0.92f, 1f));

            GameObject waveGo = CreateUiObj("Waveform", vp.transform, new Vector2(232f, -16f), new Vector2(390f, 118f));
            screen.waveform = waveGo.AddComponent<WaveformGraphic>();

            // Occupied metadata rows
            GameObject occGroup = CreateUiObj("OccupiedRows", card.transform, new Vector2(0f, -92f), new Vector2(910f, 200f));
            screen.occupiedRowsGroup = occGroup;

            CreateMetaRow(occGroup.transform, "RowTime", 64f, new Color(0.92f, 0.94f, 0.96f, 0.88f), "保存时间", "2025-11-27 17:00",
                out screen.timeLabelText, out screen.timeValueText);
            CreateMetaRow(occGroup.transform, "RowHP", 0f, new Color(0.86f, 0.89f, 0.92f, 0.86f), "当前生命", "50 / 50",
                out screen.hpLabelText, out screen.hpValueText);
            CreateMetaRow(occGroup.transform, "RowCurrency", -64f, new Color(0.92f, 0.94f, 0.96f, 0.88f), "当前货币数量", "1280",
                out screen.currencyLabelText, out screen.currencyValueText);

            // Empty slot message box
            GameObject emptyBox = CreateUiObj("EmptyMessageBox", card.transform, new Vector2(0f, -46f), new Vector2(910f, 108f));
            emptyBox.AddComponent<Image>().color = new Color(0.90f, 0.92f, 0.94f, 0.82f);
            screen.emptyMessagePanel = emptyBox;
            screen.emptyMessageText = CreateText("EmptyMsg", emptyBox.transform, new Vector2(20f, 0f), new Vector2(820f, 60f),
                "此槽位无记忆记录，请切换其他槽位。", _fontCjkMedium, 23, TextAnchor.MiddleLeft, ColTextMuted);
            emptyBox.SetActive(false);

            // Bottom Action Row + Corner Brackets
            GameObject actRow = CreateUiObj("ActionsRow", card.transform, new Vector2(0f, -268f), new Vector2(910f, 104f));
            screen.actionsRowRect = actRow.GetComponent<RectTransform>();

            GameObject brGo = CreateUiObj("ActionBrackets", actRow.transform, Vector2.zero, new Vector2(928f, 108f));
            screen.actionCornerBrackets = brGo.AddComponent<CornerBracketsGraphic>();
            screen.actionCornerBrackets.color = ColCrimson;
            screen.actionCornerBrackets.armLength = 22f;
            screen.actionCornerBrackets.thickness = 3.2f;
            brGo.SetActive(false);

            BuildLoadActionBtn(actRow.transform, "LoadBtn", -222f, "LOAD", "读取记忆",
                out screen.loadActionPanel, out screen.loadActionIcon, out screen.loadActionPrimaryText, out screen.loadActionSecondaryText);
            BuildLoadActionBtn(actRow.transform, "DeleteBtn", 222f, "DELETE", "删除",
                out screen.deleteActionPanel, out screen.deleteActionIcon, out screen.deleteActionPrimaryText, out screen.deleteActionSecondaryText);

            return screen;
        }

        private static OptionsScreen BuildOptionsScreen(Transform parent)
        {
            GameObject root = CreateUiObj("OptionsScreen", parent, Vector2.zero, new Vector2(1920, 1080));
            OptionsScreen screen = root.AddComponent<OptionsScreen>();

            CreateTopHeaderBar(root.transform, "OPTIONS", "设置", out screen.headerPrimaryText, out screen.headerSecondaryText);

            // Top-right tab switcher
            CreateTabButton(root.transform, "TabGeneral", new Vector2(360f, 434f), "通用",
                out screen.tabGeneralBtn, out screen.tabGeneralText, out screen.tabGeneralUnderline);
            CreateTabButton(root.transform, "TabKeybindings", new Vector2(720f, 434f), "按键绑定",
                out screen.tabKeybindingsBtn, out screen.tabKeybindingsText, out screen.tabKeybindingsUnderline);

            // TAB 1: GENERAL
            GameObject genRoot = CreateUiObj("GeneralTab", root.transform, Vector2.zero, new Vector2(1920, 1080));
            screen.generalTabRoot = genRoot;

            VectorIconGraphic rail = CreateIcon("OptionsRail", genRoot.transform, new Vector2(-848f, 88f), new Vector2(16f, 520f),
                VectorIconGraphic.IconType.VerticalRailWithTicks, new Color(0.32f, 0.36f, 0.42f, 0.45f));
            rail.tickCount = 7;

            float[] volYs = { 320f, 246f, 172f, 98f };
            for (int i = 0; i < 4; i++)
            {
                GameObject rowGo = CreateUiObj($"VolRow_{i}", genRoot.transform, new Vector2(66f, volYs[i]), new Vector2(1480f, 58f));
                SlantedPanel panel = rowGo.AddComponent<SlantedPanel>();
                panel.slantPixels = 16f;

                Text label = CreateText("Label", rowGo.transform, new Vector2(-505f, 0f), new Vector2(340f, 44f),
                    "主音量", _fontCjkMedium, 24, TextAnchor.MiddleLeft, ColTextDark);

                Image[] segs = new Image[10];
                for (int b = 0; b < 10; b++)
                {
                    float bx = -205f + b * 70f;
                    segs[b] = CreateImage($"Seg_{b}", rowGo.transform, new Vector2(bx, 0f), new Vector2(62f, 18f), ColCrimson);
                }

                Text valTxt = CreateText("Val", rowGo.transform, new Vector2(590f, 0f), new Vector2(180f, 44f),
                    "10/10  100%", _fontCjkMedium, 22, TextAnchor.MiddleRight, ColTextDark);

                screen.volumeRows.Add(new OptionsScreen.VolumeRowUI
                {
                    rect = rowGo.GetComponent<RectTransform>(),
                    panel = panel,
                    labelText = label,
                    segments = segs,
                    valueText = valTxt
                });
            }

            float[] selYs = { -16f, -90f, -164f };
            for (int i = 0; i < 3; i++)
            {
                GameObject rowGo = CreateUiObj($"SelRow_{i}", genRoot.transform, new Vector2(66f, selYs[i]), new Vector2(1480f, 58f));
                SlantedPanel panel = rowGo.AddComponent<SlantedPanel>();
                panel.slantPixels = 16f;

                Text label = CreateText("Label", rowGo.transform, new Vector2(-505f, 0f), new Vector2(340f, 44f),
                    "语言", _fontCjkMedium, 24, TextAnchor.MiddleLeft, ColTextDark);

                GameObject langBox = null;
                Text langTxt = null;
                VectorIconGraphic centerIcon = null;

                if (i == 0)
                {
                    langBox = CreateUiObj("LangBadge", rowGo.transform, new Vector2(215f, 0f), new Vector2(74f, 34f));
                    Image lb = langBox.AddComponent<Image>();
                    lb.color = new Color(0.84f, 0.22f, 0.27f, 0.14f);
                    Outline ol = langBox.AddComponent<Outline>();
                    ol.effectColor = new Color(0.75f, 0.25f, 0.30f, 0.8f);
                    ol.effectDistance = new Vector2(1.2f, 1.2f);
                    langTxt = CreateText("Code", langBox.transform, Vector2.zero, new Vector2(68f, 30f),
                        "ZH", _fontSerif, 20, TextAnchor.MiddleCenter, ColTextDark);
                }
                else if (i == 1)
                {
                    centerIcon = CreateIcon("CamIcon", rowGo.transform, new Vector2(215f, 0f), new Vector2(54f, 34f),
                        VectorIconGraphic.IconType.ScreenDot, ColTextDark);
                    centerIcon.secondaryColor = ColCrimson;
                    centerIcon.strokeWidth = 2f;
                }
                else
                {
                    centerIcon = CreateIcon("OutlineIcon", rowGo.transform, new Vector2(215f, 0f), new Vector2(36f, 36f),
                        VectorIconGraphic.IconType.DiamondHollow, ColCrimson);
                    centerIcon.strokeWidth = 2.6f;
                }

                Button leftBtn = CreateArrowButton("LeftArrow", rowGo.transform, new Vector2(340f, 0f), "<");
                Text valTxt = CreateText("Value", rowGo.transform, new Vector2(505f, 0f), new Vector2(240f, 44f),
                    "简体中文", _fontCjkMedium, 24, TextAnchor.MiddleCenter, ColTextDark);
                Button rightBtn = CreateArrowButton("RightArrow", rowGo.transform, new Vector2(675f, 0f), ">");

                screen.selectorRows.Add(new OptionsScreen.SelectorRowUI
                {
                    rect = rowGo.GetComponent<RectTransform>(),
                    panel = panel,
                    labelText = label,
                    langBadgeBox = langBox,
                    langBadgeText = langTxt,
                    centerIcon = centerIcon,
                    leftArrowBtn = leftBtn,
                    rightArrowBtn = rightBtn,
                    valueText = valTxt
                });
            }

            CreateImage("GeneralBottomLine", genRoot.transform, new Vector2(15f, -226f), new Vector2(1580f, 1.5f), ColHairline);

            GameObject genRetGo = CreateUiObj("GeneralReturnBtn", genRoot.transform, new Vector2(-404f, -288f), new Vector2(720f, 64f));
            screen.generalReturnRect = genRetGo.GetComponent<RectTransform>();
            screen.generalReturnPanel = genRetGo.AddComponent<SlantedPanel>();
            screen.generalReturnPanel.slantPixels = 16f;
            screen.generalReturnPrimaryText = CreateText("Primary", genRetGo.transform, new Vector2(-175f, 0f), new Vector2(240f, 44f),
                "← RETURN", _fontSerif, 27, TextAnchor.MiddleLeft, ColTextDark);
            screen.generalReturnSecondaryText = CreateText("Secondary", genRetGo.transform, new Vector2(85f, 0f), new Vector2(280f, 44f),
                "返回主菜单", _fontCjkMedium, 24, TextAnchor.MiddleLeft, ColTextMuted);

            // TAB 2: KEYBINDINGS
            GameObject kbRoot = CreateUiObj("KeybindingsTab", root.transform, Vector2.zero, new Vector2(1920, 1080));
            screen.keybindingsTabRoot = kbRoot;

            // Table Header Bar
            GameObject th = CreateUiObj("TableHeader", kbRoot.transform, new Vector2(0f, 344f), new Vector2(1520f, 54f));
            th.AddComponent<Image>().color = new Color(0.16f, 0.19f, 0.24f, 0.96f);
            CreateImage("LeftStripe", th.transform, new Vector2(-755f, 0f), new Vector2(10f, 54f), ColCrimson);
            screen.colActionHeaderText = CreateText("ColAction", th.transform, new Vector2(-565f, 0f), new Vector2(300f, 42f),
                "动作", _fontCjkMedium, 22, TextAnchor.MiddleLeft, Color.white);
            screen.colKeyboardHeaderText = CreateText("ColKeyboard", th.transform, new Vector2(-120f, 0f), new Vector2(400f, 42f),
                "键盘（点击修改）", _fontCjkMedium, 22, TextAnchor.MiddleCenter, Color.white);
            screen.colGamepadHeaderText = CreateText("ColGamepad", th.transform, new Vector2(440f, 0f), new Vector2(480f, 42f),
                "手柄（点击修改）", _fontCjkMedium, 22, TextAnchor.MiddleCenter, Color.white);

            // ScrollRect + Content
            GameObject scrollGo = CreateUiObj("ScrollView", kbRoot.transform, new Vector2(0f, 36f), new Vector2(1540f, 536f));
            ScrollRect sr = scrollGo.AddComponent<ScrollRect>();
            sr.horizontal = false;
            sr.vertical = true;
            sr.movementType = ScrollRect.MovementType.Clamped;
            sr.scrollSensitivity = 36f;
            screen.keybindingsScrollRect = sr;

            GameObject viewport = CreateUiObj("Viewport", scrollGo.transform, Vector2.zero, new Vector2(1520f, 536f));
            viewport.AddComponent<RectMask2D>();
            viewport.AddComponent<Image>().color = new Color(0, 0, 0, 0.001f);
            sr.viewport = viewport.GetComponent<RectTransform>();

            GameObject content = CreateUiObj("Content", viewport.transform, new Vector2(0f, 0f), new Vector2(1520f, 11 * 66f));
            RectTransform cRect = content.GetComponent<RectTransform>();
            cRect.anchorMin = new Vector2(0.5f, 1f);
            cRect.anchorMax = new Vector2(0.5f, 1f);
            cRect.pivot = new Vector2(0.5f, 1f);
            cRect.anchoredPosition = Vector2.zero;
            sr.content = cRect;

            // Crimson vertical scrollbar on the right
            GameObject sbGo = CreateUiObj("Scrollbar", kbRoot.transform, new Vector2(786f, 36f), new Vector2(10f, 536f));
            sbGo.AddComponent<Image>().color = new Color(0.60f, 0.65f, 0.70f, 0.35f);
            Scrollbar sb = sbGo.AddComponent<Scrollbar>();
            sb.direction = Scrollbar.Direction.BottomToTop;
            GameObject sbHandle = CreateUiObj("Handle", sbGo.transform, Vector2.zero, Vector2.zero);
            sbHandle.AddComponent<Image>().color = new Color(0.76f, 0.30f, 0.35f, 0.85f);
            sb.handleRect = sbHandle.GetComponent<RectTransform>();
            sr.verticalScrollbar = sb;

            var defaultBindings = MenuStateStore.CreateDefaultBindings();
            for (int i = 0; i < defaultBindings.Count; i++)
            {
                float ry = -33f - i * 66f;
                GameObject rowGo = CreateUiObj($"BindingRow_{i}", content.transform, new Vector2(0f, ry), new Vector2(1520f, 56f));
                RectTransform rRect = rowGo.GetComponent<RectTransform>();
                rRect.anchorMin = rRect.anchorMax = new Vector2(0.5f, 1f);
                rRect.pivot = new Vector2(0.5f, 0.5f);
                rRect.anchoredPosition = new Vector2(0f, ry);

                Text actionLbl = CreateText("ActionLabel", rowGo.transform, new Vector2(-565f, 0f), new Vector2(320f, 44f),
                    defaultBindings[i].labelZh, _fontCjkMedium, 24, TextAnchor.MiddleLeft, ColTextDark);

                // Keyboard cell
                GameObject kbCell = CreateUiObj("KeyboardCell", rowGo.transform, new Vector2(-120f, 0f), new Vector2(420f, 48f));
                Image kbBg = kbCell.AddComponent<Image>();
                kbBg.color = new Color(0.38f, 0.41f, 0.46f, 0.90f);

                CornerBracketsGraphic kbBr = CreateUiObj("Brackets", kbCell.transform, Vector2.zero, new Vector2(436f, 56f))
                    .AddComponent<CornerBracketsGraphic>();
                kbBr.color = ColCrimson;
                kbBr.armLength = 14f;
                kbBr.thickness = 2.6f;
                kbBr.gameObject.SetActive(false);

                GameObject keyBadge = CreateUiObj("Keycap", kbCell.transform, Vector2.zero, new Vector2(64f, 30f));
                keyBadge.AddComponent<Image>().color = Color.white;
                Text keyTxt = CreateText("KeyText", keyBadge.transform, Vector2.zero, new Vector2(62f, 28f),
                    defaultBindings[i].keyLabel, _fontSerifBold, 16, TextAnchor.MiddleCenter, ColTextDark);

                // Gamepad cell
                GameObject gpCell = CreateUiObj("GamepadCell", rowGo.transform, new Vector2(440f, 0f), new Vector2(610f, 48f));
                Image gpBg = gpCell.AddComponent<Image>();
                gpBg.color = new Color(0.42f, 0.45f, 0.50f, 0.88f);

                VectorIconGraphic stick = CreateIcon("Stick", gpCell.transform, new Vector2(-28f, 0f), new Vector2(28f, 28f),
                    VectorIconGraphic.IconType.GamepadStick, Color.white);
                VectorIconGraphic dpad = CreateIcon("DPad", gpCell.transform, new Vector2(28f, 0f), new Vector2(26f, 26f),
                    VectorIconGraphic.IconType.GamepadDPad, Color.white);
                dpad.secondaryColor = ColCrimson;

                GameObject btnBadge = CreateUiObj("BtnBadge", gpCell.transform, Vector2.zero, new Vector2(34f, 34f));
                btnBadge.AddComponent<Image>().color = Color.white;
                Text btnTxt = CreateText("BtnTxt", btnBadge.transform, Vector2.zero, new Vector2(34f, 32f),
                    defaultBindings[i].gamepadStickOrButton, _fontSerifBold, 16, TextAnchor.MiddleCenter, ColTextDark);

                screen.bindingRows.Add(new OptionsScreen.KeyBindingRowUI
                {
                    rect = rRect,
                    actionLabelText = actionLbl,
                    keyboardBoxBg = kbBg,
                    keyboardBrackets = kbBr,
                    keycapBadge = keyBadge,
                    keycapText = keyTxt,
                    gamepadBoxBg = gpBg,
                    stickIcon = stick,
                    dpadIcon = dpad,
                    buttonCircleBadge = btnBadge,
                    buttonCircleText = btnTxt
                });
            }

            CreateImage("KbBottomLine", kbRoot.transform, new Vector2(0f, -252f), new Vector2(1520f, 1.5f), ColHairline);

            GameObject kbRetGo = CreateUiObj("KbReturnBtn", kbRoot.transform, new Vector2(-404f, -314f), new Vector2(720f, 64f));
            screen.kbReturnPanel = kbRetGo.AddComponent<SlantedPanel>();
            screen.kbReturnPanel.slantPixels = 16f;
            screen.kbReturnPrimaryText = CreateText("Primary", kbRetGo.transform, new Vector2(-175f, 0f), new Vector2(240f, 44f),
                "← RETURN", _fontSerif, 27, TextAnchor.MiddleLeft, ColTextDark);
            screen.kbReturnSecondaryText = CreateText("Secondary", kbRetGo.transform, new Vector2(85f, 0f), new Vector2(280f, 44f),
                "返回主菜单", _fontCjkMedium, 24, TextAnchor.MiddleLeft, ColTextMuted);

            GameObject kbResGo = CreateUiObj("KbResetBtn", kbRoot.transform, new Vector2(404f, -314f), new Vector2(720f, 64f));
            screen.kbResetPanel = kbResGo.AddComponent<SlantedPanel>();
            screen.kbResetPanel.slantPixels = 16f;
            screen.kbResetPrimaryText = CreateText("Primary", kbResGo.transform, new Vector2(-175f, 0f), new Vector2(240f, 44f),
                "◇ RESET", _fontSerif, 27, TextAnchor.MiddleLeft, ColTextDark);
            screen.kbResetSecondaryText = CreateText("Secondary", kbResGo.transform, new Vector2(95f, 0f), new Vector2(300f, 44f),
                "恢复默认按键", _fontCjkMedium, 24, TextAnchor.MiddleLeft, ColTextMuted);

            kbRoot.SetActive(false);
            return screen;
        }

        private static BottomHudBar BuildBottomHudBar(Transform parent, AudioSource bgmSource)
        {
            GameObject root = CreateUiObj("BottomHudBar", parent, new Vector2(0f, -468f), new Vector2(1920f, 110f));
            BottomHudBar hud = root.AddComponent<BottomHudBar>();

            CreateImage("BottomHairline", root.transform, new Vector2(0f, 34f), new Vector2(1780f, 1.2f), ColHairline);

            // Bottom-left track + spectrum
            CreateIcon("HudDiamondGrey", root.transform, new Vector2(-888f, -14f), new Vector2(10, 10),
                VectorIconGraphic.IconType.DiamondFilled, new Color(0.55f, 0.59f, 0.64f, 0.85f));
            CreateIcon("HudDiamondRed", root.transform, new Vector2(-862f, -14f), new Vector2(16, 16),
                VectorIconGraphic.IconType.DiamondFilled, ColCrimson);
            CreateIcon("HudNote", root.transform, new Vector2(-824f, -14f), new Vector2(16, 18),
                VectorIconGraphic.IconType.MusicNote, ColTextMuted);

            hud.trackTitleText = CreateText("TrackTitle", root.transform, new Vector2(-695f, -14f), new Vector2(230f, 32f),
                "First Light Particles", _fontSerif, 21, TextAnchor.MiddleLeft, ColTextMuted);

            GameObject specGo = CreateUiObj("Spectrum", root.transform, new Vector2(-470f, -14f), new Vector2(180f, 24f));
            SpectrumVisualizer spec = specGo.AddComponent<SpectrumVisualizer>();
            spec.bgmSource = bgmSource;
            spec.bars = new Image[17];
            for (int i = 0; i < 17; i++)
            {
                spec.bars[i] = CreateImage($"Bar_{i}", specGo.transform, new Vector2(-72f + i * 9f, 0f), new Vector2(5f, 10f), ColTextMuted);
            }
            hud.spectrumVisualizer = spec;

            // Bottom-right 4 hint slots (right-to-left placement)
            float[] hintXs = { 825f, 650f, 470f, 285f };
            for (int i = 0; i < 4; i++)
            {
                // Reverse order so index 0 is leftmost of active hints or let's place left-to-right dynamically?
                // Let's position slots 0..3 from right-aligned anchor or fixed clean slots:
                // Actually placing slot 0 at far right? No, in MainMenu we have 2 hints (Select, Confirm) on far right!
                // If we place them right-to-left: let's put a HorizontalLayoutGroup on BottomRightHints!
            }

            GameObject hintsContainer = CreateUiObj("BottomRightHints", root.transform, new Vector2(540f, -14f), new Vector2(720f, 40f));
            HorizontalLayoutGroup hlg = hintsContainer.AddComponent<HorizontalLayoutGroup>();
            hlg.childAlignment = TextAnchor.MiddleRight;
            hlg.spacing = 24f;
            hlg.childControlWidth = false;
            hlg.childControlHeight = false;

            for (int i = 0; i < 4; i++)
            {
                GameObject hGo = CreateUiObj($"HintSlot_{i}", hintsContainer.transform, Vector2.zero, new Vector2(160f, 34f));
                HorizontalLayoutGroup itemHlg = hGo.AddComponent<HorizontalLayoutGroup>();
                itemHlg.childAlignment = TextAnchor.MiddleRight;
                itemHlg.spacing = 6f;
                itemHlg.childControlWidth = false;
                itemHlg.childControlHeight = false;

                CreateKeycapBox("Keycap1", hGo.transform, out GameObject k1Box, out Text k1Txt, out VectorIconGraphic k1Icon);
                CreateKeycapBox("Keycap2", hGo.transform, out GameObject k2Box, out Text k2Txt, out VectorIconGraphic k2Icon);
                Text lbl = CreateText("ActionLabel", hGo.transform, Vector2.zero, new Vector2(88f, 30f),
                    "选择", _fontCjkMedium, 20, TextAnchor.MiddleLeft, ColTextDark);

                hud.hintSlots.Add(new BottomHudBar.HintSlot
                {
                    root = hGo,
                    keycap1Box = k1Box,
                    keycap1Text = k1Txt,
                    keycap1Icon = k1Icon,
                    keycap2Box = k2Box,
                    keycap2Text = k2Txt,
                    keycap2Icon = k2Icon,
                    actionLabel = lbl
                });
            }

            return hud;
        }

        private static void BuildLeftRailCrystalCursor(Transform parent, RenderTexture cursorRT, ZeroProjectMenuApp app, IntroSequenceController introCtrl)
        {
            GameObject cursorGroup = CreateUiObj("LeftRailCrystalCursor", parent, new Vector2(-815f, -252f), new Vector2(160f, 96f));
            app.cursorGroupRect = cursorGroup.GetComponent<RectTransform>();

            GameObject cImgGo = CreateUiObj("CrystalRawImage", cursorGroup.transform, new Vector2(-52f, 0f), new Vector2(92f, 92f));
            RawImage raw = cImgGo.AddComponent<RawImage>();
            raw.texture = cursorRT;
            raw.raycastTarget = false;
            introCtrl.crystalWidgetRect = cImgGo.GetComponent<RectTransform>();

            VectorIconGraphic arrow = CreateIcon("CursorArrow", cursorGroup.transform, new Vector2(14f, 0f), new Vector2(58f, 14f),
                VectorIconGraphic.IconType.PointerArrow, ColCrimson);
            arrow.strokeWidth = 2.4f;
            app.cursorArrowRect = arrow.rectTransform;
            introCtrl.cursorGroupRect = cursorGroup.GetComponent<RectTransform>();
            introCtrl.cursorArrowRect = arrow.rectTransform;
        }

        private static void BuildStatusModal(Transform parent, ZeroProjectMenuApp app)
        {
            GameObject overlay = CreateUiObj("StatusModalOverlay", parent, Vector2.zero, new Vector2(1920, 1080));
            overlay.AddComponent<Image>().color = new Color(0.05f, 0.07f, 0.10f, 0.65f);
            app.modalOverlayRoot = overlay;

            GameObject card = CreateUiObj("ModalCard", overlay.transform, Vector2.zero, new Vector2(680f, 260f));
            SlantedPanel panel = card.AddComponent<SlantedPanel>();
            panel.slantPixels = 16f;
            panel.useGradient = true;
            panel.fillColor = new Color(0.13f, 0.16f, 0.20f, 0.98f);
            panel.gradientRightColor = new Color(0.18f, 0.22f, 0.27f, 0.98f);
            panel.borderColor = ColCrimson;
            panel.borderWidth = 2f;
            panel.shadowEnabled = true;
            panel.shadowColor = new Color(0.76f, 0.18f, 0.24f, 0.8f);

            app.modalTitleText = CreateText("ModalTitle", card.transform, new Vector2(0f, 68f), new Vector2(580f, 48f),
                "CONTINUE", _fontSerif, 34, TextAnchor.MiddleCenter, Color.white);
            app.modalBodyText = CreateText("ModalBody", card.transform, new Vector2(0f, 6f), new Vector2(580f, 70f),
                "Loading...", _fontCjkMedium, 23, TextAnchor.MiddleCenter, new Color(0.88f, 0.91f, 0.95f, 1f));

            GameObject okGo = CreateUiObj("OkBtn", card.transform, new Vector2(0f, -72f), new Vector2(240f, 48f));
            SlantedPanel okPanel = okGo.AddComponent<SlantedPanel>();
            okPanel.slantPixels = 12f;
            okPanel.fillColor = ColCrimson;
            okPanel.borderColor = Color.white;
            app.modalCloseButton = okGo.AddComponent<Button>();
            app.modalCloseLabel = CreateText("OkLabel", okGo.transform, Vector2.zero, new Vector2(220f, 40f),
                "确定  [ESC]", _fontCjkMedium, 20, TextAnchor.MiddleCenter, Color.white);

            overlay.SetActive(false);
        }

        // ==================== STUDIO & HELPERS ====================

        private static CrystalRigController CreateCrystalStudio(
            string name,
            Vector3 worldOrigin,
            RenderTexture rt,
            Mesh octaMesh,
            Mesh wireMesh,
            Mesh coreMesh,
            Mesh ringMesh,
            Mesh satMesh,
            Material facetMat,
            Material wireMat,
            Material coreMat,
            Material ringMat,
            float camDist,
            out Camera studioCam)
        {
            GameObject studio = new GameObject(name);
            studio.transform.position = worldOrigin;

            GameObject camGo = new GameObject("Camera");
            camGo.transform.SetParent(studio.transform, false);
            camGo.transform.localPosition = new Vector3(0f, 0f, -camDist);
            studioCam = camGo.AddComponent<Camera>();
            studioCam.orthographic = false;
            studioCam.fieldOfView = 42f;
            studioCam.nearClipPlane = 0.1f;
            studioCam.farClipPlane = 12f;
            studioCam.clearFlags = CameraClearFlags.SolidColor;
            studioCam.backgroundColor = new Color(0f, 0f, 0f, 0f);
            studioCam.targetTexture = rt;
            var urpData = camGo.AddComponent<UniversalAdditionalCameraData>();
            urpData.renderPostProcessing = false;

            GameObject rigGo = new GameObject("CrystalRig");
            rigGo.transform.SetParent(studio.transform, false);
            CrystalRigController rig = rigGo.AddComponent<CrystalRigController>();

            GameObject spin = new GameObject("SpinPivot");
            spin.transform.SetParent(rigGo.transform, false);
            rig.crystalSpinTransform = spin.transform;

            rig.outerGlassRenderer = CreateMeshChild("OuterGlass", spin.transform, octaMesh, facetMat);
            rig.wireframeRenderer = CreateMeshChild("Wireframe", spin.transform, wireMesh, wireMat);
            rig.innerCoreRenderer = CreateMeshChild("InnerCore", spin.transform, coreMesh, coreMat);

            if (ringMesh != null)
            {
                GameObject orb = new GameObject("OrbitalPivot");
                orb.transform.SetParent(rigGo.transform, false);
                rig.orbitalPivotTransform = orb.transform;
                rig.orbitalRingRenderer = CreateMeshChild("OrbitalRing", orb.transform, ringMesh, ringMat);

                if (satMesh != null)
                {
                    var sat1 = CreateMeshChild("Sat1", orb.transform, satMesh, wireMat);
                    sat1.transform.localPosition = new Vector3(1.18f, 0f, 0f);
                    var sat2 = CreateMeshChild("Sat2", orb.transform, satMesh, wireMat);
                    sat2.transform.localPosition = new Vector3(-1.18f, 0f, 0f);
                    rig.satelliteRenderers = new[] { sat1, sat2 };
                }
            }

            rig.ApplyStateImmediate(CrystalRigController.CrystalVisualState.Normal, 26f);
            return rig;
        }

        private static Renderer CreateMeshChild(string name, Transform parent, Mesh mesh, Material mat)
        {
            GameObject go = new GameObject(name);
            go.transform.SetParent(parent, false);
            go.AddComponent<MeshFilter>().sharedMesh = mesh;
            MeshRenderer mr = go.AddComponent<MeshRenderer>();
            mr.sharedMaterial = mat;
            mr.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            mr.receiveShadows = false;
            return mr;
        }

        private static void CreateTopHeaderBar(Transform parent, string primary, string secondary, out Text primaryTxt, out Text secondaryTxt)
        {
            GameObject bar = CreateUiObj("HeaderBar", parent, new Vector2(-545f, 444f), new Vector2(830f, 64f));
            bar.AddComponent<Image>().color = new Color(0.16f, 0.19f, 0.24f, 0.96f);
            CreateImage("LeftStripe", bar.transform, new Vector2(-410f, 0f), new Vector2(10f, 64f), ColCrimson);
            primaryTxt = CreateText("HeaderPrimary", bar.transform, new Vector2(-215f, 0f), new Vector2(310f, 48f),
                primary, _fontSerif, 34, TextAnchor.MiddleLeft, Color.white);
            secondaryTxt = CreateText("HeaderSecondary", bar.transform, new Vector2(75f, 0f), new Vector2(220f, 42f),
                secondary, _fontCjkMedium, 25, TextAnchor.MiddleLeft, new Color(0.84f, 0.87f, 0.90f, 1f));
            CreateImage("HeaderRule", parent, new Vector2(375f, 412f), new Vector2(1010f, 1.5f), ColHairline);
        }

        private static void CreateMetaRow(
            Transform parent, string name, float y, Color bgCol, string labelStr, string valStr,
            out Text labelTxt, out Text valTxt)
        {
            GameObject row = CreateUiObj(name, parent, new Vector2(0f, y), new Vector2(910f, 56f));
            row.AddComponent<Image>().color = bgCol;
            labelTxt = CreateText("Label", row.transform, new Vector2(-260f, 0f), new Vector2(340f, 40f),
                labelStr, _fontCjkMedium, 22, TextAnchor.MiddleLeft, ColTextMuted);
            valTxt = CreateText("Value", row.transform, new Vector2(240f, 0f), new Vector2(360f, 40f),
                valStr, _fontCjkMedium, 23, TextAnchor.MiddleRight, ColTextDark);
        }

        private static void BuildLoadActionBtn(
            Transform parent, string name, float x, string primary, string secondary,
            out SlantedPanel panel, out VectorIconGraphic icon, out Text primaryTxt, out Text secondaryTxt)
        {
            GameObject go = CreateUiObj(name, parent, new Vector2(x, 0f), new Vector2(420f, 68f));
            panel = go.AddComponent<SlantedPanel>();
            panel.slantPixels = 16f;
            icon = CreateIcon("Icon", go.transform, new Vector2(-168f, 0f), new Vector2(13f, 13f),
                VectorIconGraphic.IconType.DiamondHollow, ColTextDark);
            primaryTxt = CreateText("Primary", go.transform, new Vector2(-80f, 0f), new Vector2(130f, 42f),
                primary, _fontSerif, 27, TextAnchor.MiddleLeft, ColTextDark);
            secondaryTxt = CreateText("Secondary", go.transform, new Vector2(75f, 0f), new Vector2(170f, 40f),
                secondary, _fontCjkMedium, 23, TextAnchor.MiddleLeft, ColTextMuted);
        }

        private static void CreateTabButton(
            Transform parent, string name, Vector2 pos, string title,
            out Button btn, out Text txt, out Image underline)
        {
            GameObject go = CreateUiObj(name, parent, pos, new Vector2(240f, 54f));
            go.AddComponent<Image>().color = new Color(0, 0, 0, 0.001f);
            btn = go.AddComponent<Button>();
            btn.transition = Selectable.Transition.None;
            txt = CreateText("TabLabel", go.transform, new Vector2(0f, 4f), new Vector2(220f, 44f),
                title, _fontCjkMedium, 24, TextAnchor.MiddleCenter, ColTextDark);
            underline = CreateImage("Underline", go.transform, new Vector2(0f, -22f), new Vector2(200f, 3.5f), ColCrimson);
        }

        private static Button CreateArrowButton(string name, Transform parent, Vector2 pos, string glyph)
        {
            GameObject go = CreateUiObj(name, parent, pos, new Vector2(48f, 44f));
            go.AddComponent<Image>().color = new Color(0, 0, 0, 0.001f);
            Button b = go.AddComponent<Button>();
            b.transition = Selectable.Transition.None;
            CreateText("Glyph", go.transform, Vector2.zero, new Vector2(40f, 40f), glyph, _fontSerif, 24, TextAnchor.MiddleCenter, ColTextMuted);
            return b;
        }

        private static void CreateKeycapBox(string name, Transform parent, out GameObject box, out Text txt, out VectorIconGraphic icon)
        {
            box = CreateUiObj(name, parent, Vector2.zero, new Vector2(28f, 26f));
            box.AddComponent<Image>().color = new Color(0.11f, 0.13f, 0.17f, 0.96f);
            txt = CreateText("Txt", box.transform, Vector2.zero, new Vector2(26f, 24f),
                "ESC", _fontSerifBold, 11, TextAnchor.MiddleCenter, Color.white);
            icon = CreateIcon("Icon", box.transform, Vector2.zero, new Vector2(14f, 14f),
                VectorIconGraphic.IconType.ArrowUp, Color.white);
            icon.strokeWidth = 2f;
        }

        private static GameObject CreateUiObj(string name, Transform parent, Vector2 anchoredPos, Vector2 size)
        {
            GameObject go = new GameObject(name, typeof(RectTransform));
            go.transform.SetParent(parent, false);
            RectTransform rt = go.GetComponent<RectTransform>();
            rt.anchoredPosition = anchoredPos;
            rt.sizeDelta = size;
            return go;
        }

        private static RawImage CreateFullScreenRawImage(string name, Transform parent, Material mat)
        {
            GameObject go = CreateUiObj(name, parent, Vector2.zero, Vector2.zero);
            RectTransform rt = go.GetComponent<RectTransform>();
            rt.anchorMin = Vector2.zero;
            rt.anchorMax = Vector2.one;
            rt.offsetMin = Vector2.zero;
            rt.offsetMax = Vector2.zero;
            RawImage raw = go.AddComponent<RawImage>();
            raw.material = mat;
            raw.raycastTarget = false;
            return raw;
        }

        private static Image CreateImage(string name, Transform parent, Vector2 pos, Vector2 size, Color col)
        {
            GameObject go = CreateUiObj(name, parent, pos, size);
            Image img = go.AddComponent<Image>();
            img.color = col;
            img.raycastTarget = false;
            return img;
        }

        private static VectorIconGraphic CreateIcon(
            string name, Transform parent, Vector2 pos, Vector2 size,
            VectorIconGraphic.IconType type, Color col)
        {
            GameObject go = CreateUiObj(name, parent, pos, size);
            VectorIconGraphic icon = go.AddComponent<VectorIconGraphic>();
            icon.iconType = type;
            icon.color = col;
            icon.raycastTarget = false;
            return icon;
        }

        private static Text CreateText(
            string name, Transform parent, Vector2 pos, Vector2 size,
            string content, Font font, int fontSize, TextAnchor alignment, Color col)
        {
            GameObject go = CreateUiObj(name, parent, pos, size);
            Text txt = go.AddComponent<Text>();
            txt.text = content;
            txt.font = font;
            txt.fontSize = fontSize;
            txt.alignment = alignment;
            txt.color = col;
            txt.horizontalOverflow = HorizontalWrapMode.Overflow;
            txt.verticalOverflow = VerticalWrapMode.Overflow;
            txt.raycastTarget = false;
            return txt;
        }

        private static AudioSource CreateAudioSource(GameObject parent, string name, bool loop)
        {
            GameObject go = new GameObject(name);
            go.transform.SetParent(parent.transform, false);
            AudioSource src = go.AddComponent<AudioSource>();
            src.loop = loop;
            src.playOnAwake = false;
            return src;
        }

        private static AudioClip LoadAudio(string filename)
        {
            return AssetDatabase.LoadAssetAtPath<AudioClip>($"{RootDir}/Audio/{filename}");
        }

        private static void LoadFonts()
        {
            _fontSerif = AssetDatabase.LoadAssetAtPath<Font>($"{RootDir}/Fonts/GeorgiaSerif.ttf");
            _fontSerifBold = AssetDatabase.LoadAssetAtPath<Font>($"{RootDir}/Fonts/GeorgiaBold.ttf");
            _fontCjkMedium = AssetDatabase.LoadAssetAtPath<Font>($"{RootDir}/Fonts/HeitiSCMedium.ttf");
        }

        private static Material CreateOrUpdateMaterial(string filename, string shaderName)
        {
            string path = $"{RootDir}/Materials/{filename}";
            Material mat = AssetDatabase.LoadAssetAtPath<Material>(path);
            Shader shader = Shader.Find(shaderName);
            if (shader == null)
                Debug.LogError("[ZeroProject] Shader not found: " + shaderName);

            if (mat == null)
            {
                mat = new Material(shader);
                AssetDatabase.CreateAsset(mat, path);
            }
            else if (shader != null && mat.shader != shader)
            {
                mat.shader = shader;
            }
            EditorUtility.SetDirty(mat);
            return mat;
        }

        private static Mesh SaveMeshAsset(Mesh mesh, string filename)
        {
            string path = $"{RootDir}/Meshes/{filename}";
            Mesh existing = AssetDatabase.LoadAssetAtPath<Mesh>(path);
            if (existing != null)
            {
                AssetDatabase.DeleteAsset(path);
            }
            AssetDatabase.CreateAsset(mesh, path);
            return AssetDatabase.LoadAssetAtPath<Mesh>(path);
        }

        private static RenderTexture CreateOrUpdateRT(string filename, int w, int h)
        {
            string path = $"{RootDir}/Textures/{filename}";
            RenderTexture rt = AssetDatabase.LoadAssetAtPath<RenderTexture>(path);
            if (rt == null)
            {
                rt = new RenderTexture(w, h, 16, RenderTextureFormat.ARGB32)
                {
                    antiAliasing = 4
                };
                AssetDatabase.CreateAsset(rt, path);
            }
            return rt;
        }

        private static void EnsureDirectories()
        {
            string[] dirs = { "Scenes", "Materials", "Meshes", "Textures" };
            foreach (string d in dirs)
            {
                string p = $"{RootDir}/{d}";
                if (!AssetDatabase.IsValidFolder(p))
                {
                    AssetDatabase.CreateFolder(RootDir, d);
                }
            }
        }
    }

    public class StudioCameraRefs : MonoBehaviour
    {
        public Camera mainCam;
        public Camera cursorCam;
        public Camera previewCam;
    }
}
