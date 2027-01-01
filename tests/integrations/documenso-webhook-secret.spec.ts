import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { verifyDocumensoWebhookSecret } from '@/integrations/documenso';
import { logger } from '@/lib/logger';

const request = (secret?: string) =>
  new Request('http://localhost/api/webhooks/documenso', {
    method: 'POST',
    headers: secret ? { 'X-Documenso-Secret': secret } : {},
  });

describe('verifyDocumensoWebhookSecret', () => {
  const originalSecret = process.env.DOCUMENSO_WEBHOOK_SECRET;

  beforeEach(() => {
    process.env.DOCUMENSO_WEBHOOK_SECRET = 'documenso-secret';
  });

  afterEach(() => {
    process.env.DOCUMENSO_WEBHOOK_SECRET = originalSecret;
    vi.restoreAllMocks();
  });

  it('accepts a call with the matching secret', () => {
    expect(verifyDocumensoWebhookSecret(request('documenso-secret'))).toBe(true);
  });

  it.each([
    ['a wrong secret', 'other'],
    ['no secret header', undefined],
  ])('rejects a call with %s', (_label, secret) => {
    expect(verifyDocumensoWebhookSecret(request(secret))).toBe(false);
  });

  it('rejects every call and logs an error when DOCUMENSO_WEBHOOK_SECRET is not set', () => {
    delete process.env.DOCUMENSO_WEBHOOK_SECRET;
    const error = vi.spyOn(logger, 'error').mockImplementation(() => {});

    expect(verifyDocumensoWebhookSecret(request('documenso-secret'))).toBe(false);
    expect(error).toHaveBeenCalledWith(expect.stringContaining('DOCUMENSO_WEBHOOK_SECRET is not set'));
  });
});
