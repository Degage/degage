import { describe, expect, it } from 'vitest';

import {
  ADMIN_APP_HREF,
  AppAreaId,
  REGULAR_APP_HREF,
  VOLUNTEER_APP_HREF,
  appAreaFromPathname,
  appAreaOptions,
  canSwitchApps,
} from '@/app/lib/app-areas';

describe('appAreaFromPathname', () => {
  it('treats the admin zone as the admin app', () => {
    expect(appAreaFromPathname('/app/admin')).toBe(AppAreaId.Admin);
    expect(appAreaFromPathname('/app/admin/users')).toBe(AppAreaId.Admin);
  });

  it('treats the volunteer area as the volunteer app', () => {
    expect(appAreaFromPathname('/app/volunteer')).toBe(AppAreaId.Volunteer);
    expect(appAreaFromPathname('/app/volunteer/tasks')).toBe(AppAreaId.Volunteer);
  });

  it('treats every other page as the regular app', () => {
    expect(appAreaFromPathname('/app/dashboard')).toBe(AppAreaId.Regular);
    expect(appAreaFromPathname('/app/faq')).toBe(AppAreaId.Regular);
    expect(appAreaFromPathname('/app/simulation')).toBe(AppAreaId.Regular);
    expect(appAreaFromPathname('/app/account/settings')).toBe(AppAreaId.Regular);
  });
});

describe('appAreaOptions', () => {
  it('offers only the regular app without extra access', () => {
    const options = appAreaOptions({ admin: false, volunteer: false });

    expect(options).toEqual([{ id: AppAreaId.Regular, href: REGULAR_APP_HREF, disabled: false }]);
    expect(canSwitchApps(options)).toBe(false);
  });

  it('lists the volunteer area for volunteers without opening admin', () => {
    const options = appAreaOptions({ admin: false, volunteer: true });

    expect(options).toEqual([
      { id: AppAreaId.Regular, href: REGULAR_APP_HREF, disabled: false },
      { id: AppAreaId.Volunteer, href: VOLUNTEER_APP_HREF, disabled: false },
    ]);
    expect(canSwitchApps(options)).toBe(true);
  });

  it('lists the volunteer area and admin area for admins', () => {
    const options = appAreaOptions({ admin: true, volunteer: false });

    expect(options).toEqual([
      { id: AppAreaId.Regular, href: REGULAR_APP_HREF, disabled: false },
      { id: AppAreaId.Volunteer, href: VOLUNTEER_APP_HREF, disabled: false },
      { id: AppAreaId.Admin, href: ADMIN_APP_HREF, disabled: false },
    ]);
    expect(canSwitchApps(options)).toBe(true);
  });
});
