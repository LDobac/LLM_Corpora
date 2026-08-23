export interface ServerRackRectangle {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface ServerRackPoint {
  readonly x: number;
  readonly y: number;
}

export interface ServerRackInstalledRange {
  readonly serverItemId: string;
  readonly startU: number;
  readonly requiredU: number;
}

export const SERVER_RACK_FRONT_LAYOUT = {
  maximumSlotHeight: 44,
  minimumSlotHeightBeforeWrapping: 8,
  maximumColumnWidth: 220,
  minimumColumnWidthBeforeScaling: 72,
  columnGap: 8,
} as const;

export const SERVER_RACK_RIGHT_LIST_LAYOUT = {
  topPadding: 4,
  bottomPadding: 4,
  sectionHeaderHeight: 24,
  cardHeight: 60,
  sectionGap: 16,
  headerToCardGap: 6,
  cardGap: 8,
  scrollbarWidth: 4,
  scrollbarInset: 2,
  scrollbarContentGap: 10,
  minimumThumbHeight: 32,
  wheelStep: 72,
} as const;

const SERVER_RACK_POPUP_LAYOUT_METRICS = {
  chromeGap: 12,
  bodyTopOffset: 84,
  dividerOffsetX: 608,
  dividerBottomInset: 28,
  rackLeftOffset: 34,
  rackTopOffset: 114,
  rackWidth: 548,
  rackInspectorGap: 16,
  inspectorLeftOffset: 22,
  inspectorWidth: 572,
  inspectorHeight: 126,
  inspectorBottomInset: 34,
  rightListLeftGap: 16,
  rightListTopOffset: 98,
  rightListRightInset: 32,
  rightListBottomInset: 36,
} as const;

export interface ServerRackPopupLayout {
  readonly panel: ServerRackRectangle;
  readonly rackViewport: ServerRackRectangle;
  readonly inspector: ServerRackRectangle;
  readonly rightListViewport: ServerRackRectangle;
  readonly dividerX: number;
  readonly dividerBottom: number;
  readonly bodyTop: number;
}

export function createServerRackPopupLayout(input: {
  readonly statusBarBottom: number;
  readonly leftRailRight: number;
  readonly socialLauncherLeft: number;
  readonly socialLauncherTop: number;
}): ServerRackPopupLayout {
  if (![input.statusBarBottom, input.leftRailRight, input.socialLauncherLeft, input.socialLauncherTop]
    .every(Number.isFinite)) {
    throw new Error('Server rack popup chrome boundaries must be finite.');
  }

  const metrics = SERVER_RACK_POPUP_LAYOUT_METRICS;
  const panel = {
    x: input.leftRailRight + metrics.chromeGap,
    y: input.statusBarBottom + metrics.chromeGap,
    width: input.socialLauncherLeft - metrics.chromeGap - input.leftRailRight - metrics.chromeGap,
    height: input.socialLauncherTop - metrics.chromeGap - input.statusBarBottom - metrics.chromeGap,
  };
  assertRectangle(panel, 'server rack popup panel');

  const panelRight = panel.x + panel.width;
  const panelBottom = panel.y + panel.height;
  const dividerX = panel.x + metrics.dividerOffsetX;
  const bodyTop = panel.y + metrics.bodyTopOffset;
  const inspector = {
    x: panel.x + metrics.inspectorLeftOffset,
    y: panelBottom - metrics.inspectorBottomInset - metrics.inspectorHeight,
    width: metrics.inspectorWidth,
    height: metrics.inspectorHeight,
  };
  const rackViewport = {
    x: panel.x + metrics.rackLeftOffset,
    y: panel.y + metrics.rackTopOffset,
    width: metrics.rackWidth,
    height: inspector.y - metrics.rackInspectorGap - (panel.y + metrics.rackTopOffset),
  };
  const rightListViewport = {
    x: dividerX + metrics.rightListLeftGap,
    y: panel.y + metrics.rightListTopOffset,
    width: panelRight - metrics.rightListRightInset - (dividerX + metrics.rightListLeftGap),
    height: panelBottom - metrics.rightListBottomInset - (panel.y + metrics.rightListTopOffset),
  };
  assertRectangle(rackViewport, 'server rack viewport');
  assertRectangle(inspector, 'server rack inspector');
  assertRectangle(rightListViewport, 'server rack right list viewport');

  return {
    panel,
    rackViewport,
    inspector,
    rightListViewport,
    dividerX,
    dividerBottom: panelBottom - metrics.dividerBottomInset,
    bodyTop,
  };
}

export function getServerRackPopupOpenOverlayState(_input: {
  readonly socialFeedState: 'closed' | 'open';
  readonly socialFeedScrollOffset: number;
}): {
  readonly socialFeedState: 'closed';
  readonly socialFeedScrollOffset: 0;
} {
  return {
    socialFeedState: 'closed',
    socialFeedScrollOffset: 0,
  };
}

export function shouldRenderServerRackInspectorPanel(input: {
  readonly selectedServerItemId: string | null;
  readonly movingServerItemId: string | null;
}): boolean {
  return input.selectedServerItemId !== null || input.movingServerItemId !== null;
}

export function createServerRackPopupChromePresentation(input: {
  readonly title: string;
  readonly selectedServerItemId: string | null;
  readonly movingServerItemId: string | null;
}): {
  readonly title: string;
  readonly subtitle: null;
  readonly inspectorVisible: boolean;
} {
  return {
    title: input.title,
    subtitle: null,
    inspectorVisible: shouldRenderServerRackInspectorPanel(input),
  };
}

export interface ServerRackSlotLayout extends ServerRackRectangle {
  readonly u: number;
  readonly columnIndex: number;
  readonly rowIndex: number;
  readonly serverItemId: string | null;
}

export interface ServerRackColumnLayout extends ServerRackRectangle {
  readonly index: number;
  readonly startU: number;
  readonly endU: number;
}

export interface ServerRackServerFragmentLayout extends ServerRackRectangle {
  readonly columnIndex: number;
  readonly startU: number;
  readonly endU: number;
}

export interface ServerRackServerLayout {
  readonly serverItemId: string;
  readonly startU: number;
  readonly endU: number;
  readonly requiredU: number;
  readonly occupiedUs: readonly number[];
  readonly fragments: readonly ServerRackServerFragmentLayout[];
}

export interface ServerRackFrontLayout {
  readonly bounds: ServerRackRectangle;
  readonly rackBounds: ServerRackRectangle;
  readonly totalU: number;
  readonly slotHeight: number;
  readonly rowsPerColumn: number;
  readonly columns: readonly ServerRackColumnLayout[];
  readonly slots: readonly ServerRackSlotLayout[];
  readonly servers: readonly ServerRackServerLayout[];
}

export interface CreateServerRackFrontLayoutInput {
  readonly totalU: number;
  readonly bounds: ServerRackRectangle;
  readonly installedServers?: readonly ServerRackInstalledRange[];
}

export function createServerRackFrontLayout(input: CreateServerRackFrontLayoutInput): ServerRackFrontLayout {
  assertPositiveInteger(input.totalU, 'rack totalU');
  assertRectangle(input.bounds, 'rack layout bounds');

  const maximumRowsBeforeWrapping = Math.max(
    1,
    Math.floor(input.bounds.height / SERVER_RACK_FRONT_LAYOUT.minimumSlotHeightBeforeWrapping),
  );
  const columnsNeededBeforeScaling = Math.ceil(input.totalU / maximumRowsBeforeWrapping);
  const maximumColumnsBeforeHorizontalScaling = Math.max(1, Math.floor(
    (input.bounds.width + SERVER_RACK_FRONT_LAYOUT.columnGap)
      / (SERVER_RACK_FRONT_LAYOUT.minimumColumnWidthBeforeScaling + SERVER_RACK_FRONT_LAYOUT.columnGap),
  ));
  const columnCount = Math.max(1, Math.min(columnsNeededBeforeScaling, maximumColumnsBeforeHorizontalScaling));
  const rowsPerColumn = Math.ceil(input.totalU / columnCount);
  const slotHeight = Math.min(
    SERVER_RACK_FRONT_LAYOUT.maximumSlotHeight,
    input.bounds.height / rowsPerColumn,
  );
  const maximumRackWidth = columnCount * SERVER_RACK_FRONT_LAYOUT.maximumColumnWidth
    + (columnCount - 1) * SERVER_RACK_FRONT_LAYOUT.columnGap;
  const rackWidth = Math.min(input.bounds.width, maximumRackWidth);
  const columnWidth = (rackWidth - (columnCount - 1) * SERVER_RACK_FRONT_LAYOUT.columnGap) / columnCount;
  const rackHeight = rowsPerColumn * slotHeight;
  const rackX = input.bounds.x + (input.bounds.width - rackWidth) / 2;
  const rackY = input.bounds.y + input.bounds.height - rackHeight;
  const rackBottom = rackY + rackHeight;

  const columns: ServerRackColumnLayout[] = [];
  const emptySlots: Omit<ServerRackSlotLayout, 'serverItemId'>[] = [];
  for (let columnIndex = 0; columnIndex < columnCount; columnIndex += 1) {
    const startU = columnIndex * rowsPerColumn + 1;
    const endU = Math.min(input.totalU, startU + rowsPerColumn - 1);
    if (startU > input.totalU) break;
    const slotCount = endU - startU + 1;
    const x = rackX + columnIndex * (columnWidth + SERVER_RACK_FRONT_LAYOUT.columnGap);
    const columnY = rackBottom - slotCount * slotHeight;
    columns.push({
      index: columnIndex,
      startU,
      endU,
      x,
      y: columnY,
      width: columnWidth,
      height: slotCount * slotHeight,
    });
    for (let u = startU; u <= endU; u += 1) {
      const rowIndex = u - startU;
      emptySlots.push({
        u,
        columnIndex,
        rowIndex,
        x,
        y: rackBottom - (rowIndex + 1) * slotHeight,
        width: columnWidth,
        height: slotHeight,
      });
    }
  }

  const installedServers = input.installedServers ?? [];
  for (const installed of installedServers) {
    const validation = validateServerRackPlacement({
      totalU: input.totalU,
      startU: installed.startU,
      requiredU: installed.requiredU,
      installedServers,
      ignoreServerItemId: installed.serverItemId,
    });
    if (!validation.valid) {
      throw new Error(`Invalid installed server '${installed.serverItemId}' rack range: ${validation.reason}.`);
    }
  }

  const serverByU = new Map<number, string>();
  for (const installed of installedServers) {
    for (let u = installed.startU; u < installed.startU + installed.requiredU; u += 1) {
      serverByU.set(u, installed.serverItemId);
    }
  }
  const slots: ServerRackSlotLayout[] = emptySlots.map((slot) => ({
    ...slot,
    serverItemId: serverByU.get(slot.u) ?? null,
  }));
  const slotByU = new Map(slots.map((slot) => [slot.u, slot]));
  const servers = installedServers.map((installed): ServerRackServerLayout => {
    const endU = installed.startU + installed.requiredU - 1;
    const occupiedSlots = Array.from(
      { length: installed.requiredU },
      (_, index) => slotByU.get(installed.startU + index)!,
    );
    return {
      serverItemId: installed.serverItemId,
      startU: installed.startU,
      endU,
      requiredU: installed.requiredU,
      occupiedUs: occupiedSlots.map((slot) => slot.u),
      fragments: createServerFragments(occupiedSlots),
    };
  });

  return {
    bounds: input.bounds,
    rackBounds: { x: rackX, y: rackY, width: rackWidth, height: rackHeight },
    totalU: input.totalU,
    slotHeight,
    rowsPerColumn,
    columns,
    slots,
    servers,
  };
}

function createServerFragments(
  slots: readonly ServerRackSlotLayout[],
): readonly ServerRackServerFragmentLayout[] {
  const fragments: ServerRackServerFragmentLayout[] = [];
  for (const slot of slots) {
    const previous = fragments[fragments.length - 1];
    if (previous !== undefined
      && previous.columnIndex === slot.columnIndex
      && previous.endU + 1 === slot.u) {
      fragments[fragments.length - 1] = {
        ...previous,
        y: slot.y,
        height: previous.height + slot.height,
        endU: slot.u,
      };
      continue;
    }
    fragments.push({
      columnIndex: slot.columnIndex,
      startU: slot.u,
      endU: slot.u,
      x: slot.x,
      y: slot.y,
      width: slot.width,
      height: slot.height,
    });
  }
  return fragments;
}

export type ServerRackPlacementFailureReason =
  | 'invalid-rack-u'
  | 'invalid-start-u'
  | 'invalid-required-u'
  | 'out-of-rack'
  | 'overlap'
  | 'unchanged';

export type ServerRackPlacementValidation = {
  readonly valid: true;
  readonly startU: number;
  readonly endU: number;
} | {
  readonly valid: false;
  readonly reason: ServerRackPlacementFailureReason;
  readonly startU: number;
  readonly endU: number;
  readonly conflictingServerItemIds: readonly string[];
};

export interface ValidateServerRackPlacementInput {
  readonly totalU: number;
  readonly startU: number;
  readonly requiredU: number;
  readonly installedServers: readonly ServerRackInstalledRange[];
  readonly ignoreServerItemId?: string;
}

export function validateServerRackPlacement(
  input: ValidateServerRackPlacementInput,
): ServerRackPlacementValidation {
  const endU = input.startU + input.requiredU - 1;
  if (!isPositiveInteger(input.totalU)) return invalidPlacement('invalid-rack-u', input.startU, endU);
  if (!isPositiveInteger(input.startU)) return invalidPlacement('invalid-start-u', input.startU, endU);
  if (!isPositiveInteger(input.requiredU)) return invalidPlacement('invalid-required-u', input.startU, endU);
  if (endU > input.totalU) return invalidPlacement('out-of-rack', input.startU, endU);

  const conflictingServerItemIds = input.installedServers
    .filter((installed) => installed.serverItemId !== input.ignoreServerItemId)
    .filter((installed) => rangesOverlap(
      input.startU,
      endU,
      installed.startU,
      installed.startU + installed.requiredU - 1,
    ))
    .map((installed) => installed.serverItemId);
  if (conflictingServerItemIds.length > 0) {
    return { valid: false, reason: 'overlap', startU: input.startU, endU, conflictingServerItemIds };
  }
  return { valid: true, startU: input.startU, endU };
}

function invalidPlacement(
  reason: ServerRackPlacementFailureReason,
  startU: number,
  endU: number,
): ServerRackPlacementValidation {
  return { valid: false, reason, startU, endU, conflictingServerItemIds: [] };
}

export function getAvailableServerRackStartUs(
  totalU: number,
  requiredU: number,
  installedServers: readonly ServerRackInstalledRange[],
  ignoreServerItemId?: string,
): readonly number[] {
  if (!isPositiveInteger(totalU) || !isPositiveInteger(requiredU) || requiredU > totalU) return [];
  const starts: number[] = [];
  for (let startU = 1; startU <= totalU - requiredU + 1; startU += 1) {
    if (validateServerRackPlacement({
      totalU,
      startU,
      requiredU,
      installedServers,
      ignoreServerItemId,
    }).valid) starts.push(startU);
  }
  return starts;
}

export function getServerRackStartUAtPoint(
  layout: Pick<ServerRackFrontLayout, 'slots'>,
  point: ServerRackPoint,
): number | null {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return null;
  const slot = layout.slots.find((candidate) => point.x >= candidate.x
    && point.x < candidate.x + candidate.width
    && point.y >= candidate.y
    && point.y < candidate.y + candidate.height);
  return slot?.u ?? null;
}

export function getServerRackDropCandidate(input: {
  readonly layout: Pick<ServerRackFrontLayout, 'slots' | 'totalU'>;
  readonly point: ServerRackPoint;
  readonly requiredU: number;
  readonly installedServers: readonly ServerRackInstalledRange[];
  readonly ignoreServerItemId?: string;
  readonly currentStartU?: number;
}): ServerRackPlacementValidation | null {
  const startU = getServerRackStartUAtPoint(input.layout, input.point);
  if (startU === null) return null;
  if (input.currentStartU === startU) {
    return invalidPlacement('unchanged', startU, startU + input.requiredU - 1);
  }
  return validateServerRackPlacement({
    totalU: input.layout.totalU,
    startU,
    requiredU: input.requiredU,
    installedServers: input.installedServers,
    ignoreServerItemId: input.ignoreServerItemId,
  });
}

export type ServerRackRightListEntryKind = 'section-header' | 'owned-server' | 'purchase-option';

export interface ServerRackRightListLayoutEntryInput {
  readonly key: string;
  readonly kind: ServerRackRightListEntryKind;
}

export interface ServerRackRightListLayoutItem extends ServerRackRectangle {
  readonly key: string;
  readonly kind: ServerRackRightListEntryKind;
  readonly contentY: number;
  readonly visibleBounds: ServerRackRectangle | null;
}

export interface ServerRackRightListLayout {
  readonly viewport: ServerRackRectangle;
  readonly clip: ServerRackRectangle;
  readonly items: readonly ServerRackRightListLayoutItem[];
  readonly offset: number;
  readonly maxOffset: number;
  readonly contentHeight: number;
  readonly track: ServerRackRectangle | null;
  readonly thumb: ServerRackRectangle | null;
}

export function createServerRackRightListLayout(input: {
  readonly viewport: ServerRackRectangle;
  readonly entries: readonly ServerRackRightListLayoutEntryInput[];
  readonly requestedScrollOffset: number;
}): ServerRackRightListLayout {
  assertRectangle(input.viewport, 'server rack list viewport');
  assertUniqueEntryKeys(input.entries);

  const itemPositions: Array<ServerRackRightListLayoutEntryInput & {
    readonly contentY: number;
    readonly height: number;
  }> = [];
  let cursor = SERVER_RACK_RIGHT_LIST_LAYOUT.topPadding;
  input.entries.forEach((entry, index) => {
    const previous = input.entries[index - 1];
    if (previous !== undefined) cursor += entry.kind === 'section-header'
      ? SERVER_RACK_RIGHT_LIST_LAYOUT.sectionGap
      : previous.kind === 'section-header'
        ? SERVER_RACK_RIGHT_LIST_LAYOUT.headerToCardGap
        : SERVER_RACK_RIGHT_LIST_LAYOUT.cardGap;
    const height = entry.kind === 'section-header'
      ? SERVER_RACK_RIGHT_LIST_LAYOUT.sectionHeaderHeight
      : SERVER_RACK_RIGHT_LIST_LAYOUT.cardHeight;
    itemPositions.push({ ...entry, contentY: cursor, height });
    cursor += height;
  });
  const contentHeight = input.entries.length === 0
    ? 0
    : cursor + SERVER_RACK_RIGHT_LIST_LAYOUT.bottomPadding;
  const maxOffset = Math.max(0, contentHeight - input.viewport.height);
  const offset = clampScrollOffset(input.requestedScrollOffset, maxOffset);
  const itemWidth = input.viewport.width
    - SERVER_RACK_RIGHT_LIST_LAYOUT.scrollbarWidth
    - SERVER_RACK_RIGHT_LIST_LAYOUT.scrollbarInset
    - SERVER_RACK_RIGHT_LIST_LAYOUT.scrollbarContentGap;
  const items = itemPositions.map((entry): ServerRackRightListLayoutItem => {
    const bounds = {
      x: input.viewport.x,
      y: input.viewport.y + entry.contentY - offset,
      width: itemWidth,
      height: entry.height,
    };
    return {
      key: entry.key,
      kind: entry.kind,
      contentY: entry.contentY,
      ...bounds,
      visibleBounds: intersectRectangles(bounds, input.viewport),
    };
  });
  const track = maxOffset === 0 ? null : {
    x: input.viewport.x + input.viewport.width
      - SERVER_RACK_RIGHT_LIST_LAYOUT.scrollbarInset
      - SERVER_RACK_RIGHT_LIST_LAYOUT.scrollbarWidth,
    y: input.viewport.y,
    width: SERVER_RACK_RIGHT_LIST_LAYOUT.scrollbarWidth,
    height: input.viewport.height,
  };
  const thumbHeight = track === null ? 0 : Math.min(track.height, Math.max(
    SERVER_RACK_RIGHT_LIST_LAYOUT.minimumThumbHeight,
    track.height * input.viewport.height / contentHeight,
  ));
  const thumb = track === null ? null : {
    x: track.x,
    y: getServerRackListScrollThumbY(offset, maxOffset, track.y, track.height, thumbHeight),
    width: track.width,
    height: thumbHeight,
  };

  return {
    viewport: input.viewport,
    clip: input.viewport,
    items,
    offset,
    maxOffset,
    contentHeight,
    track,
    thumb,
  };
}

export function getServerRackListScrollOffsetAfterWheel(
  currentOffset: number,
  wheelDeltaY: number,
  maxOffset: number,
): number {
  const boundedCurrent = clampScrollOffset(currentOffset, maxOffset);
  if (!Number.isFinite(wheelDeltaY) || wheelDeltaY === 0) return boundedCurrent;
  return clampScrollOffset(
    boundedCurrent + Math.sign(wheelDeltaY) * SERVER_RACK_RIGHT_LIST_LAYOUT.wheelStep,
    maxOffset,
  );
}

export function getServerRackListScrollThumbY(
  offset: number,
  maxOffset: number,
  trackY: number,
  trackHeight: number,
  thumbHeight: number,
): number {
  if (maxOffset <= 0) return trackY;
  return trackY + clampScrollOffset(offset, maxOffset) / maxOffset * Math.max(0, trackHeight - thumbHeight);
}

export function getServerRackListScrollOffsetPreservingPurchaseAnchor(
  previous: ServerRackRightListLayout,
  next: ServerRackRightListLayout,
  purchaseDefinitionId: string,
): number {
  const key = `purchase:${purchaseDefinitionId}`;
  const previousAnchor = previous.items.find((item) => item.key === key);
  const nextAnchor = next.items.find((item) => item.key === key);
  if (previousAnchor === undefined || nextAnchor === undefined) {
    return clampScrollOffset(previous.offset, next.maxOffset);
  }
  const previousViewportRelativeY = previousAnchor.y - previous.viewport.y;
  return clampScrollOffset(nextAnchor.contentY - previousViewportRelativeY, next.maxOffset);
}

function getEntryHeight(kind: ServerRackRightListEntryKind): number {
  return kind === 'section-header'
    ? SERVER_RACK_RIGHT_LIST_LAYOUT.sectionHeaderHeight
    : SERVER_RACK_RIGHT_LIST_LAYOUT.cardHeight;
}

function intersectRectangles(
  rectangle: ServerRackRectangle,
  clip: ServerRackRectangle,
): ServerRackRectangle | null {
  const left = Math.max(rectangle.x, clip.x);
  const top = Math.max(rectangle.y, clip.y);
  const right = Math.min(rectangle.x + rectangle.width, clip.x + clip.width);
  const bottom = Math.min(rectangle.y + rectangle.height, clip.y + clip.height);
  if (right <= left || bottom <= top) return null;
  return { x: left, y: top, width: right - left, height: bottom - top };
}

function clampScrollOffset(offset: number, maxOffset: number): number {
  const maximum = Number.isFinite(maxOffset) ? Math.max(0, maxOffset) : 0;
  if (offset === Number.POSITIVE_INFINITY) return maximum;
  if (!Number.isFinite(offset)) return 0;
  return Math.min(maximum, Math.max(0, offset));
}

function rangesOverlap(firstStart: number, firstEnd: number, secondStart: number, secondEnd: number): boolean {
  return firstStart <= secondEnd && secondStart <= firstEnd;
}

function assertRectangle(rectangle: ServerRackRectangle, label: string): void {
  if (![rectangle.x, rectangle.y, rectangle.width, rectangle.height].every(Number.isFinite)
    || rectangle.width <= 0
    || rectangle.height <= 0) {
    throw new Error(`${label} must have finite coordinates and positive dimensions.`);
  }
}

function assertPositiveInteger(value: number, label: string): void {
  if (!isPositiveInteger(value)) throw new Error(`${label} must be a positive integer.`);
}

function isPositiveInteger(value: number): boolean {
  return Number.isInteger(value) && value > 0;
}

function assertUniqueEntryKeys(entries: readonly ServerRackRightListLayoutEntryInput[]): void {
  const keys = new Set<string>();
  for (const entry of entries) {
    if (entry.key.length === 0) throw new Error('Server rack list entry keys must not be empty.');
    if (keys.has(entry.key)) throw new Error(`Duplicate server rack list entry key '${entry.key}'.`);
    keys.add(entry.key);
    getEntryHeight(entry.kind);
  }
}
