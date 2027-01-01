import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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

vi.mock('next/headers', () => ({
  headers: vi.fn().mockResolvedValue(new Headers()),
  cookies: vi.fn().mockResolvedValue({ get: () => undefined }),
}));

vi.mock('@/actions/support/process-inbound-email', () => ({
  processInboundSupportEmail: vi.fn(),
}));

vi.mock('@/integrations/resend', () => ({
  getResendClient: vi.fn(),
}));

import { POST } from '@/api/webhooks/resend/route';
import { processInboundSupportEmail } from '@/actions/support/process-inbound-email';
import { getResendClient } from '@/integrations/resend';
import { logger } from '@/lib/logger';

const verify = vi.fn(({ payload }: { payload: string }) => JSON.parse(payload));

describe('POST /api/webhooks/resend', () => {
  const originalBotSupportMail = process.env.BOT_SUPPORT_MAIL;
  const originalWebhookSecret = process.env.RESEND_WEBHOOK_SECRET;

  beforeEach(() => {
    process.env.BOT_SUPPORT_MAIL = 'support@example.com';
    process.env.RESEND_WEBHOOK_SECRET = 'whsec_test';
    vi.mocked(getResendClient).mockReturnValue({ webhooks: { verify } } as unknown as ReturnType<typeof getResendClient>);
  });

  afterEach(() => {
    vi.clearAllMocks();
    process.env.BOT_SUPPORT_MAIL = originalBotSupportMail;
    process.env.RESEND_WEBHOOK_SECRET = originalWebhookSecret;
  });

  it('returns 200 and triggers background processing for matching recipient', async () => {
    const request = new NextRequest('http://localhost/api/webhooks/resend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'email.received',
        data: {
          to: ['Support <support@example.com>'],
        },
      }),
    });

    const response = await POST(request);

    expect(response.status).toBe(200);
    expect(processInboundSupportEmail).toHaveBeenCalledTimes(1);
  });

  it('returns 200 but ignores emails not sent to BOT_SUPPORT_MAIL', async () => {
    const request = new NextRequest('http://localhost/api/webhooks/resend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'email.received',
        data: {
          to: ['other@example.com'],
        },
      }),
    });

    const response = await POST(request);

    expect(response.status).toBe(200);
    expect(processInboundSupportEmail).not.toHaveBeenCalled();
  });

  const supportRequest = () =>
    new NextRequest('http://localhost/api/webhooks/resend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'email.received', data: { to: ['support@example.com'] } }),
    });

  it('rejects every call when RESEND_WEBHOOK_SECRET is not set', async () => {
    delete process.env.RESEND_WEBHOOK_SECRET;
    const error = vi.spyOn(logger, 'error');

    const response = await POST(supportRequest());

    expect(response.status).toBe(401);
    expect(processInboundSupportEmail).not.toHaveBeenCalled();
    expect(verify).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledWith(expect.stringContaining('RESEND_WEBHOOK_SECRET is not set'));
    error.mockRestore();
  });

  it('rejects a call whose signature does not verify', async () => {
    verify.mockImplementationOnce(() => {
      throw new Error('Invalid signature');
    });

    const response = await POST(supportRequest());

    expect(response.status).toBe(401);
    expect(processInboundSupportEmail).not.toHaveBeenCalled();
  });
});
