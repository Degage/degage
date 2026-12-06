import { Role } from '@/domain/role.model';
import { dbRoleRead } from '@/storage/role/role.read';

export const readRole = async (id: string): Promise<Role> => {
  return dbRoleRead(id);
};
