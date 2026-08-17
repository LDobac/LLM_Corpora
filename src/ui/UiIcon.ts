import Phaser from 'phaser';
import type { UiIconId } from './OverlayUiPresentation';
import { createBuildingIconGeometry, getUiIconLineWidth } from './UiIconGeometry';

export function createUiIcon(
  scene: Phaser.Scene,
  icon: UiIconId,
  x: number,
  y: number,
  size: number,
  color: number,
): Phaser.GameObjects.Graphics {
  const graphics = scene.add.graphics().setPosition(x, y);
  const half = size / 2;
  const line = getUiIconLineWidth(size);
  graphics.lineStyle(line, color, 1);

  switch (icon) {
    case 'flask':
      graphics.lineBetween(-half * 0.28, -half * 0.72, half * 0.28, -half * 0.72);
      graphics.lineBetween(-half * 0.16, -half * 0.72, -half * 0.16, -half * 0.16);
      graphics.lineBetween(half * 0.16, -half * 0.72, half * 0.16, -half * 0.16);
      graphics.beginPath();
      graphics.moveTo(-half * 0.16, -half * 0.16);
      graphics.lineTo(-half * 0.62, half * 0.67);
      graphics.lineTo(half * 0.62, half * 0.67);
      graphics.lineTo(half * 0.16, -half * 0.16);
      graphics.strokePath();
      graphics.lineBetween(-half * 0.4, half * 0.28, half * 0.4, half * 0.28);
      break;
    case 'connected-nodes':
      graphics.strokeCircle(0, -half * 0.62, size * 0.13);
      graphics.strokeCircle(-half * 0.58, half * 0.55, size * 0.13);
      graphics.strokeCircle(half * 0.58, half * 0.55, size * 0.13);
      graphics.lineBetween(0, -half * 0.36, -half * 0.48, half * 0.34);
      graphics.lineBetween(0, -half * 0.36, half * 0.48, half * 0.34);
      break;
    case 'staff-group':
      graphics.strokeCircle(0, -half * 0.48, size * 0.15);
      graphics.strokeCircle(-half * 0.5, -half * 0.2, size * 0.12);
      graphics.strokeCircle(half * 0.5, -half * 0.2, size * 0.12);
      graphics.beginPath();
      graphics.arc(0, half * 0.58, size * 0.3, Math.PI, Math.PI * 2);
      graphics.arc(-half * 0.5, half * 0.6, size * 0.23, Math.PI, Math.PI * 1.8);
      graphics.arc(half * 0.5, half * 0.6, size * 0.23, Math.PI * 1.2, Math.PI * 2);
      graphics.strokePath();
      break;
    case 'researcher':
      graphics.strokeCircle(0, -half * 0.43, size * 0.19);
      graphics.beginPath();
      graphics.arc(0, half * 0.58, size * 0.34, Math.PI, Math.PI * 2);
      graphics.strokePath();
      break;
    case 'server-rack':
      for (const offset of [-half * 0.56, 0, half * 0.56]) {
        graphics.strokeRoundedRect(-half * 0.72, offset - size * 0.12, size * 0.72, size * 0.24, 2);
        graphics.fillStyle(color, 1).fillCircle(half * 0.5, offset, size * 0.035);
      }
      break;
    case 'bar-chart':
      graphics.lineBetween(-half * 0.72, half * 0.68, -half * 0.72, -half * 0.62);
      graphics.lineBetween(-half * 0.72, half * 0.68, half * 0.72, half * 0.68);
      graphics.strokeRect(-half * 0.48, half * 0.12, size * 0.18, size * 0.28);
      graphics.strokeRect(-half * 0.1, -half * 0.2, size * 0.18, size * 0.6);
      graphics.strokeRect(half * 0.28, -half * 0.52, size * 0.18, size * 0.92);
      break;
    case 'building':
      {
        const geometry = createBuildingIconGeometry(size);
        geometry.rectangles.forEach((rectangle) => {
          graphics.strokeRect(rectangle.x, rectangle.y, rectangle.width, rectangle.height);
        });
        geometry.lines.forEach((segment) => {
          graphics.lineBetween(segment.x1, segment.y1, segment.x2, segment.y2);
        });
      }
      break;
    case 'calendar':
      graphics.strokeRoundedRect(-half * 0.7, -half * 0.58, size * 0.7, size * 0.66, 2);
      graphics.lineBetween(-half * 0.7, -half * 0.2, half * 0.7, -half * 0.2);
      graphics.lineBetween(-half * 0.4, -half * 0.75, -half * 0.4, -half * 0.45);
      graphics.lineBetween(half * 0.4, -half * 0.75, half * 0.4, -half * 0.45);
      break;
    case 'research-power':
      graphics.beginPath();
      graphics.moveTo(half * 0.08, -half * 0.75);
      graphics.lineTo(-half * 0.48, half * 0.04);
      graphics.lineTo(-half * 0.05, half * 0.04);
      graphics.lineTo(-half * 0.18, half * 0.75);
      graphics.lineTo(half * 0.5, -half * 0.16);
      graphics.lineTo(half * 0.08, -half * 0.16);
      graphics.closePath();
      graphics.strokePath();
      break;
    case 'electricity':
      graphics.beginPath();
      graphics.moveTo(-half * 0.4, -half * 0.75);
      graphics.lineTo(half * 0.28, -half * 0.75);
      graphics.lineTo(half * 0.02, -half * 0.04);
      graphics.lineTo(half * 0.46, -half * 0.04);
      graphics.lineTo(-half * 0.32, half * 0.78);
      graphics.lineTo(-half * 0.04, half * 0.13);
      graphics.lineTo(-half * 0.48, half * 0.13);
      graphics.closePath();
      graphics.strokePath();
      break;
    case 'cash':
      graphics.strokeCircle(0, 0, size * 0.38);
      graphics.lineBetween(0, -half * 0.48, 0, half * 0.48);
      graphics.beginPath();
      graphics.arc(0, -half * 0.18, size * 0.2, Math.PI * 0.5, Math.PI * 1.5);
      graphics.arc(0, half * 0.18, size * 0.2, -Math.PI * 0.5, Math.PI * 0.5);
      graphics.strokePath();
      break;
    case 'pause':
      graphics.lineStyle(size * 0.18, color, 1);
      graphics.lineBetween(-size * 0.16, -half * 0.55, -size * 0.16, half * 0.55);
      graphics.lineBetween(size * 0.16, -half * 0.55, size * 0.16, half * 0.55);
      break;
    case 'play':
      graphics.beginPath();
      graphics.moveTo(-half * 0.35, -half * 0.6);
      graphics.lineTo(half * 0.5, 0);
      graphics.lineTo(-half * 0.35, half * 0.6);
      graphics.closePath();
      graphics.strokePath();
      break;
  }
  return graphics;
}
