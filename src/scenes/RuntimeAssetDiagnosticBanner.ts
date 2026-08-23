import { readRuntimeAssetDiagnostic } from '../game/assets/RuntimeAssetDiagnostic';
import { UI_THEME } from '../ui/UiTheme';

interface BannerText {
  setOrigin(x: number, y?: number): unknown;
}

export function addRuntimeAssetDiagnosticBanner(
  scene: {
    add: {
      rectangle(x: number, y: number, width: number, height: number, color: number, alpha: number): unknown;
      text(x: number, y: number, value: string, style: Record<string, unknown>): BannerText;
    };
  },
  root: { add(child: unknown): unknown },
  registry: { get(key: string): unknown },
  width: number,
  height: number,
): boolean {
  const diagnostic = readRuntimeAssetDiagnostic(registry);
  if (diagnostic === null) return false;
  root.add(scene.add.rectangle(width / 2, height - 28, width - 32, 38, 0x4d1722, 0.96));
  const label = scene.add.text(width / 2, height - 28, diagnostic, {
    fontFamily: UI_THEME.typography.fontFamily, fontSize: '13px', color: '#ffbdc6', align: 'center',
  });
  label.setOrigin(0.5);
  root.add(label);
  return true;
}
