import { ISOMETRIC_PROJECTION, type IsoPoint } from './IsometricGeometry';

export const OFFICE_CAMERA_FRAME_CONFIG = {
  safeInsets: { left: 40, top: 82, right: 40, bottom: 84 },
  wallRise: 220,
  sideObjectMargin: 72,
  frontObjectMargin: 72,
  fitRatio: 0.96,
  minimumZoom: 0.36,
  maximumZoom: 1.12,
  panSlackViewportRatio: 0.55,
} as const;

export interface OfficeCameraFrameInput {
  readonly footprint: { readonly width: number; readonly height: number };
  readonly floorOrigin: IsoPoint;
  readonly viewport: { readonly width: number; readonly height: number };
  readonly shell?: {
    readonly width: number;
    readonly height: number;
    readonly origin: IsoPoint;
  };
}

export interface OfficeCameraFrame {
  readonly zoom: number;
  readonly focus: IsoPoint;
  readonly scroll: IsoPoint;
  readonly contentBounds: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
  readonly cameraBounds: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
}

export function shouldFrameFacility(previousFacilityId: string | null, nextFacilityId: string): boolean {
  return previousFacilityId !== nextFacilityId;
}

export function createOfficeCameraFocusScroll(
  target: IsoPoint,
  zoom: number,
  viewport: { readonly width: number; readonly height: number },
): IsoPoint {
  const { safeInsets } = OFFICE_CAMERA_FRAME_CONFIG;
  const availableWidth = viewport.width - safeInsets.left - safeInsets.right;
  const availableHeight = viewport.height - safeInsets.top - safeInsets.bottom;
  const safeCenter = {
    x: safeInsets.left + availableWidth / 2,
    y: safeInsets.top + availableHeight / 2,
  };
  const viewportCenter = { x: viewport.width / 2, y: viewport.height / 2 };
  return {
    x: target.x - viewportCenter.x - (safeCenter.x - viewportCenter.x) / zoom,
    y: target.y - viewportCenter.y - (safeCenter.y - viewportCenter.y) / zoom,
  };
}

/** Fits both the runtime diamond and the upward-rising shell into the unobscured play area. */
export function createOfficeCameraFrame(input: OfficeCameraFrameInput): OfficeCameraFrame {
  const { safeInsets } = OFFICE_CAMERA_FRAME_CONFIG;
  const halfTileWidth = ISOMETRIC_PROJECTION.tileWidth / 2;
  const halfTileHeight = ISOMETRIC_PROJECTION.tileHeight / 2;
  const floorBounds = {
    x: input.floorOrigin.x - input.footprint.height * halfTileWidth,
    y: input.floorOrigin.y - halfTileHeight,
    width: (input.footprint.width + input.footprint.height) * halfTileWidth,
    height: (input.footprint.width + input.footprint.height) * halfTileHeight,
  };
  const paddedFloorBounds = {
    x: floorBounds.x - OFFICE_CAMERA_FRAME_CONFIG.sideObjectMargin,
    y: floorBounds.y - OFFICE_CAMERA_FRAME_CONFIG.wallRise,
    width: floorBounds.width + OFFICE_CAMERA_FRAME_CONFIG.sideObjectMargin * 2,
    height: floorBounds.height + OFFICE_CAMERA_FRAME_CONFIG.wallRise + OFFICE_CAMERA_FRAME_CONFIG.frontObjectMargin,
  };
  const shellBounds = input.shell === undefined ? null : {
    x: input.floorOrigin.x - input.shell.origin.x,
    y: input.floorOrigin.y - input.shell.origin.y,
    width: input.shell.width,
    height: input.shell.height,
  };
  const contentBounds = shellBounds === null ? paddedFloorBounds : unionBounds(paddedFloorBounds, shellBounds);
  const availableWidth = input.viewport.width - safeInsets.left - safeInsets.right;
  const availableHeight = input.viewport.height - safeInsets.top - safeInsets.bottom;
  const fitZoom = Math.min(availableWidth / contentBounds.width, availableHeight / contentBounds.height) * OFFICE_CAMERA_FRAME_CONFIG.fitRatio;
  const zoom = clamp(fitZoom, OFFICE_CAMERA_FRAME_CONFIG.minimumZoom, OFFICE_CAMERA_FRAME_CONFIG.maximumZoom);
  const focus = {
    x: contentBounds.x + contentBounds.width / 2,
    y: contentBounds.y + contentBounds.height / 2,
  };
  const safeCenter = {
    x: safeInsets.left + availableWidth / 2,
    y: safeInsets.top + availableHeight / 2,
  };
  const viewportCenter = {
    x: input.viewport.width / 2,
    y: input.viewport.height / 2,
  };
  const scroll = {
    x: focus.x - viewportCenter.x - (safeCenter.x - viewportCenter.x) / zoom,
    y: focus.y - viewportCenter.y - (safeCenter.y - viewportCenter.y) / zoom,
  };
  // Keep enough world slack for middle-drag even after the player wheels out to the interactive minimum.
  const viewportWorldWidth = input.viewport.width / OFFICE_CAMERA_FRAME_CONFIG.minimumZoom;
  const viewportWorldHeight = input.viewport.height / OFFICE_CAMERA_FRAME_CONFIG.minimumZoom;
  const horizontalSlack = viewportWorldWidth * OFFICE_CAMERA_FRAME_CONFIG.panSlackViewportRatio;
  const verticalSlack = viewportWorldHeight * OFFICE_CAMERA_FRAME_CONFIG.panSlackViewportRatio;
  const cameraBounds = {
    x: contentBounds.x - horizontalSlack,
    y: contentBounds.y - verticalSlack,
    width: contentBounds.width + horizontalSlack * 2,
    height: contentBounds.height + verticalSlack * 2,
  };
  return { zoom, focus, scroll, contentBounds, cameraBounds };
}

function unionBounds(
  left: { readonly x: number; readonly y: number; readonly width: number; readonly height: number },
  right: { readonly x: number; readonly y: number; readonly width: number; readonly height: number },
) {
  const x = Math.min(left.x, right.x);
  const y = Math.min(left.y, right.y);
  const farX = Math.max(left.x + left.width, right.x + right.width);
  const farY = Math.max(left.y + left.height, right.y + right.height);
  return { x, y, width: farX - x, height: farY - y };
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}
