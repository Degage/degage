import { load } from 'cheerio';

function reservationForm(html: string, action: string) {
  const $ = load(html);
  return $('form[method="POST" i]').filter((_, form) => $(form).attr('action') === action);
}

export function hasReservationForm(html: string, action: string) {
  return reservationForm(html, action).length > 0;
}

export function offersCancellationReason(html: string, action: string, reason: string) {
  return reservationForm(html, action)
    .find('select[name="cancelReason"] option:not([disabled])')
    .toArray()
    .some((option) => option.attribs.value === reason);
}

export function offersReservationDecision(html: string, action: string, status: 'ACCEPTED' | 'REFUSED', reason: string) {
  const form = reservationForm(html, action);
  return (
    form.length === 1 &&
    form.find(`button[type="submit"][name="status"][value="${status}"]:not([disabled])`).length === 1 &&
    (status === 'ACCEPTED' ||
      form
        .find('select[name="rejectReason"] option:not([disabled])')
        .toArray()
        .some((option) => option.attribs.value === reason))
  );
}
