import { callerHasPermission } from '@/actions/user/caller-has-permission';
import { Permission } from '@/domain/permission.model';
import type { UserWithRole } from '@/domain/better-auth-role.model';
import { dbChatConversationDelete } from '@/storage/conversation/conversation.delete';
import { dbChatConversationRead } from '@/storage/conversation/conversation.read';

export const deleteChatConversation = async (id: string, viewer: UserWithRole): Promise<boolean> => {
  const conversation = await dbChatConversationRead(id);
  if (!conversation) return false;
  if (!(await callerHasPermission(viewer, Permission.ADMIN)) && conversation.userId !== viewer.id) return false;
  await dbChatConversationDelete(id);
  return true;
};
