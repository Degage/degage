import { RoleFilter, roleFilterSchema } from '@/domain/role.filter';
import { Role } from '@/domain/role.model';
import { Page } from '@/domain/page.model';
import { dbRoleSearch } from '@/storage/role/role.search';

export const searchRoles = async (filter: RoleFilter): Promise<Page<Role>> => {
  const validated = roleFilterSchema.parse(filter);
  return dbRoleSearch(validated);
};
