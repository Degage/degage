import { isFeatureFlagEnabled } from '@/actions/feature-flag/read';
import { InfosessionForbiddenError, InfosessionsDisabledError } from '@/actions/infosession/infosession.errors';
import { NATIVE_INFOSESSIONS_FEATURE_FLAG } from '@/domain/feature-flag.model';
import type { Infosession } from '@/domain/infosession.model';
import { Permission } from '@/domain/permission.model';
import { hasAnyPermission } from '@/domain/permission.utils';
import { dbUserReadAccess } from '@/storage/user/access';

export type InfosessionActor = {
  id: string;
  // Manages every session: `admin` or `infosession-admin`.
  isAdmin: boolean;
  // Manages the sessions they host.
  isHost: boolean;
};

export const resolveInfosessionActor = async (userId: string): Promise<InfosessionActor> => {
  const access = await dbUserReadAccess(userId);
  return {
    id: userId,
    isAdmin: hasAnyPermission(access, [Permission.ADMIN, Permission.INFOSESSION_ADMIN]),
    isHost: hasAnyPermission(access, [Permission.INFOSESSION_HOST]),
  };
};

export const isStaff = (actor: InfosessionActor): boolean => actor.isAdmin || actor.isHost;

export const canManageInfosession = (actor: InfosessionActor, session: Pick<Infosession, 'host'>): boolean => {
  if (actor.isAdmin) return true;
  return actor.isHost && session.host?.id === actor.id;
};

export const assertStaff = (actor: InfosessionActor): void => {
  if (!isStaff(actor)) throw new InfosessionForbiddenError();
};

export const assertCanManageInfosession = (actor: InfosessionActor, session: Pick<Infosession, 'host'>): void => {
  if (!canManageInfosession(actor, session)) throw new InfosessionForbiddenError();
};

export const isNativeInfosessionsEnabled = async (): Promise<boolean> => isFeatureFlagEnabled(NATIVE_INFOSESSIONS_FEATURE_FLAG);

// Members and hosts only see the native flow once the flag is on; admins can prepare and check it before go-live.
export const assertNativeInfosessionsAvailable = async (actor: InfosessionActor | null): Promise<void> => {
  if (actor?.isAdmin) return;
  if (!(await isNativeInfosessionsEnabled())) throw new InfosessionsDisabledError();
};
