import { describe, expect, it } from 'vitest';
import manifestRaw from '../../public/assets/runtime/character/appearance-pool/r01/character-thumbnails-r01.manifest.json?raw';
import {
  parseCharacterThumbnailPackage,
  resolveCharacterThumbnail,
} from '../game/assets/CharacterThumbnailPackage';
import {
  CUSTOMER_SOCIAL_FEED_HISTORY_LIMIT,
  CUSTOMER_SOCIAL_FEED_TEMPLATES,
  CUSTOMER_SOCIAL_LAUNCHER_MARGIN,
  capCustomerSocialFeedHistory,
  createCustomerSocialFeedPresentation,
  getNextCustomerSocialFeedState,
} from './CustomerSocialFeedPresentation';

describe('customer social feed presentation', () => {
  it('replaces the developer launcher at the same bottom-right boundary', () => {
    const presentation = createCustomerSocialFeedPresentation(1280, 720);

    expect(presentation.launcher.x + presentation.launcher.size / 2).toBe(1280 - CUSTOMER_SOCIAL_LAUNCHER_MARGIN);
    expect(presentation.launcher.y + presentation.launcher.size / 2).toBe(720 - CUSTOMER_SOCIAL_LAUNCHER_MARGIN);
    expect(presentation.panel.x + presentation.panel.width).toBe(1280 - CUSTOMER_SOCIAL_LAUNCHER_MARGIN);
    expect(presentation.panel.y + presentation.panel.height).toBeLessThan(presentation.launcher.y - presentation.launcher.size / 2);
  });

  it('offers three neutral card templates backed by character face thumbnails', () => {
    const thumbnails = parseCharacterThumbnailPackage(JSON.parse(manifestRaw) as unknown);

    expect(CUSTOMER_SOCIAL_FEED_TEMPLATES).toHaveLength(3);
    expect(new Set(CUSTOMER_SOCIAL_FEED_TEMPLATES.map((template) => template.id)).size).toBe(3);
    expect(CUSTOMER_SOCIAL_FEED_TEMPLATES.every((template) => (
      template.displayName.length > 0
      && template.handle.startsWith('@')
      && template.body.length > 0
      && template.relativeTime.length > 0
      && template.appearanceProfileId.startsWith('researcher-')
    ))).toBe(true);
    CUSTOMER_SOCIAL_FEED_TEMPLATES.forEach((template) => {
      expect(template).not.toHaveProperty('tone');
      expect(template).not.toHaveProperty('toneLabel');
      expect(template).not.toHaveProperty('avatar');
      expect(resolveCharacterThumbnail(thumbnails, template.appearanceProfileId).textureKey).toContain(
        template.appearanceProfileId,
      );
    });
  });

  it('removes the title header and keeps identity metadata in one row', () => {
    const presentation = createCustomerSocialFeedPresentation(1280, 720);
    const { viewport, cards } = presentation;

    expect(presentation).not.toHaveProperty('header');
    expect(cards.map((card) => card.template.id)).toEqual(
      CUSTOMER_SOCIAL_FEED_TEMPLATES.map((template) => template.id),
    );
    cards.forEach((card, index) => {
      expect(card.identityRow.thumbnailCenterY).toBe(card.identityRow.centerY);
      expect(card.identityRow.textY).toBe(card.identityRow.handleAndTimeY);
      expect(card.x).toBeGreaterThanOrEqual(viewport.x);
      expect(card.y).toBeGreaterThanOrEqual(viewport.y);
      expect(card.x + card.width).toBeLessThanOrEqual(viewport.x + viewport.width);
      expect(card.y + card.height).toBeLessThanOrEqual(viewport.y + viewport.height);
      if (index > 0) {
        const previous = cards[index - 1];
        expect(card.y).toBeGreaterThan(previous.y + previous.height);
      }
    });
  });

  it('keeps only the newest thirty SNS history entries', () => {
    const history = Array.from({ length: 35 }, (_, index) => ({
      ...CUSTOMER_SOCIAL_FEED_TEMPLATES[index % CUSTOMER_SOCIAL_FEED_TEMPLATES.length],
      id: `history-${index}`,
    }));

    const capped = capCustomerSocialFeedHistory(history);

    expect(CUSTOMER_SOCIAL_FEED_HISTORY_LIMIT).toBe(30);
    expect(capped).toHaveLength(30);
    expect(capped[0]?.id).toBe('history-0');
    expect(capped[29]?.id).toBe('history-29');
  });

  it('toggles from the launcher and closes from the launcher or Escape key', () => {
    expect(getNextCustomerSocialFeedState('closed', 'toggle')).toBe('open');
    expect(getNextCustomerSocialFeedState('open', 'toggle')).toBe('closed');
    expect(getNextCustomerSocialFeedState('open', 'close')).toBe('closed');
    expect(getNextCustomerSocialFeedState('closed', 'close')).toBe('closed');
  });
});
