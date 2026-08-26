export interface StartupLoadingRenderEvents {
  once(event: string, listener: () => void): unknown;
}

export interface StartupLoadingShellElement {
  remove(): void;
}

export function removeStartupLoadingShellAfterFirstRender(
  events: StartupLoadingRenderEvents,
  postRenderEvent: string,
  shell: StartupLoadingShellElement,
): void {
  events.once(postRenderEvent, () => shell.remove());
}
