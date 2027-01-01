import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { McpServer } from '@modelcontextprotocol/server';
import { cancellationReasons, reservationDeclineReasons } from '@/domain/ride.model';
import en from '../../../messages/en.json';
import fr from '../../../messages/fr.json';
import nl from '../../../messages/nl.json';

export const carSharingCardsUri = 'ui://car-sharing/cards-v7.html';

const mimeType = 'text/html;profile=mcp-app';
const fonts = [
  {
    family: 'Bricolage Grotesque',
    weight: '600 700',
    base64: readFileSync(join(process.cwd(), 'app/fonts/bricolage-grotesque.woff2'), 'base64'),
  },
  {
    family: 'Nunito Sans',
    weight: '400 700',
    base64: readFileSync(join(process.cwd(), 'app/fonts/nunito-sans.woff2'), 'base64'),
  },
];
const messages = Object.fromEntries(
  Object.entries({ en, fr, nl }).map(
    ([
      locale,
      {
        mcpCarSharingCards,
        carSharingPage: { booking, decision },
      },
    ]) => [locale, { ...mcpCarSharingCards, booking, decision }],
  ),
);

const html = (brandCss: string) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Dégage</title>
  <style>
    ${brandCss}
    :root {
      --font-bricolage: 'Bricolage Grotesque';
      --font-nunito: 'Nunito Sans';
      font: 15px/1.45 var(--ui-font-body);
      color: var(--ui-ink);
    }
    * { box-sizing: border-box; }
    body { margin: 0; }
    main { padding: 16px; background: var(--ui-bg); border-radius: var(--ui-radius-panel); }
    h1, h2, h3 { margin: 0; line-height: 1.15; overflow-wrap: anywhere; }
    h1 { font-size: 23px; }
    h2, h3 { font-size: 17px; }
    p { margin: 0; }
    .meta { color: var(--ui-ink-muted); }
    .cards {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 210px), 1fr));
      gap: 8px;
      list-style: none;
      margin: 16px 0 0;
      padding: 0;
    }
    .cards li {
      display: grid;
      align-content: start;
      gap: 4px;
      min-width: 0;
      padding: 16px;
    }
    .status {
      display: inline-flex;
      align-items: baseline;
      justify-self: start;
      gap: 5px;
      border-radius: 999px;
      padding: 2px 8px;
      background: var(--ui-success-bg);
      color: var(--ui-success-ink);
      font-weight: 700;
      font-size: 14px;
    }
    .status.pending { background: var(--ui-warning-bg); color: var(--ui-warning-ink); }
    .status.neutral { background: var(--ui-band); color: var(--ui-ink); }
    .more { margin-top: 8px; }
    .actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
    .actions .ui-btn { max-width: 100%; white-space: normal; text-align: center; }
    .ui-btn-danger:not(:disabled) {
      background: var(--ui-danger);
      color: var(--ui-primary-fg);
      box-shadow: inset 0 -3px 0 color-mix(in srgb, var(--ui-danger) 80%, var(--ui-ink));
    }
    .ui-btn-danger:hover:not(:disabled) { background: color-mix(in srgb, var(--ui-danger) 90%, var(--ui-ink)); }
    .ui-btn-danger:active:not(:disabled) { box-shadow: inset 0 -1px 0 color-mix(in srgb, var(--ui-danger) 80%, var(--ui-ink)); }
    form {
      margin-top: 8px;
      padding: 12px;
      background: var(--ui-band);
      border-radius: var(--ui-radius-control);
    }
    fieldset { display: grid; gap: 8px; padding: 0; margin: 8px 0 0; border: 0; min-width: 0; }
    label { display: grid; gap: 4px; font-weight: 700; }
    select, textarea {
      width: 100%;
      padding: 8px;
      font: inherit;
      font-weight: 400;
      color: inherit;
      background: var(--ui-surface);
      border: 1.5px solid var(--ui-input-border);
      border-radius: var(--ui-radius-control);
    }
    textarea { resize: vertical; }
    :is(button, select, textarea):focus-visible { outline: 2px solid transparent; }
    :is(select, textarea):focus-visible { box-shadow: var(--ui-focus-ring); }
    .ui-btn-danger:focus-visible {
      box-shadow: inset 0 -3px 0 color-mix(in srgb, var(--ui-danger) 80%, var(--ui-ink)), var(--ui-focus-ring);
    }
    [role="alert"] { padding: 8px; border-radius: var(--ui-radius-control); background: var(--ui-danger-bg); color: var(--ui-danger-ink); }
    form [role="alert"] { margin-top: 8px; }
    [hidden] { display: none !important; }
  </style>
