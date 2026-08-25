import { describe, expect, it } from 'vitest';
import uiSceneSource from './UIScene.ts?raw';

function modelStatTooltipSource(): string {
  const start = uiSceneSource.indexOf('private createModelStatTooltip');
  const end = uiSceneSource.indexOf('private renderModelBlockLibrary', start);
  expect(start).toBeGreaterThanOrEqual(0);
  expect(end).toBeGreaterThan(start);
  return uiSceneSource.slice(start, end);
}

describe('UIScene model-stat tooltip integration', () => {
  it('renders the bright tooltip style and then applies text quality before attaching it', () => {
    const source = modelStatTooltipSource();
    const finalTextAddition = source.lastIndexOf('tooltip.add(this.add.text');
    const textQualityApplication = source.indexOf('this.applyRootTextQuality(tooltip)');
    const rootAttachment = source.indexOf('root.add(tooltip)');

    expect(source).toContain('const style = MODEL_STAT_TOOLTIP_STYLE');
    [
      'style.surface.fillColor',
      'style.surface.fillAlpha',
      'style.surface.borderColor',
      'style.title.color',
      'style.direction.color',
      'style.description.color',
    ].forEach((styleField) => expect(source).toContain(styleField));
    expect(source).not.toContain('fillStyle(0x0b1119');
    expect(finalTextAddition).toBeGreaterThanOrEqual(0);
    expect(textQualityApplication).toBeGreaterThan(finalTextAddition);
    expect(rootAttachment).toBeGreaterThan(textQualityApplication);
  });
});
