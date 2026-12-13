### Public features

- Security: session replay excludes reservation API requests and responses.
- Added: request an available car from its search result and cancel eligible pending or accepted reservations from My reservations.
- Changed: cars you have reserved for the searched period stay visible in the calendar and are removed from the search results.
- Added: My reservations shows rides awaiting details or corrections above upcoming reservations, with direct links to edit ride details in Degapp.

### Technical

- Added: PostHog events for car searches, booking dialog opens and outcomes, cancellation reason codes, and clicks to edit ride details in Degapp. Server telemetry flushes after the API responds.
