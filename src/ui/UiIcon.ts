import Phaser from 'phaser';
import type { UiIconId } from './OverlayUiPresentation';
import {
  createBarChartIconGeometry,
  createBuildingIconGeometry,
  getUiIconLineWidth,
  type UiIconGeometry,
} from './UiIconGeometry';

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
      drawUiIconGeometry(graphics, createBarChartIconGeometry(size), color);
      break;
    case 'building':
      drawUiIconGeometry(graphics, createBuildingIconGeometry(size), color);
      break;
    case 'home-office':
      graphics.beginPath();
      graphics.moveTo(-half * 0.78, -half * 0.08);
      graphics.lineTo(0, -half * 0.78);
      graphics.lineTo(half * 0.78, -half * 0.08);
      graphics.strokePath();
      graphics.strokeRect(-half * 0.58, -half * 0.08, half * 1.16, half * 0.82);
      graphics.strokeRect(-half * 0.16, half * 0.28, half * 0.32, half * 0.46);
      break;
    case 'city-office':
      graphics.strokeRect(-half * 0.58, -half * 0.78, half * 1.16, half * 1.5);
      for (const y of [-0.43, 0, 0.43]) {
        graphics.lineBetween(-half * 0.3, half * y, -half * 0.08, half * y);
        graphics.lineBetween(half * 0.08, half * y, half * 0.3, half * y);
      }
      break;
    case 'expanding-office':
      graphics.strokeRect(-half * 0.54, -half * 0.32, half * 0.62, half * 1.06);
      graphics.strokeRect(-half * 0.08, -half * 0.72, half * 0.62, half * 1.46);
      graphics.lineBetween(-half * 0.72, -half * 0.56, -half * 0.42, -half * 0.56);
      graphics.lineBetween(-half * 0.72, -half * 0.56, -half * 0.58, -half * 0.7);
      graphics.lineBetween(-half * 0.72, -half * 0.56, -half * 0.58, -half * 0.42);
      graphics.lineBetween(half * 0.42, -half * 0.56, half * 0.72, -half * 0.56);
      graphics.lineBetween(half * 0.72, -half * 0.56, half * 0.58, -half * 0.7);
      graphics.lineBetween(half * 0.72, -half * 0.56, half * 0.58, -half * 0.42);
      break;
    case 'data-center':
      for (const y of [-0.48, 0, 0.48]) {
        graphics.strokeRoundedRect(-half * 0.72, half * y - size * 0.105, size * 0.72, size * 0.21, 2);
        graphics.fillStyle(color, 1).fillCircle(half * 0.5, half * y, Math.max(1, size * 0.035));
      }
      graphics.lineBetween(-half * 0.82, -half * 0.72, -half * 0.82, half * 0.72);
      break;
    case 'ocean-research':
      graphics.beginPath();
      graphics.moveTo(-half * 0.82, half * 0.2);
      graphics.lineTo(-half * 0.52, -half * 0.04);
      graphics.lineTo(-half * 0.24, -half * 0.04);
      graphics.lineTo(0, half * 0.2);
      graphics.lineTo(half * 0.28, half * 0.44);
      graphics.lineTo(half * 0.54, half * 0.44);
      graphics.lineTo(half * 0.82, half * 0.2);
      graphics.strokePath();
      graphics.beginPath();
      graphics.moveTo(-half * 0.72, half * 0.58);
      graphics.lineTo(-half * 0.42, half * 0.4);
      graphics.lineTo(-half * 0.2, half * 0.4);
      graphics.lineTo(0, half * 0.58);
      graphics.lineTo(half * 0.24, half * 0.74);
      graphics.lineTo(half * 0.48, half * 0.74);
      graphics.lineTo(half * 0.72, half * 0.58);
      graphics.strokePath();
      graphics.strokeRoundedRect(-half * 0.3, -half * 0.76, half * 0.6, half * 0.72, 2);
      graphics.lineBetween(-half * 0.3, -half * 0.32, half * 0.3, -half * 0.32);
      break;
    case 'space-compute':
      graphics.strokeCircle(0, 0, size * 0.19);
      graphics.beginPath();
      graphics.moveTo(-half * 0.78, half * 0.42);
      graphics.lineTo(-half * 0.26, half * 0.68);
      graphics.lineTo(half * 0.28, -half * 0.44);
      graphics.lineTo(half * 0.78, -half * 0.42);
      graphics.strokePath();
      graphics.strokeRect(-half * 0.82, half * 0.26, half * 0.28, half * 0.28);
      graphics.strokeRect(half * 0.54, -half * 0.58, half * 0.28, half * 0.28);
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
    case 'settings':
      graphics.strokeCircle(0, 0, size * 0.28);
      graphics.strokeCircle(0, 0, size * 0.09);
      for (let index = 0; index < 8; index += 1) {
        const angle = index * Math.PI / 4;
        graphics.lineBetween(
          Math.cos(angle) * size * 0.31,
          Math.sin(angle) * size * 0.31,
          Math.cos(angle) * size * 0.46,
          Math.sin(angle) * size * 0.46,
        );
      }
      break;
  }
  return graphics;
}

function drawUiIconGeometry(graphics: Phaser.GameObjects.Graphics, geometry: UiIconGeometry, color: number): void {
  graphics.lineStyle(geometry.lineWidth, color, 1);
  geometry.rectangles.forEach((rectangle) => {
    graphics.strokeRect(rectangle.x, rectangle.y, rectangle.width, rectangle.height);
  });
  geometry.lines.forEach((segment) => {
    graphics.lineBetween(segment.x1, segment.y1, segment.x2, segment.y2);
  });
}
