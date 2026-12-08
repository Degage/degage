### Admin features

- Removed: a verified company email no longer becomes staff on its own.
- Added: staff access is assigned through roles. The administrator role includes admin access.
- Changed: the last built-in administrator cannot be unassigned or banned.
- Changed: built-in roles keep their permissions. An administrator cannot add or remove access on them.
- Changed: the users list shows super admin as a check mark, and roles in their own column.

### Technical

- Staff checks read database roles. Better Auth's `user.role` string remains for the auth plugin only.
- A later seed no longer gives the administrator role back to former admins.
