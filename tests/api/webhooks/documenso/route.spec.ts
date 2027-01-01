import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

vi.mock('next/server', async () => {
  const actual = await vi.importActual<typeof import('next/server')>('next/server');
  return {
    ...actual,
    after: (callback: () => void | Promise<void>) => {
      void callback();
    },
  };
});

vi.mock('@/auth', () => ({
  auth: { api: { getSession: vi.fn().mockResolvedValue(null) } },
}));

vi.mock('@/integrations/documenso', () => ({
  verifyDocumensoWebhookSecret: vi.fn(),
}));

vi.mock('@/actions/contract/complete-from-documenso', () => ({
  completeContractFromDocumenso: vi.fn(),
}));

import { POST } from '@/api/webhooks/documenso/route';
import { completeContractFromDocumenso } from '@/actions/contract/complete-from-documenso';
import { verifyDocumensoWebhookSecret } from '@/integrations/documenso';

const webhookRequest = (body: string) =>
  new NextRequest('http://localhost/api/webhooks/documenso', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Documenso-Secret': 'secret' },
    body,
  });

describe('POST /api/webhooks/documenso', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 when the secret does not match', async () => {
    vi.mocked(verifyDocumensoWebhookSecret).mockReturnValueOnce(false);
    const response = await POST(webhookRequest('{}'));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'invalid_webhook', errors: [{ message: 'Invalid webhook secret' }] });
    expect(completeContractFromDocumenso).not.toHaveBeenCalled();
  });

  it('returns 401 when the body is not JSON', async () => {
    vi.mocked(verifyDocumensoWebhookSecret).mockReturnValueOnce(true);
    const response = await POST(webhookRequest('not json'));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'invalid_webhook', errors: [{ message: 'Invalid webhook payload' }] });
    expect(completeContractFromDocumenso).not.toHaveBeenCalled();
  });

  it('returns 200 and completes the contract after the response', async () => {
    vi.mocked(verifyDocumensoWebhookSecret).mockReturnValueOnce(true);
    const event = { event: 'DOCUMENT_COMPLETED', payload: { id: 42 } };
    const response = await POST(webhookRequest(JSON.stringify(event)));
    expect(response.status).toBe(200);
    expect(completeContractFromDocumenso).toHaveBeenCalledWith(event);
  });
});
