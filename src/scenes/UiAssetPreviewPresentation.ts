import {
  resolveBridgeBayEmptySeatLayers,
  type ParsedBridgeBayRuntimePackage,
} from '../game/assets/BridgeBayRuntimePackage';
import type { RuntimeAssetResolution } from '../game/assets/RuntimeAssetContract';
import {
  resolveFacilityTileAtlasProjection,
  type FacilityTileAtlasPackage,
} from '../game/assets/FacilityTileAtlasPackage';
import type {
  FacilityBackgroundGradient,
  FacilitySelectorIconId,
} from '../game/domain/Facilities';
import {
  resolveStandaloneRackForegroundProjection,
  resolveStandaloneRuntimeProjection,
  type ParsedStandaloneRuntimePackages,
} from '../game/assets/StandaloneRuntimePackages';
import {
  resolvePersonalPcDeskComposition,
  type PersonalPcDeskPackage,
} from '../game/assets/PersonalPcDeskPackage';
import {
  resolveCharacterProjection,
  resolvePlaceableRackForegroundProjection,
  resolvePlaceableProjection,
  resolveServerAssetProjection,
  type CharacterAnimationDirection,
  type CharacterAnimationState,
  type VisualProductionPackage,
} from '../game/assets/VisualProductionPackage';
import {
  resolveCharacterAppearanceResearchSeatClip,
  type CharacterAppearanceResearchSeatPackage,
} from '../game/assets/CharacterAppearanceResearchSeatPackage';
import {
  resolveCharacterThumbnail,
  type CharacterThumbnailPackage,
} from '../game/assets/CharacterThumbnailPackage';

export interface UiAssetPreviewBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface UiAssetPreview {
  readonly layers: readonly UiAssetPreviewLayer[];
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly displayWidth: number;
  readonly displayHeight: number;
  readonly frame?: number;
  readonly state?: CharacterAnimationState;
  readonly direction?: CharacterAnimationDirection;
  readonly facilityTheme?: FacilityCardPreviewTheme;
}

export interface FacilityCardPreviewSource {
  readonly visualKey: string;
  readonly selectorIcon: FacilitySelectorIconId;
  readonly backgroundGradient: FacilityBackgroundGradient;
}

export interface FacilityCardPreviewTheme {
  readonly gradient: FacilityBackgroundGradient;
  readonly icon: {
    readonly id: FacilitySelectorIconId;
    readonly centerX: number;
    readonly centerY: number;
    readonly size: number;
    readonly backdropRadius: number;
  };
}

export const FACILITY_CARD_PREVIEW_THEME_STYLE = {
  iconCenterInset: 15,
  iconSize: 16,
  iconBackdropRadius: 12,
  iconBackdropColor: 0x0b1720,
  iconBackdropAlpha: 0.46,
  iconBackdropBorderAlpha: 0.24,
} as const;

export interface UiAssetPreviewLayer {
  readonly textureKey: string;
  readonly frame?: number | string;
}

export interface UiAssetPreviewPackages {
  readonly facilityTiles: FacilityTileAtlasPackage | null;
  readonly visualProduction: VisualProductionPackage | null;
  readonly researchSeat: ParsedBridgeBayRuntimePackage | null;
  readonly standalone: ParsedStandaloneRuntimePackages | null;
  readonly personalPcDesk: PersonalPcDeskPackage | null;
  readonly researchSeatAppearances?: CharacterAppearanceResearchSeatPackage | null;
  readonly characterThumbnails?: CharacterThumbnailPackage | null;
}

export type EquipmentPreviewComposition = 'auto' | 'research-seat-empty';

export type CharacterCardPreviewRole = 'candidate' | 'researcher-assigned' | 'researcher-unassigned';

