import type { McpServer } from '@modelcontextprotocol/server';
import { readChatConversationForAdmin } from '@/actions/conversation/admin-read';
import { searchChatConversationsForAdmin } from '@/actions/conversation/admin-search';
import { chatConversationAdminFilterSchema } from '@/domain/chat-conversation-admin.filter';
import { Permission } from '@/domain/permission.model';
import type { McpAuthContext } from '@/mcp/auth-context';
import { mcpJsonResult, mcpTextResult, registerMcpTool } from '@/mcp/tools/register-tool';
import { searchChatConversationsMcpInputSchema } from '@/mcp/tools/chat-conversation-input-schemas';

const withoutUser = <T extends { user?: unknown }>(record: T): Omit<T, 'user'> => {
  const copy = { ...record };
  delete copy.user;
  return copy;
};

export const registerSearchChatConversationsTool = (
  server: McpServer,
  getContext: () => McpAuthContext | null,
  requiredScope: string,
): void => {
  registerMcpTool(
    server,
    'search_chat_conversations',
    {
      description:
        'Read-only search of support chats, using the same filters as the admin support chat list. ' +
        'Returns { records, total }. Records have id, title, medium (frontend or email), and updatedAt. ' +
        'User name and email are omitted. ' +
        'Pass id to return one conversation and its messages, including cited article title and url on assistant messages.',
      inputSchema: searchChatConversationsMcpInputSchema,
    },
    { getContext, scope: requiredScope, permission: Permission.ADMIN },
    async (input) => {
      try {
        if (input.id) {
          const detail = await readChatConversationForAdmin(input.id);
          if (!detail) {
            return mcpTextResult('Conversation not found', true);
          }
          return mcpJsonResult(withoutUser(detail));
        }

        const filter = chatConversationAdminFilterSchema.parse({
          userIds: input.userIds,
          mediums: input.mediums,
          skip: input.skip,
          take: input.take,
          sortBy: input.sortBy,
          sortOrder: input.sortOrder,
        });
        const result = await searchChatConversationsForAdmin(filter);
        return mcpJsonResult({ ...result, records: result.records.map(withoutUser) });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to search chat conversations';
        return mcpTextResult(message, true);
      }
    },
  );
};
