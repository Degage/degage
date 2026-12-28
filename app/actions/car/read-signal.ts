import { RESERVATION_TIMEOUT_MS } from '@/domain/ride.model';

export function carReadSignal(requestSignal?: AbortSignal) {
  const deadline = AbortSignal.timeout(RESERVATION_TIMEOUT_MS);
  return requestSignal ? AbortSignal.any([requestSignal, deadline]) : deadline;
}
