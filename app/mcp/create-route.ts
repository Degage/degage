import { after } from 'next/server';
import { createMcpHandler, experimental_withMcpAuth as withMcpAuth } from 'mcp-handler';
import type { McpServer } from '@modelcontextprotocol/server';
import { instrument } from '@posthog/mcp';
import { getRequestId, withRequestContext } from '@/context/request-context';
import { defaultUILocale, getContentLocale } from '@/i18n/locales';
import { getPostHogClient, isPostHogEnabled } from '@/integrations/posthog';
import { flushTelemetry } from '@/lib/flush-telemetry';
import { verifyMcpAccessToken } from '@/mcp/verify-token';
import { betterAuthBaseUrl, isMcpEnabled, mcpAudience, mcpResourceMetadataPath, mcpServerName } from '@/mcp/config';
import { getMcpAuthContext, mcpContextFromAuthExtra, runWithMcpAuthContext } from '@/mcp/request-context';
import { isCarSharingTool } from '@/mcp/tools/car-sharing';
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
      if (isPostHogEnabled) {
        instrument(server, getPostHogClient(), {
          beforeSend: (event) => {
            if (isCarSharingTool(event.properties?.$mcp_tool_name)) return null;
            return { ...event, properties: { ...event.properties, request_id: getRequestId() } };
          },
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
      // Tools can still be running when the handler returns a streamed response.
      after(flushTelemetry);
      return runWithMcpAuthContext(context, () =>
        withRequestContext({ locale: defaultUILocale, contentLocale: getContentLocale(defaultUILocale), userId: context?.userId }, () =>
          baseHandler(req),
        ),
      );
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
