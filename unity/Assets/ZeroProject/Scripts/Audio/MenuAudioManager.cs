using UnityEngine;
using ZeroProject.Data;

namespace ZeroProject.Audio
{
    public class MenuAudioManager : MonoBehaviour
    {
        [Header("Sources")]
        public AudioSource bgmSource;
        public AudioSource sfxSource;
        public AudioSource uiSource;

        [Header("Clips")]
        public AudioClip bgmFirstLight;
        public AudioClip sfxHover;
        public AudioClip sfxConfirm;
        public AudioClip sfxCancel;
        public AudioClip sfxTab;
        public AudioClip sfxSlider;
        public AudioClip sfxPurge;
        public AudioClip sfxIntro;

        private SettingsData _settings;

        public void Initialize(SettingsData settings)
        {
            _settings = settings;
            ApplyVolumes();

            if (bgmSource != null && bgmFirstLight != null && !bgmSource.isPlaying)
            {
                bgmSource.clip = bgmFirstLight;
                bgmSource.loop = true;
                bgmSource.Play();
            }
        }

        public void ApplyVolumes()
        {
            if (_settings == null) return;
            float master = SettingsData.ToLinearGain(_settings.masterVol);
            if (bgmSource != null) bgmSource.volume = master * SettingsData.ToLinearGain(_settings.bgmVol) * 0.72f;
            if (sfxSource != null) sfxSource.volume = master * SettingsData.ToLinearGain(_settings.sfxVol) * 0.85f;
            if (uiSource != null) uiSource.volume = master * SettingsData.ToLinearGain(_settings.uiVol) * 0.85f;
        }

        public void PlayHover() => PlayUi(sfxHover, 0.8f);
        public void PlayConfirm() => PlayUi(sfxConfirm, 0.95f);
        public void PlayCancel() => PlayUi(sfxCancel, 0.85f);
        public void PlayTab() => PlayUi(sfxTab, 0.85f);
        public void PlaySlider() => PlayUi(sfxSlider, 0.75f);
        public void PlayPurge() => PlaySfx(sfxPurge, 0.95f);
        public void PlayIntro() => PlaySfx(sfxIntro, 0.90f);

        private void PlayUi(AudioClip clip, float scale)
        {
            if (uiSource != null && clip != null) uiSource.PlayOneShot(clip, scale);
        }

        private void PlaySfx(AudioClip clip, float scale)
        {
            if (sfxSource != null && clip != null) sfxSource.PlayOneShot(clip, scale);
        }
    }
}
