import { _decorator, AudioClip, AudioSource, Component, Node } from 'cc';
import { SettingsData, toLinearGain } from '../data/MenuDataModels';

const { ccclass } = _decorator;

@ccclass('MenuAudioManager')
export class MenuAudioManager extends Component {
    private bgmSource: AudioSource | null = null;
    private sfxSource: AudioSource | null = null;
    private uiSource: AudioSource | null = null;

    private clips: Record<string, AudioClip> = {};
    private settings: SettingsData | null = null;
    private bgmStarted = false;

    public initialize(settings: SettingsData, loadedClips: Record<string, AudioClip>): void {
        this.settings = settings;
        this.clips = loadedClips;

        if (!this.bgmSource) {
            const bgmNode = new Node('BGM_Source');
            bgmNode.setParent(this.node);
            this.bgmSource = bgmNode.addComponent(AudioSource);
            this.bgmSource.loop = true;
            this.bgmSource.playOnAwake = false;

            const sfxNode = new Node('SFX_Source');
            sfxNode.setParent(this.node);
            this.sfxSource = sfxNode.addComponent(AudioSource);
            this.sfxSource.loop = false;
            this.sfxSource.playOnAwake = false;

            const uiNode = new Node('UI_Source');
            uiNode.setParent(this.node);
            this.uiSource = uiNode.addComponent(AudioSource);
            this.uiSource.loop = false;
            this.uiSource.playOnAwake = false;
        }

        this.applyVolumes();
        this.tryStartBgm();
    }

    public tryStartBgm(): void {
        if (!this.bgmSource) return;
        const bgmClip = this.clips['FirstLightParticles'];
        if (!bgmClip) return;
        if (!this.bgmStarted || !this.bgmSource.playing) {
            this.bgmSource.clip = bgmClip;
            this.bgmSource.loop = true;
            this.bgmSource.play();
            this.bgmStarted = true;
        }
    }

    public applyVolumes(): void {
        if (!this.settings) return;
        const master = toLinearGain(this.settings.masterVol);
        if (this.bgmSource) this.bgmSource.volume = master * toLinearGain(this.settings.bgmVol) * 0.72;
        if (this.sfxSource) this.sfxSource.volume = master * toLinearGain(this.settings.sfxVol) * 0.85;
        if (this.uiSource) this.uiSource.volume = master * toLinearGain(this.settings.uiVol) * 0.85;
    }

    public playHover(): void {
        this.playUi('sfx_hover', 0.8);
    }

    public playConfirm(): void {
        this.tryStartBgm();
        this.playUi('sfx_confirm', 0.95);
    }

    public playCancel(): void {
        this.playUi('sfx_cancel', 0.85);
    }

    public playTab(): void {
        this.playUi('sfx_tab', 0.85);
    }

    public playSlider(): void {
        this.playUi('sfx_slider', 0.75);
    }

    public playPurge(): void {
        this.playSfx('sfx_purge', 0.95);
    }

    public playIntro(): void {
        this.playSfx('sfx_intro', 0.9);
    }

    private playUi(key: string, scale: number): void {
        const clip = this.clips[key];
        if (this.uiSource && clip && this.settings) {
            const vol = toLinearGain(this.settings.masterVol) * toLinearGain(this.settings.uiVol) * 0.85 * scale;
            this.uiSource.playOneShot(clip, vol);
        }
    }

    private playSfx(key: string, scale: number): void {
        const clip = this.clips[key];
        if (this.sfxSource && clip && this.settings) {
            const vol = toLinearGain(this.settings.masterVol) * toLinearGain(this.settings.sfxVol) * 0.85 * scale;
            this.sfxSource.playOneShot(clip, vol);
        }
    }
}
