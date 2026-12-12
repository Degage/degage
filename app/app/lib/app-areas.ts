export const AppAreaId = {
  Regular: 'regular',
  Volunteer: 'volunteer',
  Admin: 'admin',
} as const;

export type AppAreaId = (typeof AppAreaId)[keyof typeof AppAreaId];

export const REGULAR_APP_HREF = '/app/dashboard';
export const VOLUNTEER_APP_HREF = '/app/volunteer';
export const ADMIN_APP_HREF = '/app/admin';

export type AppAreaOption = {
  id: AppAreaId;
  href: string | null;
  disabled: boolean;
};

export const appAreaFromPathname = (pathname: string): AppAreaId => {
  if (pathname === ADMIN_APP_HREF || pathname.startsWith(`${ADMIN_APP_HREF}/`)) {
    return AppAreaId.Admin;
  }

  if (pathname === VOLUNTEER_APP_HREF || pathname.startsWith(`${VOLUNTEER_APP_HREF}/`)) {
    return AppAreaId.Volunteer;
  }

  return AppAreaId.Regular;
};

export type AppAreaAccess = {
  admin: boolean;
  volunteer: boolean;
};

export const appAreaOptions = ({ admin, volunteer }: AppAreaAccess): AppAreaOption[] => {
  const options: AppAreaOption[] = [{ id: AppAreaId.Regular, href: REGULAR_APP_HREF, disabled: false }];
  if (admin || volunteer) {
    options.push({ id: AppAreaId.Volunteer, href: VOLUNTEER_APP_HREF, disabled: false });
  }
  if (admin) {
    options.push({ id: AppAreaId.Admin, href: ADMIN_APP_HREF, disabled: false });
  }
  return options;
};

export const canSwitchApps = (options: readonly AppAreaOption[]): boolean => options.length > 1;
