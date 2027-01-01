---
title: Onboardings
roles:
  - admin
---

# Onboardings

Car onboarding is a multi-step process that collects vehicle and user details before a car can fully join the platform.

## Preparation

During preparation, the system gathers contact information and car characteristics in separate steps. A preparation status tracks whether the
required input is complete and whether further edits are allowed.

Admins manage preparation in the admin zone under **Onboardings** (list and tabbed detail: owner, user info, car info, insurer, road assistance
plan, car value, car name & start date, finalize). After preparation, a second menu **Onboarding** holds later steps.

When a car onboarding is created, operations receives an email with a link to it in the admin zone. If an owner is already set at creation, the
owner also receives a welcome email with a link to continue the public onboarding. The same owner welcome email is sent when an admin later
assigns an owner for the first time.

On the list, search also matches the owner's name and email. You can filter the list by owner.

### Owner

Assigns the car onboarding owner and shows whether they have linked their legacy Dégage account (Play connector).

This step is complete when the owner has a Play connector record configured.

### Info session

The owner enrolls in an upcoming Degapp info session for car owners during the public onboarding flow. Only owner sessions are listed.

| Status   | Meaning                                                                |
| -------- | ---------------------------------------------------------------------- |
| Todo     | The owner has not enrolled in an info session yet.                     |
| Enrolled | The owner enrolled in a session; waiting for admin attendance confirm. |
| Done     | An admin confirmed the owner attended the enrolled info session.       |

The owner can enroll in only one session at a time. To choose a different session, they must unenroll first.

Owner details, car info, and existing insurance stay available before the owner connects a Degapp account. Enrolling unlocks the later
preparation steps: road assistance, car value, and car name and start date once insurance is complete. Admin confirmation of attendance is still
required before the info session step is marked complete and preparation can be finalized.

This step is complete when info session status is **Done**.

### User info

Collects the owner's contact details: street, house number, town, and phone.

This step is complete when street, house number, town, and phone are all filled in.

### Car info

Collects vehicle characteristics: brand, fuel type, car type (or free-text other), mileage, seats, first registration date, van flag, purchased
car flag, new car flag, purchase price, depreciation per km, registration certificate scans (front and back), inspection certificate, pink form,
and proof of purchase.

| Property                       | Description                                                                                            |
| ------------------------------ | ------------------------------------------------------------------------------------------------------ |
| Brand                          | Vehicle brand.                                                                                         |
| Fuel type                      | Fuel or powertrain type.                                                                               |
| Car type                       | Catalog car type, or free-text other if not in catalog.                                                |
| Mileage                        | Odometer reading in km.                                                                                |
| Seats                          | Number of seats.                                                                                       |
| First registered               | Date of first registration.                                                                            |
| Van                            | Whether the vehicle is a van.                                                                          |
| Purchased car                  | Whether the vehicle was purchased (set at creation).                                                   |
| New car                        | Whether the vehicle is new (set at creation).                                                          |
| Purchase price                 | Purchase price.                                                                                        |
| Registration certificate front | Scan or photo of the front of the registration document.                                               |
| Registration certificate back  | Scan or photo of the back of the registration document.                                                |
| Inspection certificate         | Valid vehicle inspection report (required for cars older than 4 years).                                |
| Pink form                      | Vehicle transfer form (pink form) for purchased used cars.                                             |
| Proof of purchase              | Invoice or purchase document for new purchased cars. The purchase price including VAT must be visible. |
| Proof of purchase price        | Purchase amount including VAT read from the proof of purchase.                                         |

Uploaded document images are checked automatically before they are saved. If a photo is unclear or does not match the expected document type,
the upload is rejected and the user is asked to upload a clear photo. The registration certificate front can also prefill VIN, licence plate,
and first registration date when those fields are still empty. A proof of purchase must show the purchase price including VAT.

When the owner uploads or replaces a pink form, operations receives an email with a link to the onboarding. Uploads done by an admin do not send
that email.

This step is complete when brand, fuel type, and car type are all set, and all required documents for the car situation are uploaded:
registration certificate front and back when the car was not purchased; inspection certificate additionally when the car is older than four
years; pink form when the car was purchased and is not new; proof of purchase when the car was purchased and is new.

### Insurer

Records whether the car already has an insurance contract and, when applicable, the current insurance company and contract start date.

| Property                        | Description                                                                                                    |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Has insurance contract          | Whether the owner already has an insurance contract for this car.                                              |
| Insurer                         | Current insurance company (shown when has insurance contract is enabled).                                      |
| Insurer contract start          | Date the current insurance contract started (when has insurance contract is enabled). Cannot be in the future. |
| Insurer announced rate increase | Whether the insurer announced a premium increase (shown when the contract started within the last year).       |

| Status         | Meaning                                                                                |
| -------------- | -------------------------------------------------------------------------------------- |
| Not applicable | The car has no existing insurance contract to record; insurer fields are not required. |
| Todo           | Has insurance contract is enabled; insurer details can be filled in later.             |
| Ready          | Has insurance contract is enabled and insurer details are filled in.                   |

