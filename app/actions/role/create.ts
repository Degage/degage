import { Role, RoleCreate, roleCreateSchema } from '@/domain/role.model';
import { dbRoleCreate } from '@/storage/role/role.create';

export const createRole = async (input: RoleCreate): Promise<Role> => {
  const validated = roleCreateSchema.parse(input);
  return dbRoleCreate(validated);
};
