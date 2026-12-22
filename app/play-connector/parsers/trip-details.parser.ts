import { load } from 'cheerio';
import { PlayConnectorError } from '@/play-connector/errors';

export function parseTripDetails(html: string) {
  const $ = load(html);
  $('br').replaceWith('\n');
  const owner = $('h4')
    .filter((_, el) => ['eigenaar', 'owner', 'propriétaire'].includes($(el).text().trim().toLowerCase()))
    .next('dl');
  const field = (labels: string[], ownerOnly = false) =>
    (ownerOnly ? owner.children('dt') : $('dt'))
      .filter((_, el) => labels.includes($(el).text().trim().replace(/:$/, '').toLowerCase()))
      .first()
      .next('dd');
  const remarks = field(['opmerkingen', 'remarks', 'comments', 'remarques']);
  if (!owner.length && !remarks.length) throw new PlayConnectorError('fetch_failed', 'Unexpected trip detail page');
  const notes = remarks
    .find('li')
    .map((_, li) => $(li).text().trim())
    .get();
  const phone = field(['gsm', 'mobile'], true).text().trim() || field(['tel', 'telefoon', 'phone', 'téléphone'], true).text().trim();
  const carHref = field(['auto', 'car', 'voiture']).find('a[href^="/cars/view?"]').attr('href');
  return {
    carPath: carHref && /^\/cars\/view\?id=\d+$/.test(carHref) ? carHref : null,
    ownerName: field(['naam', 'name', 'nom'], true).text().trim(),
    ownerPhone: phone,
    remarks: (notes.length ? notes : [remarks.text().trim()]).filter(Boolean),
  };
}

export function tripOffersDecision(html: string, reservationPcId: number) {
  return load(html)(`a[href="/reservation/aor?id=${reservationPcId}"]`).length > 0;
}

export function tripOffersCancellation(html: string, reservationPcId: number) {
  const $ = load(html);
  return $('a[href]')
    .toArray()
    .some((link) => $(link).attr('href') === `/reservation/cancel?id=${reservationPcId}`);
}

function tripStatus(html: string) {
  const $ = load(html);
  return $('dt')
    .filter((_, label) => /^(status|statut|état)\s*:?$/i.test($(label).text().trim()))
    .first()
    .next('dd')
    .text()
    .trim()
    .replace(/\s+/g, ' ');
}

export function tripHasDecision(html: string, decision: 'accepted' | 'declined') {
  const subject = /^(?:aanvraag|reservatie|reservation request|request|reservation|booking|demande|réservation) /i;
  const status = tripStatus(html);
  if (!subject.test(status)) return false;
  const result = status.replace(subject, '');
  return decision === 'accepted'
    ? /^(?:goedgekeurd|accepted|approved|acceptée|approuvée)$/i.test(result)
    : /^(?:geweigerd|declined|refused|rejected|refusée|rejetée)$/i.test(result);
}

export function tripIsCancelled(html: string) {
  const status = tripStatus(html);
  const subject = /^(?:aanvraag|reservatie|demande|réservation|reservation request|request|reservation|booking) /i;
  const result = status.replace(/^(?:goedgekeurde|approved|accepted) /i, '').replace(subject, '');
  return /^(geannuleerd|annulée?|cancelled|canceled)$/i.test(result);
}

export function parseReservationCarDetails(html: string) {
  const $ = load(html);
  const label = (text: string) => text.trim().replace(/:$/, '').toLowerCase();
  const labels = $('strong');
  const owner = labels.filter((_, el) => ['eigenaar', 'owner', 'propriétaire'].includes(label($(el).text()))).first();
  function fieldText(field: typeof owner) {
    const parts: string[] = [];
    for (let node = field.get(0)?.nextSibling; node; node = node.nextSibling) {
      const item = $(node);
      if (item.is('br,strong,h1,h2,h3,h4,hr,section,div,form,script,style')) break;
      parts.push(item.text());
    }
    return parts.join('').trim();
  }
  const phone = owner
    .parent()
    .find('strong')
    .filter((_, el) => ['gsm', 'mobile', 'tel', 'phone', 'téléphone'].includes(label($(el).text())));
  return { ownerName: fieldText(owner), ownerPhone: fieldText(phone.first()) };
}
