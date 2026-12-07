export const AppAreaId = {
  Regular: 'regular',
  Volunteer: 'volunteer',
  Admin: 'admin',
} as const;

export type AppAreaId = (typeof AppAreaId)[keyof typeof AppAreaId];

export const REGULAR_APP_HREF = '/app/dashboard';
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

  return AppAreaId.Regular;
};

export const appAreaOptions = (canOpenAdmin: boolean): AppAreaOption[] => {
  const regular: AppAreaOption = { id: AppAreaId.Regular, href: REGULAR_APP_HREF, disabled: false };
  if (!canOpenAdmin) return [regular];

  return [regular, { id: AppAreaId.Volunteer, href: null, disabled: true }, { id: AppAreaId.Admin, href: ADMIN_APP_HREF, disabled: false }];
};

export const canSwitchApps = (options: readonly AppAreaOption[]): boolean => options.filter((option) => !option.disabled).length > 1;
