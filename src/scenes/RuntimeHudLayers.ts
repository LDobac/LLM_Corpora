export class RuntimeHudLayers<TRoot> {
  private passiveVisualRoot?: TRoot;

  constructor(
    readonly interactiveRoot: TRoot,
    private readonly destroyRoot: (root: TRoot) => void,
  ) {}

  get visualRoot(): TRoot | undefined {
    return this.passiveVisualRoot;
  }

  replaceVisual(nextRoot: TRoot): void {
    if (this.passiveVisualRoot !== undefined) this.destroyRoot(this.passiveVisualRoot);
    this.passiveVisualRoot = nextRoot;
  }
}
