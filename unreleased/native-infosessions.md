### Public features

- Added: members can enroll for an infosession in the app, see the address or meeting link once enrolled, add it to their calendar and cancel their place.
- Added: enrolled members get a confirmation, a reminder the day before, and an email when the session changes or is cancelled.
- Changed: the car onboarding info session step uses the app's own infosessions once they are switched on, and is completed automatically when the owner was present.
- Added: the infosessions page lets members choose between sessions for borrowers and for car owners, with the matching guidelines.
- Added: the dashboard shows an infosessions card, with your next session when you are enrolled.
- Fixed: the header no longer shifts sideways when the account or language menu opens.

### Admin features

- Added: admins manage all infosessions: plan, change, cancel, add people (also to past sessions), mark attendance and keep notes.
- Added: volunteers with the infosession host role plan and run their own infosessions in the volunteer area, also on a phone.
- Added: car owners get the "we missed you" or "fill in your car details" email after the attendance is closed.
- Added: a user's page lists the infosessions that person enrolled for, with the outcome.
- Added: infosessions can be exported as CSV or JSON from the admin list.
- Added: a "Finish import" action links car onboardings to imported enrollments and tells enrollees and hosts about the move from Degapp.
- Changed: a district used by an infosession can no longer be deleted.

### Technical

- Added the `Infosession` and `InfosessionEnrollment` models (legacy `pcId` on sessions), `CarOnboarding.infoSessionEnrollmentId`, the `infosession-host` / `infosession-admin` permissions, the `infosession-host` system role and the `native-infosessions` feature flag.
- Added an hourly cron `GET /api/cron/infosessions`; set up the Vercel cron with `CRON_SECRET` as for the other jobs.
- Added eight infosession email templates; run the email template seed on deploy.
- The import contract for the legacy importer is in `docs/en/infosessions-import.md`.
- `pnpm db:anonymize` clears infosession addresses, coordinates, meeting links, comments, cancellation reasons and enrollment staff notes.
