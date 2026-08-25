import Phaser from 'phaser';
import { MINIMUM_READABLE_FONT_SIZE } from '../game/RuntimeRenderQuality';
import {
  RESEARCH_CANVAS_ZOOM,
  createResearchNodeEffectBadges,
  createResearchNodeVisualEmphasis,
  isEndingResearchNode,
  type ResearchNodeLayout,
} from './ResearchOverlayPresentation';
import { UI_THEME } from './UiTheme';
import { drawResearchEffectSymbol, getResearchEffectPalette } from './ResearchEffectVisual';
import type { LocalRectangle } from './ViewportClipping';
import { bindPointerClaimedAction } from './PointerClaimedAction';
import { playUiSound } from './UiSound';

const RESEARCH_EFFECT_BADGE_LAYOUT = Object.freeze({
  height: 20,
  gap: 3,
  rightInset: 6,
  nodeOverlap: 3,
  horizontalPadding: 6,
  iconSize: 9,
  iconGap: 3,
  fontSize: MINIMUM_READABLE_FONT_SIZE,
});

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
    const effectBadges = createResearchNodeEffectBadges(node);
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

    const statusSymbol = scene.add.graphics();
    statusSymbol.lineStyle(1.4, palette.symbol, 1);
    const symbolX = -node.width / 2 + 12;
    if (singularity) {
      statusSymbol.beginPath();
      statusSymbol.moveTo(symbolX + 2, -8);
      statusSymbol.lineTo(symbolX - 4, 1);
      statusSymbol.lineTo(symbolX + 1, 1);
      statusSymbol.lineTo(symbolX - 2, 8);
      statusSymbol.lineTo(symbolX + 6, -2);
      statusSymbol.lineTo(symbolX + 1, -2);
      statusSymbol.closePath();
      statusSymbol.strokePath();
    } else if (node.status === 'completed') {
      statusSymbol.lineBetween(symbolX - 5, 0, symbolX - 1, 5);
      statusSymbol.lineBetween(symbolX - 1, 5, symbolX + 6, -5);
    } else if (node.status === 'locked') {
      statusSymbol.strokeRoundedRect(symbolX - 5, -1, 10, 9, 2);
      statusSymbol.beginPath();
      statusSymbol.arc(symbolX, -1, 4, Math.PI, Math.PI * 2);
      statusSymbol.strokePath();
    } else {
      statusSymbol.strokeCircle(symbolX, 0, 5);
      if (node.status === 'active') statusSymbol.fillStyle(palette.symbol, 1).fillCircle(symbolX, 0, 2);
    }

    statusSymbol.setAlpha(emphasis.contentAlpha);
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
    const effectGraphics = scene.add.graphics();
    const effectLabels: Phaser.GameObjects.Text[] = [];
    const effectAlpha = emphasis.contentAlpha * (node.status === 'locked' ? 0.62 : node.status === 'completed' ? 0.84 : 0.96);
    effectGraphics.setAlpha(effectAlpha);
    let badgeRight = node.width / 2 - RESEARCH_EFFECT_BADGE_LAYOUT.rightInset;
    for (const badge of effectBadges) {
      const effectPalette = getResearchEffectPalette(badge.kind);
      const badgeLabel = scene.add.text(0, 0, badge.displayLabel, {
        fontFamily: UI_THEME.typography.fontFamily,
        fontSize: `${RESEARCH_EFFECT_BADGE_LAYOUT.fontSize}px`,
        color: effectPalette.text,
        fontStyle: 'bold',
      }).setOrigin(0, 0.5)
        .setResolution(textResolution * RESEARCH_CANVAS_ZOOM.max)
        .setAlpha(effectAlpha);
      const badgeWidth = Math.ceil(
        RESEARCH_EFFECT_BADGE_LAYOUT.horizontalPadding * 2
        + RESEARCH_EFFECT_BADGE_LAYOUT.iconSize
        + RESEARCH_EFFECT_BADGE_LAYOUT.iconGap
        + badgeLabel.width,
      );
      const badgeLeft = badgeRight - badgeWidth;
      const badgeTop = node.height / 2 - RESEARCH_EFFECT_BADGE_LAYOUT.nodeOverlap;
      effectGraphics.fillStyle(effectPalette.fill, 1)
        .fillRoundedRect(badgeLeft, badgeTop, badgeWidth, RESEARCH_EFFECT_BADGE_LAYOUT.height, RESEARCH_EFFECT_BADGE_LAYOUT.height / 2);
      drawResearchEffectSymbol(
        effectGraphics,
        badge.kind,
        badgeLeft + RESEARCH_EFFECT_BADGE_LAYOUT.horizontalPadding + RESEARCH_EFFECT_BADGE_LAYOUT.iconSize / 2,
        badgeTop + RESEARCH_EFFECT_BADGE_LAYOUT.height / 2,
        effectPalette.symbol,
      );
      badgeLabel.setPosition(
        badgeLeft + RESEARCH_EFFECT_BADGE_LAYOUT.horizontalPadding + RESEARCH_EFFECT_BADGE_LAYOUT.iconSize + RESEARCH_EFFECT_BADGE_LAYOUT.iconGap,
        badgeTop + RESEARCH_EFFECT_BADGE_LAYOUT.height / 2,
      );
      effectLabels.push(badgeLabel);
      badgeRight = badgeLeft - RESEARCH_EFFECT_BADGE_LAYOUT.gap;
    }
    const hitTarget = scene.add.rectangle(inputArea.x, inputArea.y, inputArea.width, inputArea.height, 0x000000, 0.001);
    if (interactive) {
      hitTarget.setInteractive({ useHandCursor: true });
      bindPointerClaimedAction(hitTarget, onClick, () => { playUiSound(scene, 'navigate'); });
    }
    this.add([background, statusSymbol, label, effectGraphics, ...effectLabels, hitTarget]);
  }
}
