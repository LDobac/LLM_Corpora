import { GAME_TEXT } from '../game/content/GameText';

export const SEATED_CHARACTER_HOVER_EVENT = 'seated-character-hover';
export const SEATED_CHARACTER_HOVER_CLEAR_EVENT = 'seated-character-hover-clear';

export const SEATED_CHARACTER_HOVER_LAYOUT = Object.freeze({
  panelWidth: 286,
  panelHeight: 118,
  characterGap: 12,
  viewportMargin: 12,
  thumbnailSize: 86,
});

export type SeatedCharacterHoverSource = {
  readonly kind: 'founder';
  readonly displayName: string;
  readonly appearanceProfileId: string;
  readonly researchPower: number;
} | {
  readonly kind: 'researcher';
  readonly displayName: string;
  readonly appearanceProfileId: string;
  readonly rank: number;
  readonly researchPower: number;
  readonly monthlySalary: number;
};

export interface SeatedCharacterHoverEventPayload {
  readonly source: SeatedCharacterHoverSource;
  readonly characterAnchor: { readonly x: number; readonly y: number };
}

export interface SeatedCharacterHoverPresentation {
  readonly panel: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
  readonly thumbnailTextureKey: string;
  readonly displayName: string;
  readonly roleLabel: string;
  readonly statLines: readonly string[];
}

export function createSeatedCharacterHoverPresentation(input: {
  readonly source: SeatedCharacterHoverSource;
  readonly thumbnailTextureKey: string;
  readonly characterAnchor: { readonly x: number; readonly y: number };
  readonly viewport: { readonly width: number; readonly height: number };
}): SeatedCharacterHoverPresentation {
  const layout = SEATED_CHARACTER_HOVER_LAYOUT;
  const preferredX = input.characterAnchor.x - layout.panelWidth / 2;
  const preferredY = input.characterAnchor.y - layout.panelHeight - layout.characterGap;
  const maximumX = Math.max(layout.viewportMargin, input.viewport.width - layout.panelWidth - layout.viewportMargin);
  const maximumY = Math.max(layout.viewportMargin, input.viewport.height - layout.panelHeight - layout.viewportMargin);
  const panel = {
    x: clamp(preferredX, layout.viewportMargin, maximumX),
    y: clamp(preferredY, layout.viewportMargin, maximumY),
    width: layout.panelWidth,
    height: layout.panelHeight,
  };
  const roleLabel = input.source.kind === 'founder' ? '' : GAME_TEXT.staff.researcherRole(input.source.rank);
  const statLines = input.source.kind === 'founder'
    ? [GAME_TEXT.staff.researchPower(input.source.researchPower)]
    : [GAME_TEXT.staff.researchPower(input.source.researchPower), GAME_TEXT.staff.monthlySalary(input.source.monthlySalary)];
  return {
    panel,
    thumbnailTextureKey: input.thumbnailTextureKey,
    displayName: input.source.displayName,
    roleLabel,
    statLines,
  };
}

export function projectCharacterAnchorToScreen(input: {
  readonly worldAnchor: { readonly x: number; readonly y: number };
  readonly screenWorldOrigin: { readonly x: number; readonly y: number };
  readonly screenWorldXAxis: { readonly x: number; readonly y: number };
  readonly screenWorldYAxis: { readonly x: number; readonly y: number };
  readonly renderScale: number;
}): { readonly x: number; readonly y: number } {
  const xBasis = {
    x: input.screenWorldXAxis.x - input.screenWorldOrigin.x,
    y: input.screenWorldXAxis.y - input.screenWorldOrigin.y,
  };
  const yBasis = {
    x: input.screenWorldYAxis.x - input.screenWorldOrigin.x,
    y: input.screenWorldYAxis.y - input.screenWorldOrigin.y,
  };
  const worldDelta = {
    x: input.worldAnchor.x - input.screenWorldOrigin.x,
    y: input.worldAnchor.y - input.screenWorldOrigin.y,
  };
  const determinant = xBasis.x * yBasis.y - xBasis.y * yBasis.x;
  if (determinant === 0 || input.renderScale <= 0) throw new Error('Cannot project character anchor through an invalid camera transform.');
  const renderX = (worldDelta.x * yBasis.y - worldDelta.y * yBasis.x) / determinant;
  const renderY = (xBasis.x * worldDelta.y - xBasis.y * worldDelta.x) / determinant;
  return {
    x: renderX / input.renderScale,
    y: renderY / input.renderScale,
  };
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(Math.max(value, minimum), maximum);
}