The system sets insurer status automatically on save. When **Has insurance contract** is off, status becomes **Not applicable** and insurer
fields are cleared.

The owner can update insurer details via a partial update while status is **Todo**. Insurer details are not required in the same submission as
the has insurance contract flag.

This step is complete when insurer status is not **Todo**.

### Road assistance plan

Records whether the car already has road assistance. The owner must choose one of two answers. The question starts unanswered, so neither answer
is assumed. A newly purchased car uses the same choice. Choosing a desired plan from the catalog is currently not required.

| Property                               | Description                                                                                                                                          |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Has existing road assistance plan      | Required choice: the owner has road assistance for this car, or does not have it yet. Starts unanswered. A newly purchased car uses the same choice. |
| Existing road assistance plan name     | Name of the current road assistance plan. Required when the owner has road assistance for this car. Hidden otherwise.                                |
| Existing road assistance plan end date | End date of the current road assistance plan. Required when the owner has road assistance for this car. Hidden otherwise.                            |

| Status | Meaning                                                                                                                                   |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Todo   | No choice yet, or the owner has road assistance but the plan name or end date is missing.                                                 |
| Ready  | The owner does not have road assistance yet, or has it and both the plan name and end date are filled in. A desired plan is not required. |

The system sets road assistance plan status automatically on save. When the owner does not have road assistance yet, the existing plan name and
end date are cleared.

The owner can update road assistance plan details via a partial update while status is **Todo**.

This step is complete when road assistance plan status is not **Todo**.

### Car value

Negotiates the estimated current value of the vehicle between admin and owner.

| Status   | Meaning                                                                       |
| -------- | ----------------------------------------------------------------------------- |
| Todo     | Initial state; waiting for an admin car value proposal.                       |
| Proposal | Admin proposed a car value; the owner may submit a counter proposal or agree. |
| Counter  | Owner submitted a counter proposal; waiting for admin response.               |
| Resolved | Owner agreed to the proposed car value; the car value subprocess is complete. |

When an admin changes the car value while status is **Todo** or **Counter**, the status moves to **Proposal** automatically.

The owner can submit a counter proposal (value and optional message) while status is **Proposal**, which moves status to **Counter**. The owner
can agree while status is **Proposal**, which moves status to **Resolved**.

When the owner submits a counter proposal, operations receives an email with the proposed value, the counter value, the owner's message, and a
link to the onboarding. Changes made by an admin do not send that email.

Admins can overrule the agreement on the car value tab when the owner has explicitly agreed outside the normal in-app flow.

This step is complete when car value status is **Resolved**.

### Car name and share start date

Chooses a unique name for the car and when it becomes available for sharing. The car name is 3–13 characters, uses letters and digits only (no
special characters or dashes), and must not already exist in the legacy Play fleet or on another car onboarding. The share start date is always
the first of a month. The earliest allowed month depends on the insurance details. Without an existing insurance contract, the earliest month is
the first of this or next month (the current month only on the 1st). Insurers marked for instant onboarding skip the usual insurance waiting
period with the same earliest month. The latest allowed month is 18 months from today. A date already saved (including by an admin) stays until
insurance details that affect the earliest date change. Admins may still set the current month after it has started.

| Property         | Description                                                         |
| ---------------- | ------------------------------------------------------------------- |
| Car name         | Unique name for the car (3–13 characters, letters and digits only). |
| Share start date | First day of the month when car sharing is planned to start.        |

This step unlocks only after the insurer step is complete. Changing insurance details that affect the earliest date clears the chosen share
start date so the owner must pick again.

This step is complete when a valid car name and a share start date are set.

### Car stickers

The owner can choose extra sticker designs from the catalog during the public onboarding flow. Extra stickers are optional. Always-included
stickers are shown as pre-selected and cannot be removed; they are not stored on the onboarding record. This is the last preparation step.

| Property     | Description                                            |
| ------------ | ------------------------------------------------------ |
| Car stickers | Extra sticker designs selected by the owner and saved. |

This step is always complete; extra stickers are optional.

### Finalize

When play connector, info session, user info, car info, insurer, road assistance plan, car value, car name and share start date, car stickers,
and owner preparation confirmation are all complete, the system sets preparation status to **Ready** automatically on save. An admin can then
lock preparation on the **Finalize** tab.

The owner can confirm preparation once the other steps are complete, even if the info session is only **Enrolled** (not yet admin-confirmed).
After the owner confirms, their preparation details become read-only. Preparation becomes **Ready** only after that confirmation and once the
info session is **Done** (along with the other requirements).

| Status | Meaning                                                                                                                                                                                                                                   |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Open   | Onboarding is in progress; preparation sections (including owner confirmation) are not all complete yet.                                                                                                                                  |
| Ready  | Play connector, info session (Done), car-info, user-info, insurer (not Todo), car value (Resolved), car name and share start date, car stickers, and owner preparation confirmation are all complete. The system sets this automatically. |
| Locked | No further user updates are allowed. Admins can still change the full record. Locked with **Lock preparation** on **Finalize** when **Ready**; unlock with **Unlock preparation**.                                                        |

