export const TUTORIAL_TUTOR_TYPING = Object.freeze({
  graphemeIntervalMilliseconds: 28,
  cursorGlyph: '▌',
});

export interface TutorialTutorTypingInput {
  readonly sourceText: string;
  readonly elapsedMilliseconds: number;
  readonly showCursor?: boolean;
}

export interface TutorialTutorTypingPresentation {
  readonly displayText: string;
  readonly revealedText: string;
  readonly revealedGraphemeCount: number;
  readonly totalGraphemeCount: number;
  readonly complete: boolean;
}

const TUTORIAL_TUTOR_GRAPHEME_SEGMENTER = new Intl.Segmenter('ko', {
  granularity: 'grapheme',
});

export function createTutorialTutorTypingPresentation(
  input: TutorialTutorTypingInput,
): TutorialTutorTypingPresentation {
  const graphemes = segmentGraphemes(input.sourceText);
  const elapsedMilliseconds = sanitizeElapsedMilliseconds(input.elapsedMilliseconds);
  const revealedGraphemeCount = Math.min(
    graphemes.length,
    Math.floor(elapsedMilliseconds / TUTORIAL_TUTOR_TYPING.graphemeIntervalMilliseconds),
  );
  const revealedText = graphemes.slice(0, revealedGraphemeCount).join('');
  const complete = revealedGraphemeCount === graphemes.length;
  const cursor = !complete && input.showCursor !== false
    ? TUTORIAL_TUTOR_TYPING.cursorGlyph
    : '';

  return {
    displayText: `${revealedText}${cursor}`,
    revealedText,
    revealedGraphemeCount,
    totalGraphemeCount: graphemes.length,
    complete,
  };
}

function segmentGraphemes(text: string): readonly string[] {
  return Array.from(
    TUTORIAL_TUTOR_GRAPHEME_SEGMENTER.segment(text),
    ({ segment }) => segment,
  );
}

function sanitizeElapsedMilliseconds(elapsedMilliseconds: number): number {
  if (!Number.isFinite(elapsedMilliseconds) || elapsedMilliseconds < 0) return 0;
  return elapsedMilliseconds;
}
