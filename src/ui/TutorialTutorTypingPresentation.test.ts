import { describe, expect, it } from 'vitest';
import {
  createTutorialTutorTypingPresentation,
  TUTORIAL_TUTOR_TYPING,
} from './TutorialTutorTypingPresentation';

describe('tutorial tutor typing presentation', () => {
  it('starts with only the cursor before any grapheme is due', () => {
    expect(createTutorialTutorTypingPresentation({
      sourceText: '안녕하세요',
      elapsedMilliseconds: 0,
    })).toEqual({
      displayText: TUTORIAL_TUTOR_TYPING.cursorGlyph,
      revealedText: '',
      revealedGraphemeCount: 0,
      totalGraphemeCount: 5,
      complete: false,
    });
  });

  it('reveals a deterministic number of graphemes from elapsed time', () => {
    expect(createTutorialTutorTypingPresentation({
      sourceText: 'LLM 튜터',
      elapsedMilliseconds: TUTORIAL_TUTOR_TYPING.graphemeIntervalMilliseconds * 3,
    })).toMatchObject({
      displayText: `LLM${TUTORIAL_TUTOR_TYPING.cursorGlyph}`,
      revealedText: 'LLM',
      revealedGraphemeCount: 3,
      complete: false,
    });
  });

  it('returns the full text without a cursor when typing is complete', () => {
    const sourceText = '준비 완료';

    expect(createTutorialTutorTypingPresentation({
      sourceText,
      elapsedMilliseconds: TUTORIAL_TUTOR_TYPING.graphemeIntervalMilliseconds * 5,
    })).toEqual({
      displayText: sourceText,
      revealedText: sourceText,
      revealedGraphemeCount: 5,
      totalGraphemeCount: 5,
      complete: true,
    });
  });

  it('reveals Korean copy one grapheme at a time', () => {
    expect(createTutorialTutorTypingPresentation({
      sourceText: '한글 출력',
      elapsedMilliseconds: TUTORIAL_TUTOR_TYPING.graphemeIntervalMilliseconds * 2,
    })).toMatchObject({
      displayText: `한글${TUTORIAL_TUTOR_TYPING.cursorGlyph}`,
      revealedText: '한글',
      revealedGraphemeCount: 2,
    });
  });

  it('keeps joined emoji and combining marks intact as single graphemes', () => {
    const sourceText = `A👩‍💻e\u0301한`;

    expect(createTutorialTutorTypingPresentation({
      sourceText,
      elapsedMilliseconds: TUTORIAL_TUTOR_TYPING.graphemeIntervalMilliseconds * 3,
    })).toEqual({
      displayText: `A👩‍💻e\u0301${TUTORIAL_TUTOR_TYPING.cursorGlyph}`,
      revealedText: `A👩‍💻e\u0301`,
      revealedGraphemeCount: 3,
      totalGraphemeCount: 4,
      complete: false,
    });
  });

  it('can hide the cursor while the stream is incomplete', () => {
    expect(createTutorialTutorTypingPresentation({
      sourceText: 'ABC',
      elapsedMilliseconds: TUTORIAL_TUTOR_TYPING.graphemeIntervalMilliseconds,
      showCursor: false,
    }).displayText).toBe('A');
  });

  it.each([-1, Number.NaN, Number.POSITIVE_INFINITY])(
    'sanitizes invalid elapsed time %s to the initial presentation',
    (elapsedMilliseconds) => {
      expect(createTutorialTutorTypingPresentation({
        sourceText: 'AI',
        elapsedMilliseconds,
      })).toMatchObject({
        displayText: TUTORIAL_TUTOR_TYPING.cursorGlyph,
        revealedText: '',
        revealedGraphemeCount: 0,
        complete: false,
      });
    },
  );

  it('treats empty copy as already complete', () => {
    expect(createTutorialTutorTypingPresentation({
      sourceText: '',
      elapsedMilliseconds: 0,
    })).toEqual({
      displayText: '',
      revealedText: '',
      revealedGraphemeCount: 0,
      totalGraphemeCount: 0,
      complete: true,
    });
  });
});
