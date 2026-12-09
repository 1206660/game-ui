import { _decorator, Color, Component, Graphics, UITransform } from 'cc';

const { ccclass } = _decorator;

export type AcidIconKind =
  | 'power'
  | 'mute'
  | 'mic'
  | 'settings'
  | 'trophy'
  | 'card'
  | 'lightning'
  | 'coin'
  | 'diamond'
  | 'plus'
  | 'back'
  | 'home'
  | 'info'
  | 'star4'
  | 'lock'
  | 'shield'
  | 'crosshair'
  | 'mail'
  | 'gacha'
  | 'task'
  | 'guild'
  | 'shop'
  | 'bag'
  | 'friends'
  | 'sword'
  | 'atk'
  | 'def'
  | 'int'
  | 'hp';

/**
 * Clean vector icons drawn via cc.Graphics for crisp resolution-independent UI iconography.
 */
@ccclass('AcidIcons')
export class AcidIcons extends Component {
  public drawIcon(kind: AcidIconKind, size: number, color: Color): void {
    const ut = this.getComponent(UITransform) ?? this.addComponent(UITransform);
    ut.setContentSize(size, size);
    const g = this.getComponent(Graphics) ?? this.addComponent(Graphics);
    g.clear();
    g.fillColor = color;
    g.strokeColor = color;
    const s = size * 0.42;
    g.lineWidth = Math.max(2.4, size * 0.13);

    switch (kind) {
      case 'power': {
        g.arc(0, 0, s * 0.74, Math.PI * 0.72, Math.PI * 1.98, false);
        g.stroke();
        g.arc(0, 0, s * 0.74, 0, Math.PI * 0.28, false);
        g.stroke();
        g.moveTo(0, s * 0.08);
        g.lineTo(0, s * 0.94);
        g.stroke();
        break;
      }
      case 'mute': {
        // Speaker cone + X
        g.moveTo(-s * 0.72, -s * 0.28);
        g.lineTo(-s * 0.32, -s * 0.28);
        g.lineTo(s * 0.12, -s * 0.68);
        g.lineTo(s * 0.12, s * 0.68);
        g.lineTo(-s * 0.32, s * 0.28);
        g.lineTo(-s * 0.72, s * 0.28);
        g.close();
        g.fill();
        g.moveTo(s * 0.34, -s * 0.28);
        g.lineTo(s * 0.82, s * 0.28);
        g.moveTo(s * 0.34, s * 0.28);
        g.lineTo(s * 0.82, -s * 0.28);
        g.stroke();
        break;
      }
      case 'mic': {
        g.roundRect(-s * 0.28, -s * 0.1, s * 0.56, s * 0.85, s * 0.26);
        g.fill();
        g.arc(0, s * 0.05, s * 0.54, Math.PI * 1.1, Math.PI * 1.9, false);
        g.stroke();
        g.moveTo(0, -s * 0.48);
        g.lineTo(0, -s * 0.85);
        g.moveTo(-s * 0.32, -s * 0.85);
        g.lineTo(s * 0.32, -s * 0.85);
        g.stroke();
        break;
      }
      case 'settings': {
        g.circle(0, 0, s * 0.42);
        g.stroke();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          g.moveTo(Math.cos(a) * s * 0.46, Math.sin(a) * s * 0.46);
          g.lineTo(Math.cos(a) * s * 0.88, Math.sin(a) * s * 0.88);
        }
        g.stroke();
        break;
      }
      case 'trophy': {
        g.moveTo(-s * 0.55, s * 0.65);
        g.lineTo(s * 0.55, s * 0.65);
        g.lineTo(s * 0.38, -s * 0.15);
        g.lineTo(-s * 0.38, -s * 0.15);
        g.close();
        g.fill();
        g.moveTo(0, -s * 0.15);
        g.lineTo(0, -s * 0.65);
        g.moveTo(-s * 0.45, -s * 0.65);
        g.lineTo(s * 0.45, -s * 0.65);
        g.stroke();
        break;
      }
      case 'card': {
        g.roundRect(-s * 0.78, -s * 0.52, s * 1.56, s * 1.04, s * 0.16);
        g.stroke();
        g.rect(-s * 0.78, s * 0.06, s * 1.56, s * 0.24);
        g.fill();
        break;
      }
      case 'lightning': {
        g.moveTo(s * 0.12, s * 0.92);
        g.lineTo(-s * 0.48, s * 0.02);
        g.lineTo(-s * 0.04, s * 0.02);
        g.lineTo(-s * 0.22, -s * 0.92);
        g.lineTo(s * 0.48, -s * 0.02);
        g.lineTo(s * 0.04, -s * 0.02);
        g.close();
        g.fill();
        break;
      }
      case 'coin': {
        g.circle(0, 0, s * 0.82);
        g.fill();
        g.strokeColor = new Color(25, 28, 22, 200);
        g.lineWidth = Math.max(1.2, size * 0.07);
        g.circle(0, 0, s * 0.5);
        g.stroke();
        break;
      }
      case 'diamond': {
        g.moveTo(0, s * 0.88);
        g.lineTo(s * 0.72, 0);
        g.lineTo(0, -s * 0.88);
        g.lineTo(-s * 0.72, 0);
        g.close();
        g.fill();
        break;
      }
      case 'plus': {
        const w = Math.max(2, size * 0.12);
        g.rect(-s * 0.62, -w * 0.5, s * 1.24, w);
        g.rect(-w * 0.5, -s * 0.62, w, s * 1.24);
        g.fill();
        break;
      }
      case 'back': {
        g.moveTo(s * 0.35, s * 0.65);
        g.lineTo(-s * 0.45, 0);
        g.lineTo(s * 0.35, -s * 0.65);
        g.stroke();
        break;
      }
      case 'home': {
        g.moveTo(-s * 0.75, 0);
        g.lineTo(0, s * 0.75);
        g.lineTo(s * 0.75, 0);
        g.stroke();
        g.roundRect(-s * 0.5, -s * 0.65, s, s * 0.7, 2);
        g.fill();
        break;
      }
      case 'info': {
        g.circle(0, 0, s * 0.8);
        g.stroke();
        g.circle(0, s * 0.35, Math.max(1.5, size * 0.07));
        g.fill();
        g.moveTo(0, s * 0.1);
        g.lineTo(0, -s * 0.44);
        g.stroke();
        break;
      }
      case 'star4': {
        g.moveTo(0, s * 0.95);
        g.lineTo(s * 0.25, s * 0.25);
        g.lineTo(s * 0.95, 0);
        g.lineTo(s * 0.25, -s * 0.25);
        g.lineTo(0, -s * 0.95);
        g.lineTo(-s * 0.25, -s * 0.25);
        g.lineTo(-s * 0.95, 0);
        g.lineTo(-s * 0.25, s * 0.25);
        g.close();
        g.fill();
        break;
      }
      case 'lock': {
        g.arc(0, s * 0.2, s * 0.42, 0, Math.PI, false);
        g.stroke();
        g.roundRect(-s * 0.58, -s * 0.65, s * 1.16, s * 0.82, s * 0.14);
        g.fill();
        break;
      }
      case 'shield': {
        g.moveTo(-s * 0.62, s * 0.72);
        g.lineTo(s * 0.62, s * 0.72);
        g.lineTo(s * 0.62, -s * 0.05);
        g.lineTo(0, -s * 0.82);
        g.lineTo(-s * 0.62, -s * 0.05);
        g.close();
        g.stroke();
        break;
      }
      case 'crosshair': {
        g.circle(0, 0, s * 0.62);
        g.stroke();
        g.moveTo(-s * 0.95, 0);
        g.lineTo(-s * 0.35, 0);
        g.moveTo(s * 0.35, 0);
        g.lineTo(s * 0.95, 0);
        g.moveTo(0, -s * 0.95);
        g.lineTo(0, -s * 0.35);
        g.moveTo(0, s * 0.35);
        g.lineTo(0, s * 0.95);
        g.stroke();
        break;
      }
      case 'mail': {
        g.roundRect(-s * 0.78, -s * 0.52, s * 1.56, s * 1.04, s * 0.12);
        g.stroke();
        g.moveTo(-s * 0.72, s * 0.46);
        g.lineTo(0, -s * 0.08);
        g.lineTo(s * 0.72, s * 0.46);
        g.stroke();
        break;
      }
      case 'gacha': {
        g.circle(0, 0, s * 0.72);
        g.stroke();
        g.moveTo(-s * 0.72, 0);
        g.lineTo(s * 0.72, 0);
        g.stroke();
        g.circle(0, 0, s * 0.24);
        g.fill();
        break;
      }
      case 'task': {
        g.roundRect(-s * 0.6, -s * 0.76, s * 1.2, s * 1.52, s * 0.16);
        g.stroke();
        g.moveTo(-s * 0.3, s * 0.28);
        g.lineTo(s * 0.35, s * 0.28);
        g.moveTo(-s * 0.3, -s * 0.08);
        g.lineTo(s * 0.35, -s * 0.08);
        g.moveTo(-s * 0.3, -s * 0.42);
        g.lineTo(s * 0.2, -s * 0.42);
        g.stroke();
        break;
      }
      case 'guild': {
        g.circle(-s * 0.32, s * 0.24, s * 0.28);
        g.circle(s * 0.32, s * 0.24, s * 0.28);
        g.fill();
        g.arc(-s * 0.32, -s * 0.55, s * 0.42, 0, Math.PI, false);
        g.arc(s * 0.32, -s * 0.55, s * 0.42, 0, Math.PI, false);
        g.fill();
        break;
      }
      case 'shop':
      case 'bag': {
        g.roundRect(-s * 0.62, -s * 0.68, s * 1.24, s * 1.05, s * 0.15);
        g.stroke();
        g.arc(0, s * 0.36, s * 0.34, 0, Math.PI, false);
        g.stroke();
        break;
      }
      case 'friends': {
        g.circle(0, s * 0.3, s * 0.32);
        g.fill();
        g.roundRect(-s * 0.55, -s * 0.68, s * 1.1, s * 0.65, s * 0.28);
        g.fill();
        break;
      }
      case 'sword':
      case 'atk': {
        g.moveTo(-s * 0.65, -s * 0.65);
        g.lineTo(s * 0.72, s * 0.72);
        g.moveTo(-s * 0.48, -s * 0.08);
        g.lineTo(-s * 0.08, -s * 0.48);
        g.stroke();
        break;
      }
      case 'def': {
        g.moveTo(-s * 0.55, s * 0.68);
        g.lineTo(s * 0.55, s * 0.68);
        g.lineTo(s * 0.55, -s * 0.08);
        g.lineTo(0, -s * 0.76);
        g.lineTo(-s * 0.55, -s * 0.08);
        g.close();
        g.fill();
        break;
      }
      case 'int': {
        g.circle(0, s * 0.12, s * 0.52);
        g.stroke();
        g.rect(-s * 0.24, -s * 0.72, s * 0.48, s * 0.3);
        g.fill();
        break;
      }
      case 'hp': {
        g.circle(0, 0, s * 0.72);
        g.fill();
        g.strokeColor = new Color(18, 20, 18, 255);
        g.moveTo(-s * 0.35, 0);
        g.lineTo(s * 0.35, 0);
        g.moveTo(0, -s * 0.35);
        g.lineTo(0, s * 0.35);
        g.stroke();
        break;
      }
    }
  }
}
