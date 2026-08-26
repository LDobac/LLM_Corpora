import {
  resolveBridgeBayEmptySeatLayers,
  type ParsedBridgeBayRuntimePackage,
} from '../game/assets/BridgeBayRuntimePackage';
import type { RuntimeAssetResolution } from '../game/assets/RuntimeAssetContract';
import {
  resolveFacilityTileAtlasFrameName,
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
  resolvePlaceableRackForegroundProjection,
  resolvePlaceableProjection,
  resolveServerAssetProjection,
  type CharacterAnimationDirection,
  type CharacterAnimationState,
  type VisualProductionPackage,
} from '../game/assets/VisualProductionPackage';
import type { RuntimeItemAtlasPackage } from '../game/assets/RuntimeItemAtlasPackage';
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
  readonly itemAtlas: RuntimeItemAtlasPackage | null;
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
    ...fitRepresentations((['floor-a', 'rear-corner'] as const).map((frame) => ({
      textureKey: projection.representation.textureKey,
      displayScale: projection.displayScale,
      dimensions: [
        runtimePackage.projection.framePixels1x[0] * projection.representation.pixelScale,
        runtimePackage.projection.framePixels1x[1] * projection.representation.pixelScale,
      ] as const,
      frame: resolveFacilityTileAtlasFrameName(projection.representation, frame),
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
  if (runtimePackage === null || runtimePackages.itemAtlas === null || runtimePackage.serverAssetsByVisualKey[visualKey] === undefined) return null;
  const projection = resolveServerAssetProjection(runtimePackage, visualKey, resolution, runtimePackages.itemAtlas);
  return fitRepresentations([{
    textureKey: projection.runtimeFrame!.textureKey,
    frame: projection.runtimeFrame!.frameName,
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
    if (runtimePackages.researchSeat === null || runtimePackages.itemAtlas === null) return null;
    const layers = resolveBridgeBayEmptySeatLayers(runtimePackages.researchSeat, resolution, 'o000', runtimePackages.itemAtlas);
    return fitRepresentations(layers.map((layer) => ({
      textureKey: layer.runtimeFrame!.textureKey,
      frame: layer.runtimeFrame!.frameName,
      displayScale: layer.displayScale,
      dimensions: layer.representation.dimensions,
    })), bounds);
  }

  if (runtimePackages.personalPcDesk?.visualKey === visualKey && runtimePackages.itemAtlas !== null) {
    const layers = resolvePersonalPcDeskComposition(runtimePackages.personalPcDesk, resolution, runtimePackages.itemAtlas);
    return fitRepresentations([layers.staticLayer, layers.chairInLayer].map((layer) => ({
      textureKey: layer.runtimeFrame!.textureKey,
      frame: layer.runtimeFrame!.frameName,
      displayScale: layer.displayScale,
      dimensions: layer.dimensions,
    })), bounds);
  }

  if (runtimePackages.standalone?.byVisualKey[visualKey] !== undefined && runtimePackages.itemAtlas !== null) {
    const projection = resolveStandaloneRuntimeProjection(runtimePackages.standalone, visualKey, 'o000', resolution, runtimePackages.itemAtlas);
    const representations = [{
      textureKey: projection.runtimeFrame!.textureKey,
      frame: projection.runtimeFrame!.frameName,
      displayScale: projection.displayScale,
      dimensions: projection.representation.dimensions,
    }];
    if (runtimePackages.standalone.byVisualKey[visualKey]!.manifest.foregroundRepresentations.length > 0) {
      const foreground = resolveStandaloneRackForegroundProjection(runtimePackages.standalone, visualKey, 'o000', resolution, runtimePackages.itemAtlas);
      representations.push({
        textureKey: foreground.runtimeFrame!.textureKey,
        frame: foreground.runtimeFrame!.frameName,
        displayScale: foreground.displayScale,
        dimensions: foreground.representation.dimensions,
      });
    }
    return fitRepresentations(representations, bounds);
  }

  const production = runtimePackages.visualProduction;
  if (production?.placeablesByVisualKey[visualKey] !== undefined && runtimePackages.itemAtlas !== null) {
    const projection = resolvePlaceableProjection(production, visualKey, 'o000', resolution, runtimePackages.itemAtlas);
    const representations = [{
      textureKey: projection.runtimeFrame!.textureKey,
      frame: projection.runtimeFrame!.frameName,
      displayScale: projection.displayScale,
      dimensions: projection.representation.dimensions,
    }];
    if (projection.orientation.foregroundRepresentations !== undefined) {
      const foreground = resolvePlaceableRackForegroundProjection(production, visualKey, 'o000', resolution, runtimePackages.itemAtlas);
      representations.push({
        textureKey: foreground.runtimeFrame!.textureKey,
        frame: foreground.runtimeFrame!.frameName,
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
  _role: CharacterCardPreviewRole,
  stableIdentity: string,
  bounds: UiAssetPreviewBounds,
): UiAssetPreview | null {
  if (runtimePackages.characterThumbnails !== null && runtimePackages.characterThumbnails !== undefined) {
    try {
      const thumbnail = resolveCharacterThumbnail(runtimePackages.characterThumbnails, stableIdentity);
      return fitRepresentations([{
        textureKey: thumbnail.textureKey,
        frame: thumbnail.frameName,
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
        ...fitRepresentations([{
          textureKey: frame.key,
          frame: frame.frame,
          displayScale: frame.displayScale,
          dimensions: frame.dimensions,
        }], bounds),
        state: 'work',
        direction: 'right',
      };
    } catch {
      // Founder and legacy IDs intentionally fall through to the shared sheet.
    }
  }
  return null;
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
