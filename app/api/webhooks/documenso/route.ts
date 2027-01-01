import { NextResponse } from 'next/server';
import { type DocumensoWebhookEvent, completeContractFromDocumenso } from '@/actions/contract/complete-from-documenso';
import { verifyDocumensoWebhookSecret } from '@/integrations/documenso';
import { withWebhook } from '@/api/with-context';
import { logger } from '@/lib/logger';

export const runtime = 'nodejs';
export const maxDuration = 60;

export const POST = withWebhook('documenso', async (request, { defer }) => {
  if (!verifyDocumensoWebhookSecret(request)) {
    logger.warn('[documenso webhook] rejected invalid secret');
    return NextResponse.json({ code: 'invalid_webhook', errors: [{ message: 'Invalid webhook secret' }] }, { status: 401 });
  }

  let event: DocumensoWebhookEvent;
  try {
    event = (await request.json()) as DocumensoWebhookEvent;
  } catch {
    return NextResponse.json({ code: 'invalid_webhook', errors: [{ message: 'Invalid webhook payload' }] }, { status: 401 });
  }

  defer('completeContractFromDocumenso', () => completeContractFromDocumenso(event));

  return new NextResponse(null, { status: 200 });
});
