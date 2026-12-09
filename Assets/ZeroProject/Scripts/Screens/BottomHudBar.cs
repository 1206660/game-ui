using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;
using ZeroProject.Data;
using ZeroProject.UI;

namespace ZeroProject.Screens
{
    /// <summary>
    /// Bottom-left audio track + spectrum bar and bottom-right dynamic contextual keycap legend.
    /// </summary>
    public class BottomHudBar : MonoBehaviour
    {
        [System.Serializable]
        public class HintSlot
        {
            public GameObject root;
            public GameObject keycap1Box;
            public Text keycap1Text;
            public VectorIconGraphic keycap1Icon;
            public GameObject keycap2Box;
            public Text keycap2Text;
            public VectorIconGraphic keycap2Icon;
            public Text actionLabel;
        }

        public Text trackTitleText;
        public SpectrumVisualizer spectrumVisualizer;
        public List<HintSlot> hintSlots = new List<HintSlot>();

        public void SetMode(HudMode mode, bool isZh)
        {
            if (trackTitleText != null)
            {
                trackTitleText.text = "First Light Particles";
            }

            switch (mode)
            {
                case HudMode.MainMenu:
                    SetHints(new[]
                    {
                        Hint(IconArrowUp, IconArrowDown, null, null, isZh ? "选择" : "Select"),
                        Hint(IconEnter, -1, null, null, isZh ? "确认" : "Confirm")
                    });
                    break;

                case HudMode.LoadSlots:
                    SetHints(new[]
                    {
                        Hint(IconArrowUp, IconArrowDown, null, null, isZh ? "选槽位" : "Slot"),
                        Hint(IconArrowRight, -1, null, null, isZh ? "操作" : "Action"),
                        Hint(IconEnter, -1, null, null, isZh ? "选择槽位" : "Choose"),
                        Hint(-1, -1, "ESC", null, isZh ? "返回" : "Return")
                    });
                    break;

                case HudMode.LoadActions:
                    SetHints(new[]
                    {
                        Hint(IconArrowLeft, IconArrowRight, null, null, isZh ? "切操作" : "Switch"),
                        Hint(IconEnter, -1, null, null, isZh ? "执行" : "Execute"),
                        Hint(-1, -1, "ESC", null, isZh ? "重选槽位" : "Slots")
                    });
                    break;

                case HudMode.OptionsGeneral:
                    SetHints(new[]
                    {
                        Hint(IconArrowUp, IconArrowDown, null, null, isZh ? "选行" : "Row"),
                        Hint(IconArrowLeft, IconArrowRight, null, null, isZh ? "调节" : "Adjust"),
                        Hint(-1, -1, "Q", "TAB", isZh ? "切页" : "Tab"),
                        Hint(-1, -1, "ESC", null, isZh ? "返回" : "Return")
                    });
                    break;

                case HudMode.OptionsKeybindings:
                    SetHints(new[]
                    {
                        Hint(IconArrowUp, IconArrowDown, null, null, isZh ? "选行" : "Row"),
                        Hint(-1, -1, "Q", "TAB", isZh ? "切页" : "Tab"),
                        Hint(IconEnter, -1, null, null, isZh ? "修改" : "Rebind"),
                        Hint(-1, -1, "ESC", null, isZh ? "返回" : "Return")
                    });
                    break;
            }
        }

        private const int IconArrowUp = 0;
        private const int IconArrowDown = 1;
        private const int IconArrowLeft = 2;
        private const int IconArrowRight = 3;
        private const int IconEnter = 4;

        private struct HintDesc
        {
            public int icon1, icon2;
            public string text1, text2, label;
        }

        private static HintDesc Hint(int i1, int i2, string t1, string t2, string label)
        {
            return new HintDesc { icon1 = i1, icon2 = i2, text1 = t1, text2 = t2, label = label };
        }

        private void SetHints(HintDesc[] items)
        {
            for (int i = 0; i < hintSlots.Count; i++)
            {
                HintSlot slot = hintSlots[i];
                if (slot.root == null) continue;

                if (i >= items.Length)
                {
                    slot.root.SetActive(false);
                    continue;
                }

                slot.root.SetActive(true);
                HintDesc d = items[i];
                ConfigureKeycap(slot.keycap1Box, slot.keycap1Text, slot.keycap1Icon, d.icon1, d.text1);
                ConfigureKeycap(slot.keycap2Box, slot.keycap2Text, slot.keycap2Icon, d.icon2, d.text2);
                if (slot.actionLabel != null) slot.actionLabel.text = d.label;
            }
        }

        private static void ConfigureKeycap(GameObject box, Text txt, VectorIconGraphic icon, int iconId, string label)
        {
            if (box == null) return;
            bool active = iconId >= 0 || !string.IsNullOrEmpty(label);
            box.SetActive(active);
            if (!active) return;

            if (iconId >= 0)
            {
                if (txt != null) txt.gameObject.SetActive(false);
                if (icon != null)
                {
                    icon.gameObject.SetActive(true);
                    icon.iconType = MapIcon(iconId);
                    icon.SetVerticesDirty();
                }
            }
            else
            {
                if (icon != null) icon.gameObject.SetActive(false);
                if (txt != null)
                {
                    txt.gameObject.SetActive(true);
                    txt.text = label;
                }
            }
        }

        private static VectorIconGraphic.IconType MapIcon(int id)
        {
            switch (id)
            {
                case IconArrowUp: return VectorIconGraphic.IconType.ArrowUp;
                case IconArrowDown: return VectorIconGraphic.IconType.ArrowDown;
                case IconArrowLeft: return VectorIconGraphic.IconType.ArrowLeft;
                case IconArrowRight: return VectorIconGraphic.IconType.ArrowRight;
                default: return VectorIconGraphic.IconType.EnterGlyph;
            }
        }
    }
}
