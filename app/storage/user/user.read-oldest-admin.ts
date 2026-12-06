import { dbUserReadOldestAdministrator } from '@/storage/user/access';

// TODO: replace oldest-admin lookup with a dedicated admin-mode play connector account.
export const dbUserReadOldestAdmin = async (): Promise<{ id: string } | null> => {
  return dbUserReadOldestAdministrator();
};