export function createFacilityCardPreview(
  runtimePackages: UiAssetPreviewPackages,
  source: FacilityCardPreviewSource,
  resolution: RuntimeAssetResolution,
  bounds: UiAssetPreviewBounds,
): UiAssetPreview | null {
  const runtimePackage = runtimePackages.facilityTiles;
  if (runtimePackage === null || runtimePackage.atlasesByVisualKey[source.visualKey as keyof typeof runtimePackage.atlasesByVisualKey] === undefined) return null;
  const projection = resolveFacilityTileAtlasProjection(runtimePackage, source.visualKey, resolution);
  return {
    ...fitRepresentations(['floor-a', 'rear-corner'].map((frame) => ({
      textureKey: projection.representation.textureKey,
      displayScale: projection.displayScale,
      dimensions: [
        runtimePackage.projection.framePixels1x[0] * projection.representation.pixelScale,
        runtimePackage.projection.framePixels1x[1] * projection.representation.pixelScale,
      ] as const,
      frame,
    })), bounds),
    facilityTheme: {
      gradient: source.backgroundGradient,
      icon: {
        id: source.selectorIcon,
        centerX: bounds.x + FACILITY_CARD_PREVIEW_THEME_STYLE.iconCenterInset,
        centerY: bounds.y + FACILITY_CARD_PREVIEW_THEME_STYLE.iconCenterInset,
        size: FACILITY_CARD_PREVIEW_THEME_STYLE.iconSize,
        backdropRadius: FACILITY_CARD_PREVIEW_THEME_STYLE.iconBackdropRadius,
      },
    },
  };
}

export function createRackCardPreview(
  runtimePackages: UiAssetPreviewPackages,
  visualKey: string,
  resolution: RuntimeAssetResolution,
  bounds: UiAssetPreviewBounds,
): UiAssetPreview | null {
  return createEquipmentCardPreview(runtimePackages, visualKey, resolution, bounds);
}

export function createServerCardPreview(
  runtimePackages: UiAssetPreviewPackages,
  visualKey: string,
  resolution: RuntimeAssetResolution,
  bounds: UiAssetPreviewBounds,
): UiAssetPreview | null {
  const runtimePackage = runtimePackages.visualProduction;
  if (runtimePackage === null || runtimePackage.serverAssetsByVisualKey[visualKey] === undefined) return null;
  const projection = resolveServerAssetProjection(runtimePackage, visualKey, resolution);
  return fitRepresentations([{
    textureKey: projection.representation.textureKey,
    displayScale: projection.displayScale,
    dimensions: projection.representation.dimensions,
  }], bounds);
}

export function createEquipmentCardPreview(
  runtimePackages: UiAssetPreviewPackages,
  visualKey: string,
  resolution: RuntimeAssetResolution,
  bounds: UiAssetPreviewBounds,
  composition: EquipmentPreviewComposition = 'auto',
): UiAssetPreview | null {
  if (composition === 'research-seat-empty') {
    if (runtimePackages.researchSeat === null) return null;
    const layers = resolveBridgeBayEmptySeatLayers(runtimePackages.researchSeat, resolution, 'o000');
    return fitRepresentations(layers.map((layer) => ({
      textureKey: layer.representation.texture_key,
      displayScale: layer.displayScale,
      dimensions: layer.representation.dimensions,
    })), bounds);
  }

  if (runtimePackages.personalPcDesk?.visualKey === visualKey) {
    const layers = resolvePersonalPcDeskComposition(runtimePackages.personalPcDesk, resolution);
    return fitRepresentations([layers.staticLayer, layers.chairInLayer].map((layer) => ({
      textureKey: layer.key,
      displayScale: layer.displayScale,
      dimensions: layer.dimensions,
    })), bounds);
  }

  if (runtimePackages.standalone?.byVisualKey[visualKey] !== undefined) {
    const projection = resolveStandaloneRuntimeProjection(runtimePackages.standalone, visualKey, 'o000', resolution);
    const representations = [{
      textureKey: projection.representation.texture_key,
      displayScale: projection.displayScale,
      dimensions: projection.representation.dimensions,
    }];
    if (runtimePackages.standalone.byVisualKey[visualKey]!.manifest.foregroundRepresentations.length > 0) {
      const foreground = resolveStandaloneRackForegroundProjection(runtimePackages.standalone, visualKey, 'o000', resolution);
      representations.push({
        textureKey: foreground.representation.texture_key,
        displayScale: foreground.displayScale,
        dimensions: foreground.representation.dimensions,
      });
    }
    return fitRepresentations(representations, bounds);
  }

  const production = runtimePackages.visualProduction;
  if (production?.placeablesByVisualKey[visualKey] !== undefined) {
    const projection = resolvePlaceableProjection(production, visualKey, 'o000', resolution);
    const representations = [{
      textureKey: projection.representation.textureKey,
      displayScale: projection.displayScale,
      dimensions: projection.representation.dimensions,
    }];
    if (projection.orientation.foregroundRepresentations !== undefined) {
      const foreground = resolvePlaceableRackForegroundProjection(production, visualKey, 'o000', resolution);
      representations.push({
        textureKey: foreground.representation.textureKey,
        displayScale: foreground.displayScale,
        dimensions: foreground.representation.dimensions,
      });
    }
    return fitRepresentations(representations, bounds);
  }
  if (production?.serverAssetsByVisualKey[visualKey] !== undefined) {
    return createServerCardPreview(runtimePackages, visualKey, resolution, bounds);
  }
  return null;
}

