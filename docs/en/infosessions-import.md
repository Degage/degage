---
title: Infosessions (technical)
roles:
  - technical
---

# Infosessions: technical notes and import contract

Infosessions are master data in this app. The legacy Degapp tables are imported once by a separate project, after which the
`native-infosessions` feature flag is switched on. The admin steps for the switch are in the admin doc
[Infosessions](./infosessions.md#switching-from-degapp).

## Layers

| Layer   | Where                                                                                                                                                                                                                                                                                  |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Domain  | `app/domain/infosession.model.ts` (session, input, member views, rules), `infosession-enrollment.model.ts`, `infosession.filter.ts`, `infosession-onboarding.ts` (car onboarding sync decision), `infosession-ics.ts`, `infosession-email.ts`, `infosession-time.ts` (Europe/Brussels) |
| Storage | `app/storage/infosession/` (sessions, enrollments with a row lock on enroll, user lookup), `app/storage/car-onboarding/car-onboarding.info-session.ts`                                                                                                                                 |
| Actions | `app/actions/infosession/`: `actor.ts` (rights and flag), `manage.ts`, `enrollment.ts`, `emails.ts`, `car-onboarding-sync.ts`, `scheduled.ts`, `post-import.ts`, `calendar.ts`                                                                                                         |
| API     | `app/api/infosessions/**`, `app/api/users/[id]/infosessions`, `app/api/cron/infosessions`                                                                                                                                                                                              |
| UI      | Shared components in `app/app/infosessions/components/`; pages under `app/app/admin/infosessions`, `app/app/volunteer/infosessions` and `app/app/infosessions`                                                                                                                         |

## Rights

| Permission          | Effect                                                                                        |
| ------------------- | --------------------------------------------------------------------------------------------- |
| `infosession-host`  | Create sessions (types borrower and owner) hosted by yourself, manage your own sessions.      |
| `infosession-admin` | Manage every session, pick any host, create type `other`, edit history. `admin` implies this. |

The system role `infosession-host` (seeded) carries `volunteer` + `infosession-host`. Members (any signed-in user) list open sessions, enroll
and unenroll themselves. They see the address and meeting link only once enrolled.

## Feature flag

`native-infosessions` (seeded off). When off, members and hosts get `404 infosessions_disabled` and car onboarding keeps using the Play
connector. Admins can use everything to prepare the switch. When on, the car onboarding info session step enrolls through
`/api/car-onboardings/{id}/info-session/enroll` with `{ infosessionId }` instead of the Play enroll id.

## Cron

`GET /api/cron/infosessions`, hourly (`0 * * * *`), see [Cron jobs](./cron.md). It sends the reminder for sessions starting in the next 24 hours
(skipping people confirmed in the last 12 hours) and the owner follow-ups for completed owner sessions. Dedupe uses
`InfosessionEnrollment.reminderSentAt` / `followUpSentAt` and `Infosession.reminderSentAt`.

## Import contract

The importer writes directly to Postgres. Every step is an upsert, so it can be re-run. Import users first: every host, antenna and enrollee
must resolve through `User.pcId`; a missing user is an import error.

1. **Districts**: upsert `District` by `pcId` (`districts.district_id`). `name`, `description`, `email` as is. `antennaId` from
   `district_contact_id` through `User.pcId`. `hubId` by mapping, or null.
2. **Infosessions**: upsert `Infosession` by `pcId` (`infosessions.infosession_id`).

   | Legacy                                     | Target                                                                                                  |
   | ------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
   | `infosession_type`                         | `NORMAL`→`borrower`, `OWNER`→`owner`, `BICYCLE`→`bicycle`, `OTHER`→`other`                              |
   | `infosession_description`                  | `typeDescription`                                                                                       |
   | `infosession_timestamp`                    | `scheduledAt` (UTC)                                                                                     |
   | —                                          | `durationMinutes` = 90                                                                                  |
   | `infosession_max_enrollees`                | `maxParticipants`; `0` → null                                                                           |
   | `infosession_comments`                     | `comments` (kept as is)                                                                                 |
   | `infosession_host_user_id`                 | `hostId` through `User.pcId`                                                                            |
   | `infosession_district_id`                  | `districtId` through `District.pcId`                                                                    |
   | `infosession_is_online` or street "online" | `isOnline = true`, address columns null, `meetingUrl` = first `https://meet.google.com/…` in `comments` |
   | `addresses.*`                              | `street`, `houseNumber`, `postalCode`, `city`, `countryCode` (`België` → `BE`), `latitude`, `longitude` |
   | `infosession_created_at` / `updated_at`    | `createdAt` / `updatedAt`                                                                               |

   Status: a past session whose enrollees are all `PRESENT` or `ABSENT` → `completed` with `attendanceCompletedAt` = import time. Everything
   else → `scheduled` (past ones then show under "Attendance needed").

3. **Enrollments**: upsert `InfosessionEnrollment` on (`infosessionId`, `userId`), `source = import`, status `ENROLLED`/`PRESENT`/`ABSENT` →
   `enrolled`/`present`/`absent`. So that no mail fires for history:
   - past sessions: set `confirmationSentAt`, `reminderSentAt` and `followUpSentAt` to the import time;
   - future sessions: leave `confirmationSentAt` null (the post-import step sends the move notice and sets it). Set `reminderSentAt` only for
     sessions starting within 24 hours of the import, and also `Infosession.reminderSentAt` for those sessions.
4. **Host role**: insert `UserRole` with the `infosession-host` role for every legacy `userroles.INFOSESSION_ADMIN` user.
5. **Report**: counts per type and year compared with legacy, and every missing user.

## Post-import

`POST /api/infosessions/post-import?dryRun=true|false&includeHostNotices=true|false` (admin), also behind the **Finish import** button. It links
every car onboarding with `infoSessionPcId` to the owner's imported enrollment (status follows attendance), sends
`infosession-migration-notice-email` to every upcoming `enrolled` enrollment with `confirmationSentAt` null, and optionally
`infosession-host-migration-notice-email` to hosts with upcoming sessions. Enrollee notices are stamped, so re-runs skip them; host notices are
not stamped.

## Logs to watch after go-live

- `infosessionEmail` exceptions (failed sends) and `syncCarOnboardingsWithEnrollment` exceptions.
- `/api/cron/infosessions` runs in the Vercel cron logs.
- 409 `infosession_full` spikes on popular sessions.
