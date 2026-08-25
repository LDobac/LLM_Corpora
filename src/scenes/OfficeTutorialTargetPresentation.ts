export interface LogicalScreenRectangle {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface WorldRectangle {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

interface AnchoredVisibleWorldRectangleInput {
  readonly worldAnchor: { readonly x: number; readonly y: number };
  readonly pixelAuthoritativeOrigin1x: readonly [number, number];
  readonly visibleBoundsPixels1x: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
}

interface WorldToLogicalScreenProjectionInput {
  readonly worldRectangles: readonly WorldRectangle[];
  readonly camera: {
    readonly scrollX: number;
    readonly scrollY: number;
    readonly width: number;
    readonly height: number;
    readonly zoom: number;
  };
  readonly renderScale: number;
}

interface StarterRackTutorialTargetInput {
  readonly racks: readonly {
    readonly itemId: string;
    readonly definitionId: string;
  }[];
  readonly starterRackDefinitionId: string;
  readonly getPlacedItemLogicalScreenBounds: (itemId: string) => LogicalScreenRectangle | null;
}

/** Converts authored visible-pixel bounds into the placed image's resolution-independent world bounds. */
export function createAnchoredVisibleWorldRectangle(
  input: AnchoredVisibleWorldRectangleInput,
): WorldRectangle {
  const left = input.worldAnchor.x
    + input.visibleBoundsPixels1x.x
    - input.pixelAuthoritativeOrigin1x[0];
  const top = input.worldAnchor.y
    + input.visibleBoundsPixels1x.y
    - input.pixelAuthoritativeOrigin1x[1];
  return {
    left,
    top,
    right: left + input.visibleBoundsPixels1x.width,
    bottom: top + input.visibleBoundsPixels1x.height,
  };
}

/** Projects world bounds from stable camera fields, including before Phaser's first pre-render matrix update. */
export function projectWorldRectanglesToLogicalScreen(
  input: WorldToLogicalScreenProjectionInput,
): LogicalScreenRectangle {
  if (input.worldRectangles.length === 0) {
    throw new Error('Cannot project an empty collection of office world rectangles.');
  }
  if (!Number.isFinite(input.renderScale) || input.renderScale <= 0) {
    throw new Error('Cannot project office world rectangles through an invalid render scale.');
  }
  const cameraValues = [
    input.camera.scrollX,
    input.camera.scrollY,
    input.camera.width,
    input.camera.height,
    input.camera.zoom,
  ];
  if (!cameraValues.every(Number.isFinite)
    || input.camera.width <= 0
    || input.camera.height <= 0
    || input.camera.zoom <= 0) {
    throw new Error('Cannot project office world rectangles through an invalid camera transform.');
  }

  const renderCenter = { x: input.camera.width / 2, y: input.camera.height / 2 };
  const cameraWorldCenter = {
    x: input.camera.scrollX + renderCenter.x,
    y: input.camera.scrollY + renderCenter.y,
  };
  const projectedPoints = input.worldRectangles.flatMap((rectangle) => {
    if (
      ![rectangle.left, rectangle.top, rectangle.right, rectangle.bottom].every(Number.isFinite)
      || rectangle.right < rectangle.left
      || rectangle.bottom < rectangle.top
    ) {
      throw new Error('Cannot project invalid office world rectangle bounds.');
    }
    return [
      { x: rectangle.left, y: rectangle.top },
      { x: rectangle.right, y: rectangle.top },
      { x: rectangle.right, y: rectangle.bottom },
      { x: rectangle.left, y: rectangle.bottom },
    ].map((worldPoint) => ({
      x: (renderCenter.x + (worldPoint.x - cameraWorldCenter.x) * input.camera.zoom) / input.renderScale,
      y: (renderCenter.y + (worldPoint.y - cameraWorldCenter.y) * input.camera.zoom) / input.renderScale,
    }));
  });
  const left = Math.min(...projectedPoints.map((point) => point.x));
  const top = Math.min(...projectedPoints.map((point) => point.y));
  const right = Math.max(...projectedPoints.map((point) => point.x));
  const bottom = Math.max(...projectedPoints.map((point) => point.y));
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/** Resolves the starter-rack projection used by the server purchase/install tutorial. */
export function resolveStarterRackTutorialTarget(
  input: StarterRackTutorialTargetInput,
): LogicalScreenRectangle {
  const starterRack = input.racks.find((rack) => rack.definitionId === input.starterRackDefinitionId);
  if (starterRack === undefined) {
    throw new Error(
      `Tutorial starter rack definition '${input.starterRackDefinitionId}' has no matching rack in the server display model.`,
    );
  }
  const bounds = input.getPlacedItemLogicalScreenBounds(starterRack.itemId);
  if (bounds === null) {
    throw new Error(
      `Tutorial starter rack item '${starterRack.itemId}' has no rendered projection in the active office scene.`,
    );
  }
  return bounds;
}
