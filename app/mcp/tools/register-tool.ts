import type {
  CallToolResult,
  McpServer,
  ServerContext,
  StandardSchemaWithJSON,
  ToolAnnotations,
  ToolCallback,
} from '@modelcontextprotocol/server';
import type { Permission } from '@/domain/permission.model';
import { type McpAuthContext, type McpToolGateResult, canUseMcpTools, mcpToolGateErrorMessage } from '@/mcp/auth-context';

export type McpToolDenial = 'unauthorized' | Exclude<McpToolGateResult, { ok: true }>['reason'];

export type McpToolConfig<Input extends StandardSchemaWithJSON> = {
  title?: string;
  description: string;
  inputSchema: Input;
  annotations?: ToolAnnotations;
  _meta?: Record<string, unknown>;
};

export type McpToolAccess = {
  getContext: () => McpAuthContext | null;
  scope: string;
  permission?: Permission;
  denied?: (reason: McpToolDenial) => CallToolResult;
};

export type McpToolRun<Input extends StandardSchemaWithJSON> = (
  input: StandardSchemaWithJSON.InferOutput<Input>,
  ctx: McpAuthContext,
  extra: ServerContext,
) => Promise<CallToolResult>;

export const mcpTextResult = (text: string, isError = false): CallToolResult => ({
  content: [{ type: 'text', text }],
  ...(isError && { isError: true }),
});

export const mcpJsonResult = (value: unknown): CallToolResult => mcpTextResult(JSON.stringify(value, null, 2));

const defaultDenied = (reason: McpToolDenial): CallToolResult =>
  mcpTextResult(reason === 'unauthorized' ? 'Unauthorized' : mcpToolGateErrorMessage(reason), true);

export const registerMcpTool = <Input extends StandardSchemaWithJSON>(
  server: McpServer,
  name: string,
  config: McpToolConfig<Input>,
  access: McpToolAccess,
  run: McpToolRun<Input>,
): void => {
  const denied = access.denied ?? defaultDenied;
  const callback = async (input: StandardSchemaWithJSON.InferOutput<Input>, extra: ServerContext): Promise<CallToolResult> => {
    const ctx = access.getContext();
    if (!ctx) return denied('unauthorized');
    const gate = canUseMcpTools(ctx, access.scope, access.permission);
    if (!gate.ok) return denied(gate.reason);
    return run(input, ctx, extra);
  };
  // The SDK types the callback as a conditional on Input, which TypeScript cannot resolve for a generic Input.
  server.registerTool<StandardSchemaWithJSON, Input>(name, config, callback as ToolCallback<Input>);
};
