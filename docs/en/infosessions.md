---
title: Infosessions
roles:
  - admin
---

# Infosessions

Every new member follows an infosession before they can borrow or share a car. Volunteers (hosts) plan the sessions, members enroll after
signing in, and after the session the host marks who was present. Open **Infosessions** in the admin menu to see and manage all sessions. Hosts
manage their own sessions under **My infosessions** in the volunteer area.

| Property             | Description                                                                                                                    |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Date and time        | When the session starts, in Belgian time.                                                                                      |
| Type                 | Car and bike borrowers, car owners, or other (with a short description). Bike sharing only exists for old sessions.            |
| Duration             | How long the session takes, used for calendar invitations. Usually 90 minutes.                                                 |
| Maximum participants | How many people can enroll. Leave it empty for no limit.                                                                       |
| District             | The district members see when they choose a session.                                                                           |
| Host                 | The volunteer who gives the session. Only admins can choose someone else.                                                      |
| Comments             | Practical information for enrolled people, such as how to find the place.                                                      |
| Online               | The session takes place online. Enrolled people get the meeting link instead of an address.                                    |
| Address              | Street, number, postcode, city and country. Only enrolled people, the host and admins see it.                                  |
| Registrations        | Number of enrolled people, and the maximum when there is one.                                                                  |
| Status               | Scheduled, cancelled, or completed once the attendance is closed. A past session that is still scheduled needs its attendance. |

## What happens automatically

- **Enrolling** sends a confirmation with the address or meeting link and a calendar link. A member can be enrolled for one upcoming session per
  type: enrolling for another session of the same type moves their place.
- **A day before** the session, enrolled people get a reminder. Car owners who did not fill in their car details yet are asked to do so.
- **Changing** the time or place emails everyone who is enrolled. **Cancelling** a session emails them too and frees their place.
- **Attendance**: from the start of the session the host marks each person present or absent, then closes the attendance. People not yet marked
  are set to absent.
- **After a car owner session** is closed, absent people get the "we missed you" email, and people who were present but have no car details yet
  get an email asking for them.
- **Car onboarding**: being present at a car owner session completes the infosession step of the owner's car onboarding. Admins can still
  confirm the step by hand.
- A session can only be deleted when nobody ever enrolled. Otherwise, cancel it.

## People in a session

On a session's page you see everyone who enrolled, with their attendance. For car owner sessions it also shows whether they started a car
onboarding and filled in their car details. You can:

- add a person (also to a past session, as an admin, to record history);
- mark attendance and add a note that only the host and admins see;
- unenroll someone.

A user's page in the admin area lists every infosession that person enrolled for, with the outcome.

## Switching from Degapp

Infosessions move from Degapp to this app in one go. Follow these steps on the day of the switch.

1. **Before**:
   - Try the whole switch on the staging app first.
   - Tell the hosts that they manage their sessions in the volunteer area from now on. Give them the **Infosession host** role.
   - Tell the membership approvers that attendance is now looked up on the user's page here.
   - Have the new website text ready.
2. **Turn off the infosession pages in Degapp.** The rest of Degapp stays online. Check that you can no longer enroll there.
3. **Import** the infosessions from Degapp. The import team does this and sends you a report. Wait for it.
4. **Finish the import**: on the **Infosessions** page, open **More** and click **Finish import**. Read the check first, then click **Run for
   real**. This links car onboardings to their session and emails everyone with an upcoming enrollment. Tick the box to also email the hosts.
   You can run it again: people who already got the email are skipped, but hosts get it again when the box is ticked.
5. **Turn on** the "native-infosessions" feature flag under **Feature flags**, then publish the website text.
6. **First week**:
   - Check the **Attendance needed** tab for past sessions that still need their attendance.
   - Follow up on emails that bounced.
