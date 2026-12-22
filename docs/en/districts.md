---
title: Districts
roles:
  - admin
---

# Districts

Districts are the neighbourhoods ("wijken") Dégage works in, such as "Gent - Binnenstad" or "Mechelen". Each district can belong to a hub and
have a district antenna: the volunteer who is the contact person for that district.

| Property         | Description                                                                                  |
| ---------------- | -------------------------------------------------------------------------------------------- |
| Name             | Name members see when they pick a district.                                                  |
| Hub              | The hub this district belongs to. Optional.                                                  |
| District antenna | The volunteer who is the contact person for this district. Optional.                         |
| Email            | Contact email address of the district. Optional.                                             |
| Description      | Free description of the district. Optional.                                                  |
| Legacy ID        | ID of the district in the old app, filled in by the import. Shown in the list, not editable. |

When a district has a legacy ID, its edit page shows a **Degapp** button that opens the district in the old app.

Deleting a hub or a user does not delete the district: the hub or district antenna is simply cleared.

A district that is used by an infosession cannot be deleted. Move those infosessions to another district first.

## Export

Use **More → Export** to download the current filtered/sorted list as CSV or JSON.

## Import

Use **More → Import** to upload a JSON file previously obtained via Export. Records with an id are updated; records without an id are inserted.
Each row shows its own status, and one failure does not stop the others.
