import { createMcpHandler, experimental_withMcpAuth as withMcpAuth } from 'mcp-handler';
import type { McpServer } from '@modelcontextprotocol/server';
import { instrument } from '@posthog/mcp';
import { flushPostHogEvents, getPostHogClient, isPostHogEnabled } from '@/integrations/posthog';
import { verifyMcpAccessToken } from '@/mcp/verify-token';
import { betterAuthBaseUrl, carSharingScopes, isMcpEnabled, mcpAudience, mcpResourceMetadataPath, mcpServerName } from '@/mcp/config';
import { getMcpAuthContext, mcpContextFromAuthExtra, runWithMcpAuthContext } from '@/mcp/request-context';
import { registerMcpTools } from '@/mcp/tools/register-tools';

type RouteHandlers = {
  GET: (req: Request) => Promise<Response>;
  POST: (req: Request) => Promise<Response>;
  DELETE: (req: Request) => Promise<Response>;
};

const disabledResponse = (): Response => new Response(null, { status: 404 });

export const createMcpRouteHandlers = (): RouteHandlers => {
  if (!isMcpEnabled()) {
    return {
      GET: async () => disabledResponse(),
      POST: async () => disabledResponse(),
      DELETE: async () => disabledResponse(),
    };
  }

  const baseHandler = createMcpHandler(
    async (server: McpServer) => {
      const ctx = getMcpAuthContext();
      if (isPostHogEnabled && !carSharingScopes.some((scope) => ctx?.scopes.includes(scope))) {
        instrument(server, getPostHogClient(), {
          identify: async () => {
            const ctx = getMcpAuthContext();
            return ctx ? { distinctId: ctx.userId } : null;
          },
        });
      }
      await registerMcpTools(server);
    },
    {
      serverInfo: {
        name: mcpServerName,
        version: '1.0.0',
      },
    },
  );

  const handler = withMcpAuth(
    async (req: Request) => {
      const context = mcpContextFromAuthExtra(req.auth?.extra);
      try {
        return await runWithMcpAuthContext(context, () => baseHandler(req));
      } finally {
        await flushPostHogEvents();
      }
    },
    (_req, bearerToken) => verifyMcpAccessToken(bearerToken, mcpAudience()),
    {
      required: true,
      resourceMetadataPath: mcpResourceMetadataPath,
      resourceUrl: betterAuthBaseUrl(),
    },
  );

  return {
    GET: handler,
    POST: handler,
    DELETE: handler,
  };
};
