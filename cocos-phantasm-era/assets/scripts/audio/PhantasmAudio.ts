import { _decorator, AudioClip, AudioSource, Component, resources } from 'cc';

const { ccclass } = _decorator;

export type SfxKind = 'click' | 'hover' | 'wipe' | 'confirm' | 'cancel' | 'gacha' | 'levelup';

/**
 * Procedural audio controller loading pre-synthesized WAV BGM & UI SFX.
 */
@ccclass('PhantasmAudio')
export class PhantasmAudio extends Component {
  private _bgmSource: AudioSource | null = null;
  private _sfxSource: AudioSource | null = null;
  private _bgmClip: AudioClip | null = null;
  private _sfxClips: Map<SfxKind, AudioClip> = new Map();
  private _muted = false;
  private _bgmStarted = false;

  public init(): void {
    this._bgmSource = this.node.addComponent(AudioSource);
    this._bgmSource.loop = true;
    this._bgmSource.volume = 0.28;

    this._sfxSource = this.node.addComponent(AudioSource);
    this._sfxSource.loop = false;
    this._sfxSource.volume = 0.55;

    resources.load('audio/bgm_phantasm', AudioClip, (_err, clip) => {
      if (clip) {
        this._bgmClip = clip;
        if (!this._muted && this._bgmStarted) {
          this.startBgm();
        }
      }
    });

    const kinds: SfxKind[] = ['click', 'hover', 'wipe', 'confirm', 'cancel', 'gacha', 'levelup'];
    for (const k of kinds) {
      resources.load(`audio/sfx_${k}`, AudioClip, (_err, clip) => {
        if (clip) {
          this._sfxClips.set(k, clip);
        }
      });
    }
  }

  public unlockAndPlayBgm(): void {
    this._bgmStarted = true;
    if (!this._muted && this._bgmSource && this._bgmClip && !this._bgmSource.playing) {
      this.startBgm();
    }
  }

  private startBgm(): void {
    if (!this._bgmSource || !this._bgmClip) return;
    this._bgmSource.clip = this._bgmClip;
    this._bgmSource.volume = this._muted ? 0 : 0.28;
    this._bgmSource.play();
  }

  public playSfx(kind: SfxKind): void {
    this.unlockAndPlayBgm();
    if (this._muted || !this._sfxSource) return;
    const clip = this._sfxClips.get(kind);
    if (clip) {
      this._sfxSource.playOneShot(clip, kind === 'hover' ? 0.3 : 0.72);
    }
  }

  public toggleMute(): boolean {
    this._muted = !this._muted;
    if (this._bgmSource) {
      this._bgmSource.volume = this._muted ? 0 : 0.28;
    }
    return this._muted;
  }

  public isMuted(): boolean {
    return this._muted;
  }
}
