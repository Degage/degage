# Plan: native infosessions

Status: all decisions taken (D1–D8, Q1–Q4); District and user `pcId` built · 2026-12-20

Branch `feat/info-sessions`, on top of the open stack (stack #262): #259 `feat/user-pc-id` → #260 `feat/fix-migration-command` → #261
`feat/districts` → `staging`. Infosession work becomes the next PR in that stack.

Move infosessions out of the legacy Play app (degapp.be) into our own system. Our database becomes the master for **all** infosession
types. Volunteers ("infosessiegevers") manage their own sessions in the volunteer area. Members enroll after signing in, and car
onboarding switches from the Play connector to the new system behind a feature flag. Legacy data is imported by a separate project, and
we go live immediately after the import.

---

## 1. What exists today

### 1.1 Legacy (Play / degapp.be)

Legacy tables (from `schema.sql`):

| Table                  | Columns that matter                                                                                                                                                                                                                                                        |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `infosessions`         | `id`, `type` (`NORMAL`=borrowers, `OWNER`, `BICYCLE`, `OTHER`), `timestamp`, `address_id` (NOT NULL), `district_id`, `host_user_id`, `max_enrollees` (null/0 = unlimited), `comments` (4096), `description` (100, for type OTHER), `is_online`, `created_at`, `updated_at` |
| `infosessionenrollees` | PK (`infosession_id`, `enrollee_id`), `status` `ENROLLED` / `PRESENT` / `ABSENT`. Unenrolling deletes the row, so there is no history of cancellations.                                                                                                                    |
| `addresses`            | `country`, `city`, `zipcode`, `street`, `number`, `latitude`, `longitude`                                                                                                                                                                                                  |
| `districts`            | `name`, `description`, `location` (address), `email`, `contact_id` (the "wijkantenne"), contact visibility flags, `picture_id`                                                                                                                                             |
| `approvals`            | `approval_infosession`: the membership approval points to the session the user followed                                                                                                                                                                                    |
| `mailings`             | `INFOSESSION_ABSENT` / `INFOSESSION_PRESENT` with `mailing_infosession_id`: dedupe of follow-up mails                                                                                                                                                                      |
| `jobs`                 | `IS_REMINDER`, `IS_POST_INFOSESSION`: scheduled reminder and post-session jobs                                                                                                                                                                                             |
| `invitees`             | `skip_infosession`: family members invited by a member skip the infosession                                                                                                                                                                                                |
| `userroles`            | `INFOSESSION_ADMIN` is the legacy "infosessiegever" (host) role                                                                                                                                                                                                            |

How the legacy process works, from the specs and screenshots:

- **Host (infosessiegever)**: creates a session with a type, time, max participants, comments, a wijk and an address. Online sessions
  use a checkbox. The street is set to "online" and the Google Meet link is pasted into the comments.
- **Session detail**: a map, plus an enrollee table with name, car link with a "Simulatie OK" badge, postcode, attendance with
  unknown/present/absent buttons, contract/member status, and an unenroll action. "Gebruiker toevoegen" adds a user by name.
- **Admin**: a list of all sessions with Gepland and Voorbij tabs. The admin can edit any session, add people to any session (also past
  ones), and change attendance.
- **Members**: see the list with the district only. They enroll and get the address after enrolling, plus a mail 24 hours before.
  Unenroll has no id, so a member has **one active enrollment at a time**.
- **Online sessions** run on one shared Google account and calendar. Only one online session can run at a time on that account.

> ⚠️ The "Online infosessies via Google Meet" doc contains the shared Google account password in plain text. Rotate it and share access
> through Google delegation or a password manager instead. This is separate from the build.

### 1.2 Our app today

- **Infosessions only exist through the Play connector.**
  - `actions/play-infosession/list.ts` scrapes `/infosession` HTML and keeps only owner rows.
  - `play-connector/infosession.ts` enrolls and unenrolls with the user's Play session cookie.
  - `api/play-infosessions/*` serves this to the frontend.
- **Car onboarding**:
  - Fields: `infoSessionStatus` (`todo` → `enrolled` → `done`), `infoSessionDate`, and `infoSessionPcId` (the legacy `infosession_id`,
    stored as a string).
  - Enrolling requires a linked Play connector.
  - `done` is set **manually** by an admin (`confirm-info-session.ts`).
- **Users**:
  - `User.pcId Int? @unique` holds the legacy `user_id`; users are imported.
  - Users have no address, phone, status or district.
- **Roles**: database-driven (`Role` ↔ `Permission` codes). Only two permissions exist: `admin` and `volunteer`.
  - Guards: `withPermission` / `withAnyPermission` in the API, `callerHasPermission` in actions, `useAccess()` in the client.
- **Volunteer area**:
  - `app/app/volunteer` is an empty page inside `PublicShell`, gated on `volunteer` or `admin`.
  - It is reachable only through the app switcher.
- **Feature flags**:
  - Stored in the `FeatureFlag` table and seeded in `seeding/seed-feature-flags.ts`.
  - Read on the server with `isFeatureFlagEnabled(code)` and on the client through `GET /api/feature-flags`.
- **Email and cron**:
  - Emails are sent with `sendEmailByCode`, using templates seeded per locale.
  - Vercel cron is authorized with `CRON_SECRET`.
  - The pattern to copy is `nudge-preparation.ts`, which uses a `last…Email` timestamp for dedupe.
- **Missing pieces**: no audit table, no in-app notifications.

### 1.3 Already built for this plan (stack #262)

| What           | Where                                                                                                                                                                                                                 |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `User.pcId`    | Nullable, unique `Int`. A Play account can only be linked when its legacy user id matches. Filled by the user import.                                                                                                 |
| `District`     | `pcId` (unique), `name` (≤ 200), `description`, `email`, optional `hub` and `antenna` user (both `SetNull` on delete). Domain model with `hub` as IdName and `antenna` as UserReference, filter by query/hub/antenna. |
| District API   | `GET /api/districts` and `GET /api/districts/[id]` for any signed-in user; `POST`/`PUT`/`DELETE` and export for `admin`.                                                                                              |
| District admin | `/app/admin/districts` (list, form, export/import) under Geo settings; admin docs in en/nl/fr; release notes.                                                                                                         |
| Legacy links   | `buildLegacyUrl(LegacyEntity, pcId)` in `domain/legacy-url.ts`, based on `NEXT_PUBLIC_LEGACY_BASE_URL` (default `https://degapp.be`). Used for "Degapp" buttons on districts and users.                               |

---

## 2. Decisions

### 2.1 Taken

| #   | Decision                                                                                                                                                                         |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | **All session types** move. `bicycle` exists only for imported history: it cannot be picked when creating a session and is never listed for enrollment.                          |
| D2  | **Big bang.** Import, then go live from the app immediately. Every user with an active future enrollment, and every host with an upcoming session, gets an email about the move. |
| D3  | **Users are imported first.** Enrollments link to a real `User` resolved by `pcId`, which must exist. **No `pcId` on enrollments.**                                              |
| D4  | ✅ Built (#261). **`District` entity** with a `pcId` and a linked user, the **wijkantenne**. It is a building block in its own right, not only for legacy data.                  |
| D5  | **The import runs in another project.** We deliver the schema, an import contract (§7) and post-import steps in this app.                                                        |
| D6  | **No saved host locations.** The address is entered by hand on every session.                                                                                                    |
| D7  | **No public feed.** Infosessions are only visible after sign-in. The WordPress copy changes.                                                                                     |
| D8  | **A dedicated `meetingUrl`** for online sessions, shown to enrolled users only.                                                                                                  |

### 2.2 Answered follow-ups

| #   | Decision                                                                                                                                                                                                                                                                                                                                                                    |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | **Only the infosession pages of the legacy app are disabled at go-live** (menu item, list, detail, enroll/unenroll, and host/admin management). The rest of degapp.be stays online, so the Play connector, car onboarding (Play link, car creation), car sharing and the "Degapp" buttons keep working. No infosession writes can land in legacy after the import snapshot. |
| Q2  | **No attendance flows back to legacy.** Approvers look up attendance in our admin area (user detail → Infosessions). The automatic borrower membership unlock comes later with borrower onboarding.                                                                                                                                                                         |
| Q3  | **Hosts create `borrower` and `owner` sessions; admins can also create `other`.** `bicycle` is never creatable.                                                                                                                                                                                                                                                             |
| Q4  | **The wijkantenne is contact information only.** No rights and no notifications.                                                                                                                                                                                                                                                                                            |

---

## 3. Domain model

### 3.1 Prisma (sketch)

```prisma
enum InfosessionType {
  borrower   // legacy NORMAL ("Leners van auto of fiets")
  owner      // legacy OWNER ("Auto-eigenaar")
  bicycle    // legacy BICYCLE: import only, not creatable
  other      // legacy OTHER, uses typeDescription
}

enum InfosessionStatus {
  scheduled  // open for enrollment while in the future
  cancelled
  completed  // attendance closed by host/admin
}

enum InfosessionEnrollmentStatus {
  enrolled
  cancelled  // user, host or admin unenrolled; row kept for history
  present
  absent
}

enum InfosessionEnrollmentSource {
  self
  host
  admin
  import
}

// District already exists (#261). This plan only adds the back-relation:
//   infosessions Infosession[]

model Infosession {
  id                      String            @id @default(uuid())
  pcId                    Int?              @unique // legacy infosession_id
  type                    InfosessionType
  typeDescription         String?           @db.VarChar(100)
  status                  InfosessionStatus @default(scheduled)
  scheduledAt             DateTime
  durationMinutes         Int               @default(90)
  maxParticipants         Int? // null = unlimited (legacy 0 or null)
  comments                String?           @db.VarChar(4096) // shown to enrolled users
  hostId                  String? // required on create; nullable only for legacy rows without host
  host                    User?             @relation("InfosessionHost", fields: [hostId], references: [id])
  districtId              String?
  district                District?         @relation(fields: [districtId], references: [id], onDelete: Restrict)
  isOnline                Boolean           @default(false)
  meetingUrl              String?
  street                  String?
  houseNumber             String?
  postalCode              String?
  city                    String?
  countryCode             String?           @default("BE")
  latitude                Float?
  longitude               Float?
  cancelledAt             DateTime?
  cancellationReason      String?
  attendanceCompletedAt   DateTime?
  attendanceCompletedById String?
  reminderSentAt          DateTime?
  createdById             String?
  createdAt               DateTime          @default(now())
  updatedAt               DateTime          @updatedAt
  enrollments             InfosessionEnrollment[]

  @@index([status, scheduledAt])
  @@index([hostId, scheduledAt])
  @@index([districtId, scheduledAt])
}

model InfosessionEnrollment {
  id                   String                      @id @default(uuid())
  infosessionId        String
  infosession          Infosession                 @relation(fields: [infosessionId], references: [id], onDelete: Cascade)
  userId               String
  user                 User                        @relation(fields: [userId], references: [id])
  status               InfosessionEnrollmentStatus @default(enrolled)
  source               InfosessionEnrollmentSource @default(self)
  staffNote            String? // host + admin only
  enrolledAt           DateTime                    @default(now())
  cancelledAt          DateTime?
  attendanceMarkedAt   DateTime?
  attendanceMarkedById String?
  confirmationSentAt   DateTime? // also set by the go-live notice for imported rows
  reminderSentAt       DateTime?
  followUpSentAt       DateTime?
  createdAt            DateTime                    @default(now())
  updatedAt            DateTime                    @updatedAt

  @@unique([infosessionId, userId])
  @@index([userId, status])
}
```

`CarOnboarding` gets `infoSessionEnrollmentId String? @unique` (FK). The existing `infoSessionStatus` stays the value the step and the
readiness checks read; the new system updates it (§6). `infoSessionPcId` remains for the Play path and is used once to link imported
enrollments (§7.2).

Notes:

- **Backwards compatibility.**
  - The legacy keys are kept: `Infosession.pcId` and `District.pcId`.
  - An enrollment's legacy key (`infosession_id`, `enrollee_id`) can always be derived as (`Infosession.pcId`, `User.pcId`), so the
    importer can upsert on (`infosessionId`, `userId`) without a pcId column.
- **Address**: flat columns, as in legacy (`Town` is Belgium-only and requires a hub). The domain requires an address unless `isOnline`.
- **`durationMinutes`** is new; legacy has none. It is needed for the ICS file and the online overlap check. The importer sets 90.
- **District delete**: `Restrict` on `Infosession.districtId`, so deleting a district that has sessions fails with 409 through the
  existing `tryDeleteResource` FK mapping, instead of silently orphaning sessions. Mention this in `docs/{locale}/districts.md`.
- **Not carried over from legacy districts**: location, picture and contact-visibility flags. Add them when district pages need them.
- **Unenrolling keeps the row** as `cancelled`. Re-enrolling flips the same row back.

### 3.2 Domain files (`app/domain/`)

- `district.model.ts` and `district.filter.ts`: exist. Nothing to add.
- `infosession.model.ts`:
  - The schema, with `host`, `district` and `createdBy` as IdName.
  - Create and update input schemas. The address is refined against `isOnline`, `meetingUrl` must be a URL, and `type` cannot be `bicycle`.
  - `infosessionListItemSchema`: what any signed-in member sees. Time, type, district, host name, free places. No address, no meeting
    URL.
  - `infosessionForEnrolleeSchema`: adds the address, meeting URL and comments.
- `infosession.filter.ts`: `when` (`upcoming`/`past`), `type`, `districtId`, `hostId`, `status`, `query`, pagination and sort.
- `infosession-enrollment.model.ts`: the enrollment and the host-facing enrollee row. The row shows name, postcode (from the car
  onboarding when there is one), a car onboarding link and simulation status for owner sessions, plus attendance.
- Pure helpers, unit-tested:
  - `isEnrollable(session, now)`.
  - `freePlaces(session, activeCount)`.
  - `canEditSession(session, now)`.
  - `isAttendanceOpen(session, now)`.
  - `hasFollowedInfosession(enrollments, type)`.
  - `creatableTypes(access)`: hosts get `borrower` and `owner`; admins also get `other` (Q3).

---

## 4. Lifecycle

### 4.1 Session

```
           create (host/admin)
                │
                ▼
   ┌────── scheduled ───────┐
   │   (enrollable while    │  cancel (host/admin, notifies enrollees)
   │    in the future and   │──────────────────────► cancelled
   │    not full)           │
   └──────────┬─────────────┘
              │ start time passes → enrollment closes, attendance opens
              │ host/admin closes attendance (no one left "enrolled")
              ▼
          completed ──► follow-up mails, car onboarding updates
```

- **Edit**: host or admin, while `scheduled`.
  - Changing the time, address, online flag or meeting URL **notifies active enrollees**.
  - Lowering `maxParticipants` below the current count is refused.
- **Delete**: only when there are no enrollments. Otherwise the session must be cancelled.
- **Overlap guard**: an online session that overlaps another online session is rejected, because they share one Meet account. An
  in-person session where the same host already has one at that time gets a warning.

### 4.2 Enrollment

```
 enroll ──► enrolled ──unenroll──► cancelled ──re-enroll──► enrolled
               │
               │ attendance marked (from start time)
               ▼
        present | absent   (host until completed, admin always)
```

Business rules:

1. **Self-enrollment** requires the session to be `scheduled`, in the future, not full and not `bicycle`. The capacity check and insert
   run in one transaction that locks the session row (`SELECT … FOR UPDATE`).
2. **One active future enrollment per user per type.** Enrolling in another session of the same type moves the enrollment: the old one
   is cancelled and the new one created.
3. **Host or admin adds a user**: the capacity check can be overridden with a confirm. Users can be added to past sessions (admin only),
   together with their attendance.
4. **Unenroll** is possible by the user until the start time, and by host or admin before `completed`.
5. **Attendance**: "close session" requires that no enrollee is still `enrolled`; the UI offers "mark remaining as absent". Admins can
   change attendance after completion. That sends a follow-up only if none was sent before.

### 4.3 Side effects

| Trigger                                                    | Effect                                                                                                                 |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| enrolled                                                   | confirmation mail with address or meeting link and an ICS file; for owner sessions, linked car onboarding → `enrolled` |
| unenrolled                                                 | car onboarding → `todo`, link cleared                                                                                  |
| session changed                                            | "changed" mail to active enrollees                                                                                     |
| session cancelled                                          | "cancelled" mail with a link to choose another session; enrollments → `cancelled`; car onboardings → `todo`            |
| 24 h before start (cron)                                   | reminder mail. Owner sessions without car data add a "fill in your car details" block.                                 |
| owner session: present                                     | car onboarding → `done` (the manual admin confirm stays as an override)                                                |
| owner session: absent, after `completed`                   | "Jammer, je was er niet" mail with a link to enroll again or say you're no longer interested; car onboarding → `todo`  |
| owner session: present without car data, after `completed` | "Vul de gegevens van je wagen in" mail with a link to the car onboarding                                               |
| borrower session: present                                  | visible on the user's history in admin; approvers check it there (Q2). Automatic membership unlock comes later.        |

Mail dedupe uses the timestamps on the enrollment (`confirmationSentAt`, `reminderSentAt`, `followUpSentAt`).

---

## 5. Access model

New permissions in `permission.model.ts`, seeded in `seed-access-roles.ts`, with labels in `role-form.tsx` and i18n:

| Permission          | Grants                                                                                                                                 |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `infosession-host`  | Volunteer area → "My infosessions": create sessions as host, edit or cancel their own, see their enrollees, add users, mark attendance |
| `infosession-admin` | Admin area → all sessions, any host, past sessions, attendance after completion. Districts CRUD stays on `admin`.                      |

- **New system role** `infosession-host` ("Infosessiegever"), carrying `volunteer` + `infosession-host`. The importer assigns it to
  legacy `INFOSESSION_ADMIN` users (§7). Admins grant it later through the existing user form.
- **Ownership check** goes into the action helper `assertCanManageInfosession(caller, session)`: host of the session, or
  `infosession-admin` / `admin`. Routes use `withAnyPermission([...])` and the action narrows it down.
- **Privacy**:
  - Hosts see name, postcode, and for owner sessions the car onboarding link and simulation status of **their own enrollees only**.
  - "Add user" for hosts is an exact match on email or name only. No browsing of the member list.
  - The address and meeting URL go only to enrolled users, the host and admins.
- **Districts**: already readable by any signed-in user and writable by `admin` only, which is what hosts and members need. Nothing to add.

---

## 6. Feature flag, member side and car onboarding

Flag `native-infosessions` (default off, seeded). It is switched on right after the import (§8, switch-over section of the admin docs). Until then the code can ship to
production dark.

**Flag off**: everything works as today (Play connector for car onboarding). Admin pages stay visible to admins, so the import can be
checked before go-live.

**Flag on**:

- **Member page** `/app/infosessions`, after sign-in, for every type except `bicycle`. It is the replacement for the legacy menu item.
  - The list: upcoming sessions per type, with district, time, host and free places.
  - Enrolled sessions show the address or meeting link, comments, an ICS download and unenroll.
  - The user's history (followed, absent).
- **Car onboarding info session step**:
  - Lists owner sessions from our DB through a shared `InfosessionListItem` view model. The Play adapter maps into it too, so
    `info-session-step.tsx` keeps a single rendering path.
  - Enroll and unenroll call the native enrollment actions and store `infoSessionEnrollmentId`. The Play-connector prerequisite
    (`isPlayConnectorSectionComplete`) is dropped.
  - Auto `done`: an owner who already has a `present` owner enrollment, imported history included, gets `done` on onboarding
    create or load.
- **Volunteer "My infosessions"** is visible.
- **Rollback**: switching the flag off after go-live is not clean. The legacy infosession pages are disabled (Q1), and native enrollments do not exist in Play.
  Treat the flag as a go-live switch, not a long-term toggle, and remove the Play infosession code in a follow-up once it has been
  stable for a while.

---

## 7. Import (done in the other project)

### 7.1 Contract for the importer

The importer writes directly to our Postgres. Order matters, and every step is an upsert so it can be re-run.

1. **Users**: already imported with `User.pcId`. Enrollment and host rows whose user is missing are an **import error**, not a skip (D3).
2. **Districts**: upsert by `pcId`.
   - Copied as is: `name`, `description`, `email`.
   - `antennaId` comes from `district_contact_id` through `User.pcId`.
   - `hubId` is set by mapping, or left null.
3. **Infosessions**: upsert by `pcId`, with these mappings:
   - **Type**: `NORMAL`→`borrower`, `OWNER`→`owner`, `BICYCLE`→`bicycle`, `OTHER`→`other` (with `typeDescription`).
   - **Address**:
     - `max_enrollees` 0 → null.
     - `is_online`, or street "online" → `isOnline = true`, with the address fields cleared. `meetingUrl` is extracted from `comments`
       (`https://meet.google.com/...`), and the comments are kept.
     - Coordinates come from `addresses`. `durationMinutes` = 90.
   - **Host**: `hostId` from `host_user_id` through `User.pcId`.
   - **Status**: past sessions whose enrollees are all `PRESENT` / `ABSENT` → `completed` with `attendanceCompletedAt` = the import
     time. Everything else → `scheduled`; past sessions still holding `ENROLLED` show up as "attendance needed".
4. **Enrollments**: upsert on (`infosessionId`, `userId`), with `source = import` and the status mapped one to one.
   - Past sessions: set `confirmationSentAt`, `reminderSentAt` and `followUpSentAt` to the import time, so **no mail fires for
     history**.
   - Future sessions: leave `confirmationSentAt` **null**, because the go-live notice sets it (§7.2). Set `reminderSentAt` only for
     sessions starting within 24 h of the import, since legacy may already have sent that reminder.
5. **Host role**: `UserRole` for the `infosession-host` role, for every legacy `INFOSESSION_ADMIN` user.
6. **Report**: counts per type and year compared with legacy, and every missing user.

Ship this contract as `docs/en/infosessions-import.md` (technical) together with the schema migration, so the other project can build
against it.

### 7.2 Post-import steps in this app

An admin-only action (the **Finish import** button, or `POST /api/infosessions/post-import`; dry run by default). It is idempotent:

1. **Link car onboardings**: for each onboarding with `infoSessionPcId`, find the session by `pcId` and the owner's enrollment.
   - Set `infoSessionEnrollmentId`.
   - If the enrollment is `present`, set `infoSessionStatus = done`.
   - If it is `enrolled`, keep it `enrolled`.
   - If there is no enrollment, set `todo`.
2. **Go-live notice to enrollees**: for every `enrolled` enrollment in a future session with `confirmationSentAt` null, send
   `infosession-migration-notice-email` and set `confirmationSentAt`. The mail says the enrollment moved, gives the session details, and
   links to `/app/infosessions` to view or unenroll.
3. **Go-live notice to hosts**: for every host with an upcoming session, send `infosession-host-migration-notice-email`. It explains
   that sessions are now managed in the volunteer area and links to "My infosessions".
4. **Report**: onboardings linked or unlinked, mails sent or failed.

---

## 8. Go-live: part of the feature docs

There is no separate runbook. The switch-over is a section of the feature docs, written in the same change that ships the post-import
action (phase 5), so the steps match what the app really offers.

**Admin docs** (`docs/{locale}/infosessions.md`, role `admin`, en/nl/fr), section "Switching from Degapp". Plain language, no code:

1. **Before**:
   - Try the whole switch on staging first.
   - Brief the hosts, and the membership approvers (attendance is now looked up in the admin area).
   - Have the new website text ready.
2. **Turn off the infosession pages in Degapp.** The rest of Degapp stays online. Check that you can no longer enroll there.
3. **Import** the infosessions from Degapp. This is done by the import team; wait for their report.
4. **Finish the import**: on the infosessions list, click **Finish import**. Read the dry-run report first, then confirm. This links
   car onboardings and emails everyone who is enrolled, and every host.
5. **Turn on** the "native infosessions" feature flag, then publish the website text.
6. **First week**:
   - Check the list of past sessions that still need attendance.
   - Follow up on emails that bounced.

**Technical docs** (`docs/en/infosessions-import.md`, role `technical`): the import contract (§7.1), the post-import script
(`POST /api/infosessions/post-import`), the flag code `native-infosessions`, and what to watch in the logs (enroll errors, the reminder cron).

---

## 9. Screens

### 9.1 Volunteer area (`/app/volunteer`): host

The volunteer home becomes a card grid of tools, each gated on its permission. The first tool is **My infosessions**.

- `/app/volunteer/infosessions`: my sessions, with Upcoming and Past tabs. Columns: time, type, district, registrations/max, status
  (needs attendance, completed, cancelled).
- `/app/volunteer/infosessions/new` and `/[id]/edit`: a form with type, date and time, duration, max participants, district, comments,
  and online toggle → meeting URL; otherwise a manual address (D6) with optional coordinates.
- `/app/volunteer/infosessions/[id]`:
  - Details with a map or link.
  - The enrollee table, with an attendance toggle and "all remaining absent / close session".
  - Owner sessions show the car onboarding link and simulation status.
  - A staff note per enrollee, "add user", and cancel session.

The pages are mobile-first, because attendance is marked on a phone at the session.

### 9.2 Admin area: admins

- `/app/admin/infosessions`:
  - **List**: Upcoming and Past tabs. Filters: type, district, host, status, plus a "needs attendance" filter. Export.
  - **Detail and form**: the same components as the volunteer screens, plus a host picker, past sessions, adding users to past
    sessions, and attendance after completion.
- `/app/admin/districts`: ✅ built. Optional extra: an "Infosessions" count or link per district.
- **"Degapp" button on imported infosessions**: add `LegacyEntity.INFOSESSION` to `buildLegacyUrl`, like districts and users, so admins
  can compare an imported session with legacy before go-live. Confirm the legacy detail path first. After go-live the legacy app
  stays online apart from its infosession pages (Q1), so the user and district buttons keep working. Hide only the infosession button
  after go-live.
- **Post-import action** (§7.2): a button on the infosessions list, behind a confirm, showing the dry-run report first.
- **User detail**: an "Infosessions" section with history per type and a manual "add to session".
- **Car onboarding detail**: shows the linked session and enrollment status. The manual confirm stays as an override.

### 9.3 Member

- `/app/infosessions` (§6), with an entry in the signed-in navigation.
- The car onboarding info session step (§6).

Form, detail and enrollee components are shared in `app/app/infosessions/components/` and switched through props.

---

## 10. API surface

| Route                                                            | Guard                                     | Purpose                                                                                         |
| ---------------------------------------------------------------- | ----------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `GET /api/infosessions`                                          | auth                                      | Members: upcoming list items. Hosts and admins: search with filters (hosts scoped to their own) |
| `POST /api/infosessions`                                         | host / admin                              | Create (host forced to self for hosts)                                                          |
| `GET/PUT/DELETE /api/infosessions/[id]`                          | auth (shape by role) / host (own) / admin | Read (enrollee shape if enrolled), update, delete when empty                                    |
| `POST /api/infosessions/[id]/cancel`                             | host (own) / admin                        | Cancel and notify                                                                               |
| `POST /api/infosessions/[id]/complete`                           | host (own) / admin                        | Close attendance                                                                                |
| `POST /api/infosessions/[id]/enroll`, `.../unenroll`             | auth                                      | Self-enroll and unenroll                                                                        |
| `GET /api/infosessions/[id]/calendar.ics`                        | enrolled user / host / admin              | Calendar file                                                                                   |
| `GET/POST /api/infosessions/[id]/enrollments`                    | host (own) / admin                        | Enrollee rows, add user                                                                         |
| `PATCH/DELETE /api/infosessions/[id]/enrollments/[enrollmentId]` | host (own) / admin                        | Attendance, staff note, unenroll someone                                                        |
| `GET /api/infosessions/me`                                       | auth                                      | My enrollments and history                                                                      |
| `POST /api/infosessions/post-import`                             | admin                                     | §7.2 (`?dryRun=true`)                                                                           |
| `/api/districts`, `/api/districts/[id]`, `/api/districts/export` | read: auth; write: admin                  | ✅ Built (#261)                                                                                 |
| `GET /api/cron/infosession-reminders`                            | cron secret                               | Hourly: 24 h reminders, follow-ups                                                              |

The car onboarding routes (`/api/car-onboardings/[id]/info-session/{enroll,unenroll}`) keep their paths and switch implementation on
the flag.

---

## 11. Emails

New templates in `TemplatesEnum` and `emailTemplateCodeValues`, seeded in en/nl/fr, using the `button-email` design:

1. `infosession-enrollment-confirmation-email`: time, address or meeting link, comments, ICS link
2. `infosession-reminder-email`: 24 h before. Owner variant adds a "fill in your car details" block when there is no car data.
3. `infosession-changed-email`
4. `infosession-cancelled-email`: with a link to pick another session
5. `infosession-owner-absent-email`: text from the spec
6. `infosession-owner-present-no-car-email`: text from the spec, with the link going to the car onboarding
7. `infosession-migration-notice-email`: go-live, to enrollees
8. `infosession-host-migration-notice-email`: go-live, to hosts

Cron `GET /api/cron/infosession-reminders` runs hourly (`0 * * * *`):

- Reminders for sessions that start in 23–25 h with an empty `reminderSentAt`.
- Follow-ups for `completed` owner sessions with an empty `followUpSentAt`.
- Documented in `docs/en/cron.md`.

---

## 12. Phases (one PR each)

| Phase                               | Scope                                                                                                                                                                                                                                                                                                                                                                                                                         | Done when                                                                       |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| **0. Foundations** ✅               | `User.pcId` (#259), migrate command fix (#260), `District` + admin + legacy links (#261)                                                                                                                                                                                                                                                                                                                                      | Stack #262 merged into `staging`                                                |
| **1. Core backend**                 | Prisma models (`Infosession`, `InfosessionEnrollment`, `District.infosessions` back-relation, `CarOnboarding.infoSessionEnrollmentId`). Domain models, filters, helpers. Storage and actions: CRUD, enroll/unenroll with locking, attendance, cancel, complete. Permissions + `infosession-host` role seed + flag seed. API routes. Unit tests per layer + builders. **Import contract doc**, so the other project can start. | Every action and route is tested; the other project has the schema and contract |
| **2. Admin area**                   | Infosessions list, detail and form, with an optional "Degapp" link. User detail history. Nav, i18n, admin docs (`docs/{locale}/infosessions.md`; update `districts.md` for the delete rule), `unreleased/native-infosessions.md`.                                                                                                                                                                                             | Admins can run sessions end to end                                              |
| **3. Volunteer area**               | Volunteer home tool grid, "My infosessions" (shared components), mobile attendance flow                                                                                                                                                                                                                                                                                                                                       | A non-admin host can create a session and mark attendance on a phone            |
| **4. Member side + car onboarding** | `/app/infosessions`, ICS, `InfosessionListItem` adapter, native enroll in the onboarding step, auto `done`. Tests for both flag states.                                                                                                                                                                                                                                                                                       | On staging with the flag on, a borrower and an owner can enroll and complete    |
| **5. Emails + cron + post-import**  | Templates 1–8, hourly cron, change/cancel notifications, post-import action and script, "Switching from Degapp" section in the admin docs (§8)                                                                                                                                                                                                                                                                                | Staging dry run of import → post-import → mails is clean                        |
| **6. Go-live**                      | Follow the "Switching from Degapp" section in the admin docs (§8)                                                                                                                                                                                                                                                                                                                                                             | Flag on in production                                                           |
| **Later**                           | Automatic borrower membership unlock + family skip (Q2), waitlist, Google Calendar/Meet automation, districts on users, removing the Play infosession code                                                                                                                                                                                                                                                                    | —                                                                               |

Phases 2, 3 and 5 only depend on phase 1. Phase 4 needs phase 1 (and phase 2 helps with testing). Phase 6 needs everything.

---

## 13. Risks

- **Legacy writes after the snapshot** (Q1): if the infosession pages in degapp.be are not fully disabled (an enroll URL still works,
  or a host still has a bookmark), data lands in legacy after the import. Test the shutdown on the legacy staging first, and check
  `/infosession/enroll` and the admin pages directly, not only the menu.
- **Play infosession code after go-live**: the Play connector keeps working, but its infosession endpoints are gone. With the flag on,
  nothing in our app should call them. Remove that code in a follow-up (§12 Later).
- **Missing users at import** (D3): the importer fails loudly. Run the user import right before the infosession import.
- **Overbooking under concurrency**: covered by locking the session row; add a test with parallel enrolls.
- **Notice mail volume at go-live**: send in batches through the existing Resend path, and record `confirmationSentAt` per row, so a
  re-run only sends to the rows that are left.
- **Time zones**: store UTC, and render and accept input in `Europe/Brussels`. Move `PLAY_TIME_ZONE` to a shared constant.
- **Privacy**: hosts see enrollee data, so scope it tightly (§5).
- **No clean rollback** after go-live (§6).
