// @vitest-environment node
import { createRequire } from 'node:module';
import { afterEach, expect, it, vi } from 'vitest';
import { McpServer } from '@modelcontextprotocol/server';
import { carSharingCardsUri, registerCarSharingCards } from '@/mcp/ui/car-sharing-cards';

const period = { from: '2027-01-05T10:00', until: '2027-01-05T11:00' };
const car = { pcId: 3, name: 'Demo-auto' };
const reservation = {
  ...period,
  reservationPcId: 21,
  carName: car.name,
  borrowerName: 'Voorbeeldontlener',
  status: 'requested',
  canCancel: true,
};
const results = {
  available: { view: 'available', ...period, searchId: 'demo-search-id', cars: [car] },
  upcoming: { view: 'upcoming', reservations: [reservation] },
  incoming: { view: 'incoming', reservations: [reservation] },
};
const { JSDOM } = createRequire(import.meta.url)('jsdom');
const windows: Window[] = [];

afterEach(() => {
  for (const window of windows.splice(0)) window.close();
  vi.restoreAllMocks();
});

async function mountCards(view: keyof typeof results, { canWrite = true, canCall = true } = {}) {
  const mockHost = vi.fn();
  const server = new McpServer({ name: 'cards-test', version: '1' });
  const register = vi.spyOn(server, 'registerResource');
  registerCarSharingCards(server);
  const [, , , read] = register.mock.calls[0];
  const resource = await read(new URL(carSharingCardsUri), {} as never, {} as never);
  const content = Array.isArray(resource.contents) ? resource.contents[0] : undefined;
  if (typeof content?.text !== 'string') throw new Error('Expected the cards HTML resource');

  const dom = new JSDOM(content.text, {
    runScripts: 'dangerously',
    beforeParse(window: Window) {
      Object.defineProperty(window, 'ResizeObserver', {
        value: class {
          observe() {}
          disconnect() {}
        },
      });
      window.postMessage = mockHost;
    },
  });
  const viewWindow: Window & typeof globalThis = dom.window;
  windows.push(viewWindow);
  const postToCards = (message: Record<string, unknown>) => {
    viewWindow.dispatchEvent(new viewWindow.MessageEvent('message', { source: viewWindow, data: { jsonrpc: '2.0', ...message } }));
  };

  postToCards({
    id: 'initialize-degage',
    result: { hostContext: { locale: 'nl-BE' }, hostCapabilities: canCall ? { serverTools: {} } : {} },
  });
  postToCards({ method: 'ui/notifications/tool-result', params: { structuredContent: { ...results[view], canWrite } } });

  return {
    document: viewWindow.document,
    Event: viewWindow.Event,
    writes: () => mockHost.mock.calls.map(([message]) => message).filter(({ method }) => method === 'tools/call'),
    postToCards,
  };
}

it.each([
  {
    view: 'available',
    button: 'Reservatie aanvragen',
    name: 'request_car_reservation',
    message: 'Testboeking',
    args: { ...period, carPcId: 3, searchId: 'demo-search-id', message: 'Testboeking' },
    status: 'confirmed',
    feedback: 'Reservatie opgeslagen.',
  },
  {
    view: 'upcoming',
    button: 'Reservatie annuleren',
    name: 'cancel_car_reservation',
    reason: 'OTHER',
    message: 'Testrit',
    args: { reservationPcId: 21, reason: 'OTHER', remarks: 'Testrit' },
    status: 'cancelled',
    feedback: 'Reservatie geannuleerd.',
  },
  {
    view: 'incoming',
    button: 'Goedkeuren',
    name: 'review_reservation_request',
    message: '',
    args: { reservationPcId: 21, decision: 'accepted', remarks: '' },
    status: 'accepted',
    feedback: 'Aanvraag goedgekeurd.',
  },
  {
    view: 'incoming',
    button: 'Weigeren',
    name: 'review_reservation_request',
    reason: 'OWNER_REFUSED_OTHER',
    message: 'Auto niet beschikbaar',
    args: { reservationPcId: 21, decision: 'declined', reason: 'OWNER_REFUSED_OTHER', remarks: 'Auto niet beschikbaar' },
    status: 'declined',
    feedback: 'Aanvraag geweigerd.',
  },
] as const)('submits $button only after confirming the shown card', async (scenario) => {
  const ui = await mountCards(scenario.view);
  ui.document.querySelector<HTMLButtonElement>(`[aria-label="${scenario.button} — Demo-auto"]`)!.click();
  expect(ui.writes()).toHaveLength(0);

  const form = ui.document.querySelector('form')!;
  expect(form.textContent).toContain('Demo-auto');
  expect(form.textContent).toContain('10:00–11:00');
  if (scenario.view === 'incoming') expect(form.textContent).toContain('Voorbeeldontlener');
  if ('reason' in scenario && scenario.reason) {
    const reason = form.querySelector('select')!;
    reason.value = scenario.reason;
    reason.dispatchEvent(new ui.Event('change'));
    form.requestSubmit();
    expect(ui.writes()).toHaveLength(0);
  }
  form.querySelector('textarea')!.value = scenario.message;
  form.requestSubmit();
  form.requestSubmit();

  const [write] = ui.writes();
  expect(ui.writes()).toHaveLength(1);
  expect(write.params).toEqual({ name: scenario.name, arguments: scenario.args });
  ui.postToCards({ id: write.id, result: { structuredContent: { status: scenario.status } } });
  expect(ui.document.querySelector('[role="status"]')?.textContent).toContain(scenario.feedback);
  expect(ui.document.querySelector('form')).toBeNull();
});

it('requires write consent and a host that can proxy tool calls', async () => {
  const readOnly = await mountCards('available', { canWrite: false });
  expect(readOnly.document.querySelector('h2')?.textContent).toBe('Demo-auto');
  expect(readOnly.document.querySelector('button')).toBeNull();
  const cannotCall = await mountCards('upcoming', { canCall: false });
  expect(cannotCall.document.querySelector('button')).toBeNull();
});

it('keeps the form visible and prevents another submission after an unverified outcome', async () => {
  const ui = await mountCards('incoming');
  ui.document.querySelector<HTMLButtonElement>('[aria-label="Goedkeuren — Demo-auto"]')!.click();
  const form = ui.document.querySelector('form')!;
  form.requestSubmit();
  const [write] = ui.writes();
  ui.postToCards({ id: write.id, result: { isError: true, structuredContent: { code: 'unverified' } } });

  expect(ui.document.querySelector('[role="alert"]')?.textContent).toContain('Controleer je reservatie');
  expect(form.querySelector<HTMLButtonElement>('[type="submit"]')?.disabled).toBe(true);
  form.requestSubmit();
  expect(ui.writes()).toHaveLength(1);
});