export function createCharacterCardPreview(
  runtimePackages: UiAssetPreviewPackages,
  resolution: RuntimeAssetResolution,
  role: CharacterCardPreviewRole,
  stableIdentity: string,
  bounds: UiAssetPreviewBounds,
): UiAssetPreview | null {
  if (runtimePackages.characterThumbnails !== null && runtimePackages.characterThumbnails !== undefined) {
    try {
      const thumbnail = resolveCharacterThumbnail(runtimePackages.characterThumbnails, stableIdentity);
      return fitRepresentations([{
        textureKey: thumbnail.textureKey,
        displayScale: 1,
        dimensions: thumbnail.dimensions,
      }], bounds);
    } catch {
      // Legacy identities intentionally fall through to the animated character packages.
    }
  }
  if (runtimePackages.researchSeatAppearances !== null && runtimePackages.researchSeatAppearances !== undefined) {
    try {
      const clip = resolveCharacterAppearanceResearchSeatClip(runtimePackages.researchSeatAppearances, stableIdentity, 'o000', resolution);
      const frame = clip.frames[0]!;
      return {
        ...fitRepresentations([{ textureKey: frame.key, displayScale: frame.displayScale, dimensions: frame.dimensions }], bounds),
        state: 'work',
        direction: 'right',
      };
    } catch {
      // Founder and legacy IDs intentionally fall through to the shared sheet.
    }
  }
  const runtimePackage = runtimePackages.visualProduction;
  if (runtimePackage === null) return null;
  const projection = resolveCharacterProjection(runtimePackage, resolution);
  const state: CharacterAnimationState = role === 'researcher-assigned' ? 'work' : 'idle';
  const direction: CharacterAnimationDirection = role === 'researcher-assigned' ? 'right' : 'front';
  const animation = projection.asset.animations.find((candidate) => candidate.state === state && candidate.direction === direction);
  if (animation === undefined || animation.frames.length === 0) return null;
  const frame = animation.frames[stableIndex(stableIdentity, animation.frames.length)]!;
  const frameDimensions = [
    projection.asset.framePixels1x[0] * projection.representation.pixelScale,
    projection.asset.framePixels1x[1] * projection.representation.pixelScale,
  ] as const;
  return {
    ...fitRepresentations([{
      textureKey: projection.representation.textureKey,
      displayScale: projection.displayScale,
      dimensions: frameDimensions,
      frame,
    }], bounds),
    frame,
    state,
    direction,
  };
}

interface PreviewRepresentation {
  readonly textureKey: string;
  readonly displayScale: number;
  readonly dimensions: readonly [number, number];
  readonly frame?: number | string;
}

function fitRepresentations(
  representations: readonly PreviewRepresentation[],
  bounds: UiAssetPreviewBounds,
): UiAssetPreview {
  const logicalWidth = Math.max(...representations.map((representation) => representation.dimensions[0] * representation.displayScale));
  const logicalHeight = Math.max(...representations.map((representation) => representation.dimensions[1] * representation.displayScale));
  const fitMultiplier = Math.min(1, bounds.width / logicalWidth, bounds.height / logicalHeight);
  return {
    layers: representations.map((representation) => ({
      textureKey: representation.textureKey,
      ...(representation.frame === undefined ? {} : { frame: representation.frame }),
    })),
    x: bounds.x + bounds.width / 2,
    y: bounds.y + bounds.height / 2,
    scale: representations[0]!.displayScale * fitMultiplier,
    displayWidth: logicalWidth * fitMultiplier,
    displayHeight: logicalHeight * fitMultiplier,
  };
}

function stableIndex(value: string, modulo: number): number {
  let hash = 2_166_136_261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16_777_619);
  }
  return (hash >>> 0) % modulo;
}