</head>
<body>
  <main aria-live="polite"></main>
  <script>
    if ('FontFace' in window && document.fonts) {
      for (const { family, weight, base64 } of ${JSON.stringify(fonts)}) {
        const bytes = Uint8Array.from(atob(base64), character => character.charCodeAt(0));
        document.fonts.add(new FontFace(family, bytes, { weight, display: 'swap' }));
      }
    }
    const translations = ${JSON.stringify(messages).replace(/</g, '\\u003c')};
    const cancellationReasons = ${JSON.stringify(cancellationReasons)};
    const declineReasons = ${JSON.stringify(reservationDeclineReasons)};
    const root = document.querySelector('main');
    let locale = 'en';
    let toolResult;
    let canCallTools = false;
    let callId = 0;
    const pending = new Map();

    function element(tag, value, className) {
      const node = document.createElement(tag);
      node.textContent = value;
      if (className) node.className = className;
      return node;
    }

    function period(from, until, includeYear = false) {
      const date = new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'short',
        ...(includeYear && { year: 'numeric' }),
        timeZone: 'UTC',
      });
      const day = value => date.format(new Date(value.slice(0, 10) + 'T12:00Z'));
      const time = value => value.slice(11, 16);
      return from.slice(0, 10) === until.slice(0, 10)
        ? day(from) + ', ' + time(from) + '–' + time(until)
        : day(from) + ', ' + time(from) + ' – ' + day(until) + ', ' + time(until);
    }

    function button(label, variant = 'secondary') {
      const control = element('button', label, 'ui-btn ui-btn-sm ui-btn-' + variant);
      control.type = 'button';
      return control;
    }

    function statusBadge(label, tone) {
      const badge = element('p', '', 'status ' + tone);
      if (tone !== 'neutral') {
        const icon = element('span', tone === 'pending' ? '⚠︎' : '✓');
        icon.setAttribute('aria-hidden', 'true');
        badge.append(icon);
      }
      badge.append(label);
      return badge;
    }

    function actionOptions(data, row, text) {
      const booking = text.booking;
      const decision = text.decision;
      const reservationArgs = { reservationPcId: row.reservationPcId };
      if (data.view === 'available' && row.pcId && data.from && data.until) {
        return [{
          name: 'request_car_reservation',
          label: booking.request,
          confirm: booking.send,
          messageLabel: booking.message,
          requiredMessage: true,
          range: data,
          args: { carPcId: row.pcId, from: data.from, until: data.until, searchId: data.searchId },
          successes: { requested: text.requested, confirmed: booking.saved },
          unavailable: booking.requestUnavailable,
        }];
      }
      if (data.view === 'upcoming' && row.canCancel && row.reservationPcId) {
        return [{
          name: 'cancel_car_reservation',
          label: booking.cancel,
          confirm: booking.confirmCancel,
          messageLabel: booking.optionalRemarks,
          reason: { label: booking.reason, values: cancellationReasons, labels: booking.reasons, other: 'OTHER' },
          range: row,
          args: reservationArgs,
          successes: { cancelled: booking.cancelled },
          unavailable: booking.cancelUnavailable,
          destructive: true,
        }];
      }
      if (data.view === 'incoming' && row.status === 'requested' && row.reservationPcId) {
        return [
          {
            name: 'review_reservation_request',
            label: decision.accept,
            confirm: decision.confirmAccept,
            messageLabel: decision.optionalMessage,
            range: row,
            args: { ...reservationArgs, decision: 'accepted' },
            successes: { accepted: decision.accepted },
            unavailable: decision.unavailable,
          },
          {
            name: 'review_reservation_request',
            label: decision.decline,
            confirm: decision.confirmDecline,
            messageLabel: decision.optionalMessage,
            reason: { label: decision.reason, values: declineReasons, labels: decision.reasons, other: 'OWNER_REFUSED_OTHER' },
            range: row,
            args: { ...reservationArgs, decision: 'declined' },
            successes: { declined: decision.declined },
            unavailable: decision.unavailable,
            destructive: true,
          },
        ];
      }
      return [];
    }

    function confirmation(card, controls, trigger, row, action, text) {
      const booking = text.booking;
      const form = element('form', '');
      form.append(
        element('h3', action.confirm, 'ui-display'),
        element('p', row.carName || row.name),
        element('p', period(action.range.from, action.range.until, true), 'meta'),
      );
      if (row.borrowerName) form.append(element('p', row.borrowerName, 'meta'));
      const fields = element('fieldset', '');
      let reason;
      if (action.reason) {
        reason = element('select', '');
        reason.required = true;
        const prompt = element('option', booking.chooseReason);
        prompt.value = '';
        prompt.disabled = true;
        prompt.selected = true;
        reason.append(prompt);
        for (const value of action.reason.values) {
          const option = element('option', action.reason.labels[value]);
          option.value = value;
          reason.append(option);
        }
        const label = element('label', action.reason.label);
        label.append(reason);
        fields.append(label);
      }

      const message = element('textarea', '');
      message.rows = 2;
      const messageLabel = element('span', action.messageLabel);
      const label = element('label', '');
      label.append(messageLabel, message);
      fields.append(label);
      const updateMessage = () => {
        const other = Boolean(reason && reason.value === action.reason.other);
        messageLabel.textContent = other ? booking.explanation : action.messageLabel;
        message.required = Boolean(action.requiredMessage || other);
        message.setCustomValidity('');
      };
      updateMessage();
      reason?.addEventListener('change', updateMessage);
      message.addEventListener('input', () => message.setCustomValidity(''));

      const feedback = element('p', '');
      feedback.setAttribute('role', 'alert');
      feedback.hidden = true;
      const confirm = button(action.confirm, action.destructive ? 'danger' : 'primary');
      const close = button(booking.close);
      const buttons = element('div', '', 'actions');
      buttons.append(confirm, close);
      form.append(fields, feedback, buttons);
      const showFeedback = value => {
        feedback.textContent = value;
        feedback.hidden = false;
      };
      let waiting = false;
      let locked = false;
      close.addEventListener('click', () => {
        if (waiting) return;
        if (locked) {
          controls.remove();
          card.append(feedback);
          form.remove();
          return;
        }
        form.remove();
        controls.hidden = false;
        trigger.focus();
      });

      form.addEventListener('submit', event => event.preventDefault());
      confirm.addEventListener('click', () => {
        if (waiting || locked) return;
        const remarks = message.value.trim();
        if (message.required && !remarks) {
          message.setCustomValidity(text.requiredMessage);
          message.reportValidity();
          return;
        }
        if (!form.reportValidity()) return;

        waiting = true;
        fields.disabled = confirm.disabled = close.disabled = true;
        confirm.textContent = booking.submitting;
        feedback.hidden = true;
        const args = { ...action.args, ...(reason && { reason: reason.value }) };
        Object.assign(args, action.requiredMessage ? { message: remarks } : { remarks });
        callTool(action.name, args, response => {
          waiting = false;
          const output = response?.structuredContent;
          const status = output?.status;
          if (!response?.isError && Object.hasOwn(action.successes, status)) {
            controls.remove();
            form.remove();
            card.querySelector('.status')?.remove();
            const previous = output.alreadyApplied ? text.decision.alreadyApplied : output.alreadyExists ? text.alreadyExists : null;
            const tone = previous || status === 'declined' ? 'neutral' : status === 'requested' ? 'pending' : 'success';
            const success = statusBadge(previous || action.successes[status], tone);
            success.setAttribute('role', 'status');
            card.append(success);
            return;
          }
          const code = output?.code;
          locked = code !== 'rejected' && code !== 'validation_error';
          fields.disabled = confirm.disabled = locked;
          close.disabled = false;
          confirm.textContent = action.confirm;
          showFeedback(
            code === 'unavailable' ? action.unavailable
            : code === 'rejected' || code === 'validation_error' ? booking.rejected
            : booking.unverified,
          );
        });
      });

      controls.hidden = true;
      card.append(form);
      (reason || (action.requiredMessage ? message : confirm)).focus();
    }

    function render() {
      const text = translations[locale];
      root.replaceChildren();
      if (!toolResult) {
        root.append(element('p', text.loading, 'meta'));
        return;
      }

      const data = toolResult.structuredContent;
      if (toolResult.isError || !data) {
        root.append(element('p', text.failed, 'meta'));
        return;
      }

      const views = {
        available: [text.available, data.cars, text.noAvailable],
        owned: [text.owned, data.cars, text.noOwned],
        upcoming: [text.upcoming, data.reservations, text.noUpcoming],
        incoming: [text.incoming, data.reservations, text.noIncoming],
      };
      const [heading, rows, empty] = views[data.view] || [];
      if (!Array.isArray(rows)) {
        root.append(element('p', text.failed, 'meta'));
        return;
      }
      root.append(element('h1', heading, 'ui-display'));
      if (data.from && data.until) root.append(element('p', period(data.from, data.until), 'meta'));
      if (rows.length === 0) {
        root.append(element('p', empty, 'meta more'));
        return;
      }

      const cards = element('ul', '', 'cards');
      const distance = new Intl.NumberFormat(locale, { style: 'unit', unit: 'kilometer', maximumFractionDigits: 1 });
      for (const row of rows) {
        const card = element('li', '', 'ui-panel');
        card.append(element('h2', row.carName || row.name, 'ui-display'));
        if (row.brandModel && row.brandModel !== row.name) card.append(element('p', row.brandModel, 'meta'));
        const details = [];
        if (typeof row.distanceKm === 'number') details.push(distance.format(row.distanceKm));
        if (row.seats) details.push(text.seats.replace('{count}', row.seats));
        if (details.length) card.append(element('p', details.join(' · ')));
        if (row.borrowerName) card.append(element('p', row.borrowerName, 'meta'));
        if (row.from && row.until) card.append(element('p', period(row.from, row.until)));
        if (row.status === 'confirmed' || row.status === 'requested') {
          card.append(statusBadge(text[row.status], row.status === 'requested' ? 'pending' : 'success'));
        }
        if (canCallTools && data.canWrite === true) {
          const options = actionOptions(data, row, text);
          if (options.length) {
            const controls = element('div', '', 'actions');
            for (const action of options) {
                const trigger = button(action.label, action.destructive ? 'secondary' : 'primary');
              trigger.setAttribute('aria-label', action.label + ' — ' + (row.carName || row.name));
              trigger.addEventListener('click', () => confirmation(card, controls, trigger, row, action, text));
              controls.append(trigger);
            }
            card.append(controls);
          }
        }
        cards.append(card);
      }
      root.append(cards);
      if (data.hasMore) root.append(element('p', text.more, 'meta more'));
    }

    function hostContext(context) {
      const language = context?.locale?.split('-')[0];
      if (Object.hasOwn(translations, language)) {
        locale = language;
        document.documentElement.lang = language;
      }
    }

    function send(message) {
      window.parent.postMessage({ jsonrpc: '2.0', ...message }, '*');
    }

    function callTool(name, args, handleResult) {
      const id = 'card-action-' + (++callId);
      const timer = setTimeout(() => {
        pending.delete(id);
        handleResult();
      }, 90000);
      pending.set(id, response => {
        clearTimeout(timer);
        handleResult(response);
      });
      send({ id, method: 'tools/call', params: { name, arguments: args } });
    }

    const observer = new ResizeObserver(() => {
      send({ method: 'ui/notifications/size-changed', params: { height: Math.ceil(root.getBoundingClientRect().height) } });
    });

    window.addEventListener('message', event => {
      if (event.source !== window.parent || event.data?.jsonrpc !== '2.0') return;
      const message = event.data;
      if (message.id === 'initialize-cards' && message.result) {
        hostContext(message.result.hostContext);
        canCallTools = Boolean(message.result.hostCapabilities?.serverTools);
        send({ method: 'ui/notifications/initialized' });
        observer.observe(root);
      } else if (pending.has(message.id)) {
        const handleResult = pending.get(message.id);
        pending.delete(message.id);
        handleResult(message.result);
        return;
      } else if (message.method === 'ui/notifications/tool-result') {
        if (toolResult && !message.params?.structuredContent?.view) return;
        toolResult = message.params;
      } else if (message.method === 'ui/notifications/tool-cancelled') {
        toolResult = { isError: true };
      } else if (message.method === 'ui/notifications/host-context-changed') {
        hostContext(message.params);
        return;
      } else if (message.method === 'ui/resource-teardown') {
        observer.disconnect();
        send({ id: message.id, result: {} });
        return;
      } else {
        return;
      }
      render();
    });

    render();
    if (window.parent !== window) {
      send({
        id: 'initialize-cards',
        method: 'ui/initialize',
        params: {
          protocolVersion: '2026-01-26',
          appInfo: { name: 'Dégage', version: '1.0.0' },
          appCapabilities: {},
        },
      });
    }
  </script>
</body>
</html>`;

export function renderCarSharingCards() {
  return html(readFileSync(join(process.cwd(), 'app/styles/ui.css'), 'utf8'));
}

export function registerCarSharingCards(server: McpServer) {
  const metadata = { mimeType, _meta: { ui: { prefersBorder: false } } };
  server.registerResource('car-sharing-cards', carSharingCardsUri, metadata, () => ({
    contents: [{ uri: carSharingCardsUri, text: renderCarSharingCards(), ...metadata }],
  }));
}
