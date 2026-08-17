import { UI_THEME } from './UiTheme';

export type OverlaySurfaceTone = 'chrome' | 'workspace';

/** Common in-game chrome and opened workspaces intentionally share one white-theme surface family. */
export function getOverlaySurfacePresentation(_tone: OverlaySurfaceTone) {
  return {
    fill: UI_THEME.color.surface100,
    border: UI_THEME.color.surface300,
    alpha: UI_THEME.alpha.workspace,
    borderAlpha: 0.86,
    shadowAlpha: 0.18,
  } as const;
}
