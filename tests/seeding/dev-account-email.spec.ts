import { describe, expect, it } from 'vitest';

import { devAccountEmail } from '../../seeding/dev-account-email';

describe('devAccountEmail', () => {
  it.each([undefined, '', '  '])('returns an empty string for %j', (value) => {
    expect(devAccountEmail(value)).toBe('');
  });

  it('trims and lowercases', () => {
    expect(devAccountEmail(' Dev@Example.org ')).toBe('dev@example.org');
  });
});
