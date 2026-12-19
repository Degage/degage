import { expect, test } from '@playwright/test';
import { renderCarSharingCards } from '@/mcp/ui/car-sharing-cards';

test('confirms an MCP card action in a sandbox without native form submission', async ({ page }) => {
  await page.route('https://widget.example/cards', (route) => route.fulfill({ contentType: 'text/html', body: renderCarSharingCards() }));
  await page.route('https://host.example/test', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `
        <iframe sandbox="allow-scripts allow-same-origin"></iframe>
        <script>
          const frame = document.querySelector('iframe');
          window.addEventListener('message', ({ source, data }) => {
            if (source !== frame.contentWindow) return;
            const respond = payload => source.postMessage({ jsonrpc: '2.0', ...payload }, '*');
            if (data.method === 'ui/initialize') {
              respond({ id: data.id, result: { hostCapabilities: { serverTools: {} } } });
            }
            if (data.method === 'ui/notifications/initialized') {
              respond({ method: 'ui/notifications/tool-result', params: { structuredContent: {
                view: 'incoming', canWrite: true, reservations: [{
                  reservationPcId: 1, carName: 'Demo car', status: 'requested',
                  from: '2027-01-05T10:00', until: '2027-01-05T11:00'
                }]
              } } });
            }
            if (data.method === 'tools/call' && data.params.name === 'review_reservation_request') {
              respond({ id: data.id, result: { structuredContent: { status: 'accepted' } } });
            }
          });
          frame.src = 'https://widget.example/cards';
        </script>
      `,
    }),
  );

  await page.goto('https://host.example/test');
  const card = page.frameLocator('iframe');
  await card.getByRole('button', { name: 'Accept — Demo car' }).click();
  await card.getByRole('button', { name: 'Confirm acceptance' }).click();
  await expect(card.getByRole('status')).toContainText('accepted');
});
