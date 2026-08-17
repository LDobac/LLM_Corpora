/** Releases the one externally tracked UI transition tween that remains valid during shutdown. */
export function disposeUiSceneTransitionTween(
  endingUiExitRoot: object | undefined,
  killTweensOf: (target: object) => void,
): void {
  if (endingUiExitRoot !== undefined) killTweensOf(endingUiExitRoot);
}
