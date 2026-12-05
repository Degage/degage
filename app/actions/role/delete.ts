import { AppError } from '@/actions/app.error';
import { dbRoleDelete } from '@/storage/role/role.delete';
import { dbRoleRead } from '@/storage/role/role.read';

export const deleteRole = async (id: string): Promise<void> => {
  const existing = await dbRoleRead(id);
  if (existing.system) {
    throw new AppError('system_role', 'The administrator role cannot be deleted.', 409);
  }
  await dbRoleDelete(id);
};