When preparation is **Locked**, or after the owner has confirmed preparation, users cannot update car-info, user-info, insurer, or car value
until an admin unlocks it (for locked) or while confirmation stands. Admins can clear the owner confirmation from **Finalize** when preparation
is not locked.

If preparation is still **Open** and the owner has not confirmed, a reminder email can be sent. Admins send it from the onboarding detail
screen. The same reminder is also sent automatically when no reminder was sent yet, or the last one was more than seven days ago.

## Onboarding

After preparation, admins manage the onboarding itself under a second menu.

### Contract

From the **Contract** tab, an admin starts the car-onboarding contract (same flow as Contracts: create a draft of type car-onboarding and send
it via Documenso). While the contract is sent, the admin can send the signature request again. When it is signed, the stored PDF can be opened
from this tab or from Contracts.

On the public onboarding, once preparation is locked and the contract has been sent, the owner sees **Sign your owner contract** under
**Transition**. Until they have signed, the step shows that a signature is still due (via the email signing link). When the contract is signed,
they can download the PDF.

Signing the contract does **not** change any car-onboarding status field. Only the linked contract moves to signed; the public step unlocks
download from that contract status.

### Admin wrap-up

That menu also has an **Admin wrap-up** tab where admins can sync the **Autofiche** (the car record in Play) and the **Google Sheet** row.
Autofiche sync is unavailable until the owner has attached their Play account. If preparation is not locked yet, the admin is asked to confirm
before either sync.

## Creating a record

| Scenario        | Who can create     | Body                                                                                                         |
| --------------- | ------------------ | ------------------------------------------------------------------------------------------------------------ |
| From simulation | Any logged-in user | `{ "simulation": { "id": "<uuid>" } }` — car fields are copied from the simulation; the caller becomes owner |
| Empty shell     | Admin only         | `{}` — creates a record with default values and no linked simulation                                         |

## Properties

| Property                           | Description                                                                                                                     |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Street                             | User's street address.                                                                                                          |
| House number                       | User's house number.                                                                                                            |
| Town                               | User's town (postal code and locality).                                                                                         |
| Phone                              | User's phone number.                                                                                                            |
| Brand                              | Vehicle brand.                                                                                                                  |
| Fuel type                          | Vehicle fuel type.                                                                                                              |
| Car type                           | Vehicle model/type from the catalog.                                                                                            |
| Car type (other)                   | Free-text car type when the catalog entry does not apply.                                                                       |
| Purchased car                      | Whether the vehicle was purchased (as opposed to other acquisition).                                                            |
| Purchase price                     | Purchase price of the vehicle.                                                                                                  |
| Proof of purchase                  | Invoice or purchase document for new purchased cars. The purchase price including VAT must be visible.                          |
| Proof of purchase price            | Purchase amount including VAT read from the proof of purchase.                                                                  |
| Car value                          | Estimated current value of the vehicle (proposed by admin).                                                                     |
| Counter proposal                   | Owner's proposed alternative car value.                                                                                         |
| Counter message                    | Optional explanation for the counter proposal.                                                                                  |
| Car value status                   | Progress of the car value negotiation subprocess.                                                                               |
| Insurer                            | Current insurance company for the vehicle.                                                                                      |
| Insurer contract started           | Date when the insurance contract started.                                                                                       |
| Insurer status                     | Progress of the insurer subprocess.                                                                                             |
| Existing road assistance plan name | Name of the current road assistance plan, when the owner already has coverage.                                                  |
| Depreciation per km                | Estimated depreciation cost per driven kilometre.                                                                               |
| New car                            | Whether the vehicle is new.                                                                                                     |
| Mileage                            | Current mileage (odometer reading).                                                                                             |
| First registered                   | Date of first registration.                                                                                                     |
| Seats                              | Number of seats.                                                                                                                |
| Van                                | Whether the vehicle is classified as a van.                                                                                     |
| Owner                              | Platform user who owns this onboarding record (optional for now).                                                               |
| Owner Play connector               | Whether the owner has a Play connector account linked (Yes/No).                                                                 |
| Info session date                  | Scheduled date of the enrolled info session.                                                                                    |
| Info session PC id                 | Play connector identifier for the enrolled info session.                                                                        |
| Autofiche                          | Play identifier of the synced car fiche. Admins sync it from Admin wrap-up.                                                     |
| Google Sheet row                   | Row number in the car-onboarding Google Spreadsheet. Admins sync it from Admin wrap-up.                                         |
| Info session status                | Progress of the info session subprocess.                                                                                        |
| Simulation                         | Linked simulation run, if any.                                                                                                  |
| Preparation confirmed at           | Date and time when the owner confirmed preparation details.                                                                     |
| Last preparation reminder email    | Date and time of the last reminder email asking the owner to finish preparation.                                                |
| Preparation                        | Discrete progress of preparation steps; each block is colored by step status, shows the step name on hover, and opens that tab. |
| Preparation status                 | Tracks preparation progress: Open, Ready, or Locked.                                                                            |
