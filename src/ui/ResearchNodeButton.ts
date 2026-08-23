import Phaser from 'phaser';
import {
  RESEARCH_CANVAS_ZOOM,
  createResearchNodeVisualEmphasis,
  isEndingResearchNode,
  type ResearchNodeLayout,
} from './ResearchOverlayPresentation';
import { UI_THEME } from './UiTheme';
import type { LocalRectangle } from './ViewportClipping';
import { bindPointerClaimedAction } from './PointerClaimedAction';
import { playUiSound } from './UiSound';

export class ResearchNodeButton extends Phaser.GameObjects.Container {
  constructor(
    scene: Phaser.Scene,
    node: ResearchNodeLayout,
    selected: boolean,
    onClick: () => void,
    interactive = true,
    textResolution = 1,
    inputArea: LocalRectangle = { x: 0, y: 0, width: node.width, height: node.height },
  ) {
    super(scene, node.x, node.y);
    scene.add.existing(this);
    const singularity = isEndingResearchNode(node);
    const emphasis = createResearchNodeVisualEmphasis(node);
    const palette = singularity
      ? { fill: UI_THEME.color.chrome900, border: UI_THEME.color.chromeBorder, text: UI_THEME.text.onDark, symbol: UI_THEME.color.accentCyan }
      : node.status === 'completed'
        ? { fill: UI_THEME.color.success, border: UI_THEME.color.primary700, text: '#F5F9FC', symbol: 0xffffff }
        : node.status === 'active'
          ? { fill: UI_THEME.color.primarySoft, border: UI_THEME.color.accentCyan, text: UI_THEME.text.primary, symbol: UI_THEME.color.primary700 }
          : node.status === 'available'
            ? { fill: UI_THEME.color.surface100, border: UI_THEME.color.success, text: UI_THEME.text.body, symbol: UI_THEME.color.primary600 }
            : { fill: UI_THEME.color.surface200, border: UI_THEME.color.line, text: UI_THEME.text.muted, symbol: UI_THEME.color.locked };

    const background = scene.add.graphics();
    if (selected) {
      background.lineStyle(3, UI_THEME.color.accentCyan, 0.34);
      background.strokeRoundedRect(-node.width / 2 - 3, -node.height / 2 - 3, node.width + 6, node.height + 6, 12);
    }
    background.fillStyle(palette.fill, singularity || node.status === 'completed' ? 1 : emphasis.bodyAlpha);
    background.fillRoundedRect(-node.width / 2, -node.height / 2, node.width, node.height, 10);
    background.lineStyle(selected ? 2 : 1, selected ? UI_THEME.color.primary600 : palette.border, selected ? 1 : emphasis.borderAlpha);
    background.strokeRoundedRect(-node.width / 2, -node.height / 2, node.width, node.height, 10);
    if (emphasis.mainGateway && !singularity) {
      background.fillStyle(UI_THEME.color.accentCyan, 0.9);
      background.fillRoundedRect(-node.width / 2 + 10, -node.height / 2 + 3, node.width - 20, 3, 1.5);
    }

    const symbol = scene.add.graphics();
    symbol.lineStyle(1.4, palette.symbol, 1);
    const symbolX = -node.width / 2 + 12;
    if (singularity) {
      symbol.beginPath();
      symbol.moveTo(symbolX + 2, -8);
      symbol.lineTo(symbolX - 4, 1);
      symbol.lineTo(symbolX + 1, 1);
      symbol.lineTo(symbolX - 2, 8);
      symbol.lineTo(symbolX + 6, -2);
      symbol.lineTo(symbolX + 1, -2);
      symbol.closePath();
      symbol.strokePath();
    } else if (node.status === 'completed') {
      symbol.lineBetween(symbolX - 5, 0, symbolX - 1, 5);
      symbol.lineBetween(symbolX - 1, 5, symbolX + 6, -5);
    } else if (node.status === 'locked') {
      symbol.strokeRoundedRect(symbolX - 5, -1, 10, 9, 2);
      symbol.beginPath();
      symbol.arc(symbolX, -1, 4, Math.PI, Math.PI * 2);
      symbol.strokePath();
    } else {
      symbol.strokeCircle(symbolX, 0, 5);
      if (node.status === 'active') symbol.fillStyle(palette.symbol, 1).fillCircle(symbolX, 0, 2);
    }

    symbol.setAlpha(emphasis.contentAlpha);
    const label = scene.add.text(-node.width / 2 + 23, 0, node.label, {
      fontFamily: UI_THEME.typography.fontFamily,
      fontSize: '11px',
      color: palette.text,
      fontStyle: selected ? 'bold' : 'normal',
      wordWrap: { width: node.width - 28 },
      align: 'left',
      lineSpacing: -1,
    }).setOrigin(0, 0.5)
      .setResolution(textResolution * RESEARCH_CANVAS_ZOOM.max)
      .setAlpha(emphasis.contentAlpha);
    const hitTarget = scene.add.rectangle(inputArea.x, inputArea.y, inputArea.width, inputArea.height, 0x000000, 0.001);
    if (interactive) {
      hitTarget.setInteractive({ useHandCursor: true });
      bindPointerClaimedAction(hitTarget, onClick, () => { playUiSound(scene, 'navigate'); });
    }
    this.add([background, symbol, label, hitTarget]);
  }
}
