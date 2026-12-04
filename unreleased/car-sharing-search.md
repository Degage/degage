### Public features

- Added: on the car-sharing page you can pick a period and see your favourites and the nearest available cars as tiles, while the week grid underneath includes unavailable nearby cars too.
- Added: each car tile shows its photo, favourite indicator, and availability status for the searched period.
- Changed: how many cars come back is a search parameter. It defaults to 10.
- Added: a calendar grid of the ten nearest cars appears under that list once their calendars are loaded, spanning from the day before until the day after the searched period.
- Changed: that grid shows reserved time and the period you searched as bars from 7:00 to 23:00. The hours appear when you point at a bar.

### Technical

- The search fetches `GET /calendar/cars` (all nearby cars, favourites first), `GET /calendar/list` (availability for the chosen period), and `GET /carprefs` (favourite car IDs) in parallel. Cars and rides stay on the response and are not stored.
- Car thumbnails are proxied from Degapp (`/api/cars/thumbnails/{pcId}`) through `GET /api/car-sharing/cars/[pcId]/picture` using the user's Play session.
- The calendar grid fetches `GET /calendarevents/car?id=&separator=` in parallel for the ten nearest cars after probing the first one, and fades in together with the tiles once ready. If that body is not reservation intervals, the grid stays out.
- Degapp datetime strings are parsed in the play connector. The week grid converts Degapp civil time with `@date-fns/tz`.
