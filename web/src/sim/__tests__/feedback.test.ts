import { describe, expect, it } from 'vitest';
import { FEEDBACK_EMAIL, feedbackMailto } from '../feedback';

describe('feedbackMailto', () => {
  it('targets support email with version in subject/body', () => {
    const url = feedbackMailto('2.0');
    expect(url.startsWith(`mailto:${FEEDBACK_EMAIL}?`)).toBe(true);
    expect(decodeURIComponent(url)).toContain('v2.0');
    expect(decodeURIComponent(url)).toContain('What happened:');
  });
  it('localizes Spanish', () => {
    expect(decodeURIComponent(feedbackMailto('2.0', 'es'))).toContain('Qué pasó:');
  });
});
