import posthog from 'posthog-js';

const recurringReservationRequest = /^(?:https?:\/\/[^/]+)?\/api\/car-sharing\/my-cars\/\d+\/recurring-reservations\/?(?:[?#]|$)/;

if (process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN && process.env.NEXT_PUBLIC_POSTHOG_HOST) {
  posthog.init(process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN!, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
    defaults: '2026-01-30',
    capture_exceptions: true,
    debug: process.env.NODE_ENV === 'development',
    session_recording: {
      maskCapturedNetworkRequestFn: (entry) =>
        recurringReservationRequest.test(entry.name) || /^(?:https?:\/\/[^/]+)?\/api\/car-sharing\/reservations\/?(?:[?#]|$)/.test(entry.name)
          ? null
          : entry,
    },
  });
}
